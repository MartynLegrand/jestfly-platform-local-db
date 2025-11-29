/**
 * CheckoutService - Fluxo completo de checkout
 * JestCoin, Stripe (preparado), validações
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/notifications/NotificationService";

// Taxas e configurações
const CONFIG = {
  PLATFORM_FEE_PERCENT: 5, // Taxa da plataforma
  MIN_ORDER_VALUE: 10, // Valor mínimo em JC
  MAX_ITEMS_PER_ORDER: 50,
  SHIPPING_METHODS: {
    standard: { name: 'Padrão', days: '7-14 dias', price: 15 },
    express: { name: 'Expresso', days: '3-5 dias', price: 35 },
    overnight: { name: 'Urgente', days: '1-2 dias', price: 60 },
  },
};

class CheckoutServiceClass {
  // Iniciar checkout
  async initCheckout(userId) {
    // Buscar itens do carrinho
    const cartItems = await base44.entities.CartItem.filter({ user_id: userId });
    
    if (cartItems.length === 0) {
      throw new Error('Carrinho vazio');
    }

    if (cartItems.length > CONFIG.MAX_ITEMS_PER_ORDER) {
      throw new Error(`Máximo de ${CONFIG.MAX_ITEMS_PER_ORDER} itens por pedido`);
    }

    // Validar e enriquecer itens
    const items = [];
    let subtotal = 0;
    const sellers = new Set();

    for (const cartItem of cartItems) {
      const product = await base44.entities.StoreItem.get(cartItem.item_id);
      
      if (!product) {
        throw new Error(`Produto não encontrado: ${cartItem.item_name}`);
      }

      if (!product.is_active) {
        throw new Error(`Produto indisponível: ${product.name}`);
      }

      if (product.product_type === 'physical' && product.stock !== null) {
        if (product.stock < cartItem.quantity) {
          throw new Error(`Estoque insuficiente: ${product.name}`);
        }
      }

      const itemTotal = (product.sale_price || product.price) * cartItem.quantity;
      subtotal += itemTotal;
      sellers.add(product.seller_id);

      items.push({
        item_id: product.id,
        name: product.name,
        image: product.images?.[0] || product.thumbnail,
        quantity: cartItem.quantity,
        unit_price: product.sale_price || product.price,
        total: itemTotal,
        type: product.product_type,
        seller_id: product.seller_id,
      });
    }

    // Verificar valor mínimo
    if (subtotal < CONFIG.MIN_ORDER_VALUE) {
      throw new Error(`Valor mínimo: ${CONFIG.MIN_ORDER_VALUE} JC`);
    }

    // Buscar wallet do usuário
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    const balance = wallets[0]?.jestcoin_balance || 0;

    // Verificar se tem produtos físicos
    const hasPhysical = items.some(i => i.type === 'physical');

    return {
      items,
      subtotal,
      discount: 0,
      discountCode: null,
      shipping: hasPhysical ? CONFIG.SHIPPING_METHODS.standard.price : 0,
      shippingMethod: hasPhysical ? 'standard' : null,
      platformFee: Math.ceil(subtotal * CONFIG.PLATFORM_FEE_PERCENT / 100),
      total: subtotal + (hasPhysical ? CONFIG.SHIPPING_METHODS.standard.price : 0),
      userBalance: balance,
      hasPhysical,
      sellers: Array.from(sellers),
      shippingMethods: hasPhysical ? CONFIG.SHIPPING_METHODS : null,
    };
  }

  // Aplicar código de desconto
  async applyDiscountCode(checkoutData, code) {
    const codes = await base44.entities.DiscountCode.filter({
      code: code.toUpperCase(),
      is_active: true,
    });

    if (codes.length === 0) {
      throw new Error('Código inválido');
    }

    const discount = codes[0];
    const now = new Date();

    // Validar datas
    if (discount.valid_from && new Date(discount.valid_from) > now) {
      throw new Error('Código ainda não válido');
    }
    if (discount.valid_until && new Date(discount.valid_until) < now) {
      throw new Error('Código expirado');
    }

    // Validar uso
    if (discount.usage_limit && discount.usage_count >= discount.usage_limit) {
      throw new Error('Código esgotado');
    }

    // Validar compra mínima
    if (discount.min_purchase && checkoutData.subtotal < discount.min_purchase) {
      throw new Error(`Compra mínima: ${discount.min_purchase} JC`);
    }

    // Calcular desconto
    let discountAmount = 0;
    if (discount.discount_type === 'percentage') {
      discountAmount = Math.floor(checkoutData.subtotal * discount.discount_value / 100);
      if (discount.max_discount) {
        discountAmount = Math.min(discountAmount, discount.max_discount);
      }
    } else {
      discountAmount = discount.discount_value;
    }

    // Atualizar checkout
    const newTotal = checkoutData.subtotal - discountAmount + (checkoutData.shipping || 0);

    return {
      ...checkoutData,
      discount: discountAmount,
      discountCode: discount.code,
      discountId: discount.id,
      total: Math.max(0, newTotal),
    };
  }

  // Atualizar método de envio
  updateShippingMethod(checkoutData, method) {
    if (!checkoutData.hasPhysical) {
      return checkoutData;
    }

    const shippingInfo = CONFIG.SHIPPING_METHODS[method];
    if (!shippingInfo) {
      throw new Error('Método de envio inválido');
    }

    const newTotal = checkoutData.subtotal - checkoutData.discount + shippingInfo.price;

    return {
      ...checkoutData,
      shipping: shippingInfo.price,
      shippingMethod: method,
      total: newTotal,
    };
  }

  // Processar pagamento com JestCoin
  async processPayment(userId, checkoutData, shippingAddress = null) {
    // Validar endereço se necessário
    if (checkoutData.hasPhysical && !shippingAddress) {
      throw new Error('Endereço de entrega necessário');
    }

    // Verificar saldo
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    const wallet = wallets[0];

    if (!wallet || wallet.jestcoin_balance < checkoutData.total) {
      throw new Error('Saldo insuficiente');
    }

    // Buscar profile do comprador
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];
    const user = await base44.auth.me();

    // Gerar número do pedido
    const orderNumber = `JF-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // Criar pedido
    const order = await base44.entities.Order.create({
      order_number: orderNumber,
      buyer_id: userId,
      buyer_name: profile?.display_name || user.full_name,
      buyer_email: user.email,
      seller_id: checkoutData.sellers[0], // Para pedidos com múltiplos sellers, criar pedidos separados
      items: checkoutData.items,
      subtotal: checkoutData.subtotal,
      discount: checkoutData.discount,
      discount_code: checkoutData.discountCode,
      shipping_cost: checkoutData.shipping || 0,
      total: checkoutData.total,
      payment_method: 'jestcoin',
      payment_status: 'paid',
      order_status: checkoutData.hasPhysical ? 'confirmed' : 'completed',
      shipping_address: shippingAddress,
    });

    // Debitar do comprador
    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: wallet.jestcoin_balance - checkoutData.total,
      total_spent: (wallet.total_spent || 0) + checkoutData.total,
    });

    // Registrar transação do comprador
    await base44.entities.Transaction.create({
      user_id: userId,
      type: 'spend',
      amount: checkoutData.total,
      source: 'store_purchase',
      description: `Pedido #${orderNumber}`,
      related_entity_type: 'Order',
      related_entity_id: order.id,
      status: 'completed',
    });

    // Creditar vendedores (menos taxa)
    const sellerAmounts = {};
    checkoutData.items.forEach(item => {
      if (!sellerAmounts[item.seller_id]) {
        sellerAmounts[item.seller_id] = 0;
      }
      sellerAmounts[item.seller_id] += item.total;
    });

    for (const [sellerId, amount] of Object.entries(sellerAmounts)) {
      const sellerAmount = Math.floor(amount * (100 - CONFIG.PLATFORM_FEE_PERCENT) / 100);
      
      const sellerWallets = await base44.entities.Wallet.filter({ user_id: sellerId });
      if (sellerWallets[0]) {
        await base44.entities.Wallet.update(sellerWallets[0].id, {
          jestcoin_balance: (sellerWallets[0].jestcoin_balance || 0) + sellerAmount,
          total_earned: (sellerWallets[0].total_earned || 0) + sellerAmount,
        });

        await base44.entities.Transaction.create({
          user_id: sellerId,
          type: 'earn',
          amount: sellerAmount,
          source: 'store_sale',
          description: `Venda - Pedido #${orderNumber}`,
          related_entity_type: 'Order',
          related_entity_id: order.id,
          status: 'completed',
        });

        // Notificar vendedor
        await NotificationService.create(sellerId, {
          type: 'sale',
          title: '💰 Nova Venda!',
          message: `Você vendeu no valor de ${sellerAmount} JC`,
          icon: 'ShoppingBag',
          color: 'emerald',
          entity_type: 'Order',
          entity_id: order.id,
        });
      }
    }

    // Atualizar estoque
    for (const item of checkoutData.items) {
      const product = await base44.entities.StoreItem.get(item.item_id);
      if (product && product.stock !== null) {
        await base44.entities.StoreItem.update(item.item_id, {
          stock: Math.max(0, product.stock - item.quantity),
          sold_count: (product.sold_count || 0) + item.quantity,
        });
      }
    }

    // Atualizar uso do código de desconto
    if (checkoutData.discountId) {
      const discount = await base44.entities.DiscountCode.get(checkoutData.discountId);
      await base44.entities.DiscountCode.update(checkoutData.discountId, {
        usage_count: (discount.usage_count || 0) + 1,
      });
    }

    // Limpar carrinho
    const cartItems = await base44.entities.CartItem.filter({ user_id: userId });
    for (const item of cartItems) {
      await base44.entities.CartItem.delete(item.id);
    }

    // Entregar itens digitais imediatamente
    if (!checkoutData.hasPhysical) {
      for (const item of checkoutData.items) {
        if (item.type === 'digital') {
          // Pode adicionar lógica de entrega aqui (ex: dar acesso ao arquivo)
        }
      }
    }

    // Notificar comprador
    await NotificationService.create(userId, {
      type: 'order',
      title: '✅ Pedido Confirmado!',
      message: `Pedido #${orderNumber} foi processado com sucesso`,
      icon: 'Package',
      color: 'emerald',
      entity_type: 'Order',
      entity_id: order.id,
      action_url: '/orders',
    });

    return {
      success: true,
      order,
      orderNumber,
    };
  }

  // Obter pedidos do usuário
  async getUserOrders(userId, status = null) {
    let query = { buyer_id: userId };
    if (status) query.order_status = status;

    return base44.entities.Order.filter(query, '-created_date');
  }

  // Obter pedido por ID
  async getOrder(orderId) {
    return base44.entities.Order.get(orderId);
  }

  // Atualizar status do pedido (para vendedor)
  async updateOrderStatus(orderId, sellerId, status, trackingInfo = null) {
    const order = await base44.entities.Order.get(orderId);
    if (!order) throw new Error('Pedido não encontrado');
    if (order.seller_id !== sellerId) throw new Error('Sem permissão');

    const updates = { order_status: status };
    
    if (status === 'shipped') {
      updates.shipped_at = new Date().toISOString();
      if (trackingInfo) {
        updates.tracking_number = trackingInfo.number;
        updates.tracking_url = trackingInfo.url;
      }
    }

    if (status === 'delivered') {
      updates.delivered_at = new Date().toISOString();
    }

    await base44.entities.Order.update(orderId, updates);

    // Notificar comprador
    const statusMessages = {
      processing: 'está sendo preparado',
      shipped: 'foi enviado',
      delivered: 'foi entregue',
    };

    if (statusMessages[status]) {
      await NotificationService.create(order.buyer_id, {
        type: 'order_update',
        title: 'Atualização do Pedido',
        message: `Pedido #${order.order_number} ${statusMessages[status]}`,
        icon: 'Package',
        color: 'blue',
        entity_type: 'Order',
        entity_id: orderId,
      });
    }

    return { success: true };
  }

  // Cancelar pedido
  async cancelOrder(orderId, userId, reason = '') {
    const order = await base44.entities.Order.get(orderId);
    if (!order) throw new Error('Pedido não encontrado');
    
    // Verificar se pode cancelar
    if (order.buyer_id !== userId && order.seller_id !== userId) {
      throw new Error('Sem permissão');
    }

    if (['shipped', 'delivered', 'cancelled', 'refunded'].includes(order.order_status)) {
      throw new Error('Não é possível cancelar este pedido');
    }

    // Processar reembolso
    if (order.payment_status === 'paid') {
      const buyerWallets = await base44.entities.Wallet.filter({ user_id: order.buyer_id });
      if (buyerWallets[0]) {
        await base44.entities.Wallet.update(buyerWallets[0].id, {
          jestcoin_balance: (buyerWallets[0].jestcoin_balance || 0) + order.total,
        });

        await base44.entities.Transaction.create({
          user_id: order.buyer_id,
          type: 'earn',
          amount: order.total,
          source: 'order_refund',
          description: `Reembolso - Pedido #${order.order_number}`,
          related_entity_type: 'Order',
          related_entity_id: orderId,
          status: 'completed',
        });
      }
    }

    // Atualizar pedido
    await base44.entities.Order.update(orderId, {
      order_status: 'cancelled',
      payment_status: 'refunded',
      notes: `Cancelado: ${reason}`,
    });

    // Restaurar estoque
    for (const item of order.items) {
      const product = await base44.entities.StoreItem.get(item.item_id);
      if (product && product.stock !== null) {
        await base44.entities.StoreItem.update(item.item_id, {
          stock: product.stock + item.quantity,
        });
      }
    }

    return { success: true };
  }
}

export const checkoutService = new CheckoutServiceClass();
export default checkoutService;