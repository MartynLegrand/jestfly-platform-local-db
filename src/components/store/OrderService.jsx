/**
 * OrderService - Gerenciamento de pedidos
 * Checkout, tracking, status
 */

import { base44 } from "@/api/base44Client";
import { walletService } from '@/components/wallet/WalletService';
import { NotificationService } from '@/components/notifications/NotificationService';

class OrderServiceClass {
  // Gerar número do pedido
  generateOrderNumber() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `JF-${timestamp}-${random}`;
  }

  // Criar pedido
  async createOrder(buyerId, cartItems, paymentMethod = 'jestcoin', shippingAddress = null, discountCode = null) {
    // Get buyer profile
    const profiles = await base44.entities.Profile.filter({ created_by: buyerId });
    const buyerProfile = profiles[0];

    // Calculate totals
    let subtotal = 0;
    const orderItems = [];

    for (const item of cartItems) {
      const total = item.unit_price * item.quantity;
      subtotal += total;
      orderItems.push({
        item_id: item.item_id,
        name: item.name,
        image: item.image,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total,
        type: item.type || 'digital',
      });
    }

    // Apply discount
    let discount = 0;
    let appliedCode = null;
    if (discountCode) {
      const discountResult = await this.applyDiscountCode(discountCode, subtotal, orderItems);
      if (discountResult.success) {
        discount = discountResult.discount;
        appliedCode = discountCode;
      }
    }

    // Calculate shipping (only for physical items)
    const hasPhysical = orderItems.some(i => i.type === 'physical');
    const shippingCost = hasPhysical ? 15 : 0; // Fixed shipping for now

    const total = subtotal - discount + shippingCost;

    // Validate payment
    if (paymentMethod === 'jestcoin') {
      const wallet = await walletService.getOrCreateWallet(buyerId);
      if ((wallet.jestcoin_balance || 0) < total) {
        return { success: false, error: 'Saldo insuficiente' };
      }
    }

    // Get seller (first item's seller for now - simplified)
    const firstItem = await base44.entities.StoreItem.filter({ id: orderItems[0].item_id });
    const sellerId = firstItem[0]?.created_by;

    // Create order
    const order = await base44.entities.Order.create({
      order_number: this.generateOrderNumber(),
      buyer_id: buyerId,
      buyer_name: buyerProfile?.display_name || 'Usuário',
      buyer_email: buyerId,
      seller_id: sellerId,
      items: orderItems,
      subtotal,
      discount,
      discount_code: appliedCode,
      shipping_cost: shippingCost,
      total,
      payment_method: paymentMethod,
      payment_status: 'pending',
      order_status: 'pending',
      shipping_address: hasPhysical ? shippingAddress : null,
    });

    // Process payment
    if (paymentMethod === 'jestcoin') {
      await walletService.deductBalance(buyerId, total, 'store_purchase', `Pedido ${order.order_number}`);
      await base44.entities.Order.update(order.id, { payment_status: 'paid' });

      // Pay seller
      const sellerAmount = subtotal - discount;
      if (sellerId) {
        await walletService.addBalance(sellerId, sellerAmount, 'store_sale', `Venda ${order.order_number}`);
      }

      // Update order status based on item types
      const newStatus = hasPhysical ? 'confirmed' : 'completed';
      await base44.entities.Order.update(order.id, { order_status: newStatus });

      // Update discount code usage
      if (appliedCode) {
        await this._incrementDiscountUsage(appliedCode);
      }

      // Clear cart
      const cartItems = await base44.entities.CartItem.filter({ user_id: buyerId });
      for (const c of cartItems) {
        await base44.entities.CartItem.delete(c.id);
      }

      // Notify
      await NotificationService.create(buyerId, {
        type: 'transaction',
        title: 'Pedido Confirmado!',
        message: `Pedido ${order.order_number} realizado com sucesso`,
        icon: 'ShoppingBag',
        color: 'emerald',
      });
    }

    return { success: true, order };
  }

  // Aplicar código de desconto
  async applyDiscountCode(code, subtotal, items) {
    const codes = await base44.entities.DiscountCode.filter({ 
      code: code.toUpperCase(),
      is_active: true,
    });
    const discount = codes[0];

    if (!discount) {
      return { success: false, error: 'Código inválido' };
    }

    // Check validity period
    const now = new Date();
    if (discount.valid_from && new Date(discount.valid_from) > now) {
      return { success: false, error: 'Código ainda não é válido' };
    }
    if (discount.valid_until && new Date(discount.valid_until) < now) {
      return { success: false, error: 'Código expirado' };
    }

    // Check usage limit
    if (discount.usage_limit && discount.usage_count >= discount.usage_limit) {
      return { success: false, error: 'Código esgotado' };
    }

    // Check minimum purchase
    if (discount.min_purchase && subtotal < discount.min_purchase) {
      return { success: false, error: `Compra mínima: ${discount.min_purchase} JC` };
    }

    // Check applies_to
    if (discount.applies_to !== 'all') {
      const applicable = items.filter(i => i.type === discount.applies_to);
      if (applicable.length === 0) {
        return { success: false, error: 'Código não aplicável a estes itens' };
      }
    }

    // Calculate discount
    let discountAmount = 0;
    if (discount.discount_type === 'percentage') {
      discountAmount = subtotal * (discount.discount_value / 100);
      if (discount.max_discount) {
        discountAmount = Math.min(discountAmount, discount.max_discount);
      }
    } else {
      discountAmount = discount.discount_value;
    }

    discountAmount = Math.min(discountAmount, subtotal);

    return { 
      success: true, 
      discount: discountAmount,
      discountInfo: discount,
    };
  }

  // Incrementar uso de código
  async _incrementDiscountUsage(code) {
    const codes = await base44.entities.DiscountCode.filter({ code: code.toUpperCase() });
    if (codes[0]) {
      await base44.entities.DiscountCode.update(codes[0].id, {
        usage_count: (codes[0].usage_count || 0) + 1,
      });
    }
  }

  // Atualizar status do pedido
  async updateOrderStatus(orderId, newStatus, data = {}) {
    const orders = await base44.entities.Order.filter({ id: orderId });
    const order = orders[0];

    if (!order) {
      return { success: false, error: 'Pedido não encontrado' };
    }

    const updateData = { order_status: newStatus, ...data };

    if (newStatus === 'shipped') {
      updateData.shipped_at = new Date().toISOString();
    } else if (newStatus === 'delivered') {
      updateData.delivered_at = new Date().toISOString();
    }

    await base44.entities.Order.update(orderId, updateData);

    // Notify buyer
    const statusMessages = {
      processing: 'Seu pedido está sendo preparado',
      shipped: 'Seu pedido foi enviado!',
      delivered: 'Seu pedido foi entregue!',
      cancelled: 'Seu pedido foi cancelado',
    };

    if (statusMessages[newStatus]) {
      await NotificationService.create(order.buyer_id, {
        type: 'system',
        title: `Pedido ${order.order_number}`,
        message: statusMessages[newStatus],
        icon: newStatus === 'shipped' ? 'Truck' : 'Package',
        color: newStatus === 'cancelled' ? 'red' : 'blue',
      });
    }

    return { success: true };
  }

  // Adicionar tracking
  async addTracking(orderId, trackingNumber, trackingUrl = null) {
    await base44.entities.Order.update(orderId, {
      tracking_number: trackingNumber,
      tracking_url: trackingUrl,
    });

    const orders = await base44.entities.Order.filter({ id: orderId });
    const order = orders[0];

    if (order) {
      await NotificationService.create(order.buyer_id, {
        type: 'system',
        title: 'Código de Rastreio',
        message: `Rastreie seu pedido: ${trackingNumber}`,
        icon: 'Truck',
        color: 'blue',
      });
    }

    return { success: true };
  }

  // Cancelar pedido
  async cancelOrder(orderId, userId, isAdmin = false) {
    const orders = await base44.entities.Order.filter({ id: orderId });
    const order = orders[0];

    if (!order) {
      return { success: false, error: 'Pedido não encontrado' };
    }

    if (!isAdmin && order.buyer_id !== userId) {
      return { success: false, error: 'Sem permissão' };
    }

    if (!['pending', 'confirmed'].includes(order.order_status)) {
      return { success: false, error: 'Pedido não pode ser cancelado' };
    }

    // Refund if paid
    if (order.payment_status === 'paid' && order.payment_method === 'jestcoin') {
      await walletService.addBalance(order.buyer_id, order.total, 'store_refund', `Reembolso ${order.order_number}`);
      
      // Deduct from seller
      if (order.seller_id) {
        const sellerAmount = order.subtotal - (order.discount || 0);
        await walletService.deductBalance(order.seller_id, sellerAmount, 'store_refund', `Reembolso ${order.order_number}`);
      }
    }

    await base44.entities.Order.update(orderId, {
      order_status: 'cancelled',
      payment_status: order.payment_status === 'paid' ? 'refunded' : order.payment_status,
    });

    return { success: true };
  }

  // Listar pedidos do usuário
  async getUserOrders(userId, status = null) {
    const filter = { buyer_id: userId };
    if (status) filter.order_status = status;
    return base44.entities.Order.filter(filter, '-created_date', 50);
  }

  // Listar pedidos para vendedor
  async getSellerOrders(sellerId, status = null) {
    const filter = { seller_id: sellerId };
    if (status) filter.order_status = status;
    return base44.entities.Order.filter(filter, '-created_date', 50);
  }

  // Obter detalhes do pedido
  async getOrderDetails(orderId, userId) {
    const orders = await base44.entities.Order.filter({ id: orderId });
    const order = orders[0];

    if (!order) return null;

    // Check permission
    if (order.buyer_id !== userId && order.seller_id !== userId) {
      // Check if admin
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      if (!['admin', 'sysadmin', 'staff'].includes(profiles[0]?.persona_type)) {
        return null;
      }
    }

    return order;
  }
}

export const orderService = new OrderServiceClass();
export default orderService;