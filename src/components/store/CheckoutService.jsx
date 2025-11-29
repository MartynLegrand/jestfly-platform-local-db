/**
 * CheckoutService - Fluxo completo de checkout
 */

import { base44 } from "@/api/base44Client";
import { walletService } from '@/components/wallet/WalletService';
import { orderService } from './OrderService';
import { NotificationService } from '@/components/notifications/NotificationService';

class CheckoutServiceClass {
  // Validar carrinho antes do checkout
  async validateCart(userId) {
    const cartItems = await base44.entities.CartItem.filter({ user_id: userId });
    
    if (cartItems.length === 0) {
      return { valid: false, error: 'Carrinho vazio' };
    }

    const issues = [];
    const validItems = [];

    for (const item of cartItems) {
      // Verificar se item ainda existe e está disponível
      const products = await base44.entities.StoreItem.filter({ id: item.item_id });
      const product = products[0];

      if (!product) {
        issues.push({ item_id: item.item_id, issue: 'Produto não encontrado' });
        continue;
      }

      if (!product.is_active) {
        issues.push({ item_id: item.item_id, name: product.name, issue: 'Produto indisponível' });
        continue;
      }

      if (product.stock !== undefined && product.stock < item.quantity) {
        issues.push({ 
          item_id: item.item_id, 
          name: product.name, 
          issue: `Apenas ${product.stock} em estoque`,
        });
        continue;
      }

      // Verificar se preço mudou
      if (product.price !== item.unit_price) {
        issues.push({
          item_id: item.item_id,
          name: product.name,
          issue: 'Preço atualizado',
          old_price: item.unit_price,
          new_price: product.price,
        });
        // Atualizar preço no carrinho
        await base44.entities.CartItem.update(item.id, { unit_price: product.price });
        item.unit_price = product.price;
      }

      validItems.push({
        ...item,
        product,
      });
    }

    return {
      valid: issues.length === 0,
      items: validItems,
      issues,
      subtotal: validItems.reduce((sum, i) => sum + (i.unit_price * i.quantity), 0),
    };
  }

  // Calcular totais
  async calculateTotals(userId, discountCode = null) {
    const validation = await this.validateCart(userId);
    if (!validation.valid && validation.items.length === 0) {
      return { success: false, error: validation.issues[0]?.issue };
    }

    const subtotal = validation.subtotal;
    let discount = 0;
    let discountInfo = null;

    // Aplicar desconto
    if (discountCode) {
      const discountResult = await orderService.applyDiscountCode(
        discountCode, 
        subtotal, 
        validation.items
      );
      if (discountResult.success) {
        discount = discountResult.discount;
        discountInfo = discountResult.discountInfo;
      }
    }

    // Calcular frete (físicos)
    const hasPhysical = validation.items.some(i => i.product?.item_type === 'physical');
    const shippingCost = hasPhysical ? 15 : 0; // Frete fixo por enquanto

    const total = subtotal - discount + shippingCost;

    return {
      success: true,
      items: validation.items,
      subtotal,
      discount,
      discountCode: discountInfo?.code,
      shippingCost,
      total,
      hasPhysical,
    };
  }

  // Processar checkout
  async processCheckout(userId, data) {
    const { paymentMethod = 'jestcoin', discountCode, shippingAddress } = data;

    // Validar carrinho
    const totals = await this.calculateTotals(userId, discountCode);
    if (!totals.success) {
      return { success: false, error: totals.error };
    }

    // Verificar endereço para físicos
    if (totals.hasPhysical && !shippingAddress) {
      return { success: false, error: 'Endereço de entrega obrigatório' };
    }

    // Processar por método de pagamento
    if (paymentMethod === 'jestcoin') {
      return this._processJestcoinPayment(userId, totals, shippingAddress, discountCode);
    } else {
      // Placeholder para outros métodos (Stripe, PayPal)
      return { success: false, error: 'Método de pagamento não suportado ainda' };
    }
  }

  // Pagamento com JestCoin
  async _processJestcoinPayment(userId, totals, shippingAddress, discountCode) {
    // Verificar saldo
    const wallet = await walletService.getOrCreateWallet(userId);
    if ((wallet.jestcoin_balance || 0) < totals.total) {
      return { 
        success: false, 
        error: 'Saldo insuficiente',
        required: totals.total,
        available: wallet.jestcoin_balance || 0,
      };
    }

    // Criar pedido
    const cartItems = totals.items.map(i => ({
      item_id: i.item_id,
      name: i.name,
      image: i.image,
      quantity: i.quantity,
      unit_price: i.unit_price,
      type: i.product?.item_type || 'digital',
    }));

    const orderResult = await orderService.createOrder(
      userId,
      cartItems,
      'jestcoin',
      shippingAddress,
      discountCode
    );

    return orderResult;
  }

  // Adicionar ao carrinho
  async addToCart(userId, itemId, quantity = 1) {
    // Verificar se produto existe
    const products = await base44.entities.StoreItem.filter({ id: itemId });
    const product = products[0];

    if (!product || !product.is_active) {
      return { success: false, error: 'Produto não disponível' };
    }

    // Verificar se já está no carrinho
    const existingItems = await base44.entities.CartItem.filter({
      user_id: userId,
      item_id: itemId,
    });

    if (existingItems[0]) {
      // Atualizar quantidade
      const newQuantity = existingItems[0].quantity + quantity;
      
      if (product.stock !== undefined && newQuantity > product.stock) {
        return { success: false, error: 'Quantidade excede estoque' };
      }

      await base44.entities.CartItem.update(existingItems[0].id, {
        quantity: newQuantity,
      });

      return { success: true, updated: true };
    }

    // Adicionar novo item
    await base44.entities.CartItem.create({
      user_id: userId,
      item_id: itemId,
      name: product.name,
      image: product.image_url,
      quantity,
      unit_price: product.price,
    });

    return { success: true, added: true };
  }

  // Remover do carrinho
  async removeFromCart(userId, itemId) {
    const items = await base44.entities.CartItem.filter({
      user_id: userId,
      item_id: itemId,
    });

    for (const item of items) {
      await base44.entities.CartItem.delete(item.id);
    }

    return { success: true };
  }

  // Atualizar quantidade
  async updateQuantity(userId, itemId, quantity) {
    if (quantity <= 0) {
      return this.removeFromCart(userId, itemId);
    }

    const items = await base44.entities.CartItem.filter({
      user_id: userId,
      item_id: itemId,
    });

    if (!items[0]) {
      return { success: false, error: 'Item não encontrado' };
    }

    // Verificar estoque
    const products = await base44.entities.StoreItem.filter({ id: itemId });
    if (products[0]?.stock !== undefined && quantity > products[0].stock) {
      return { success: false, error: 'Quantidade excede estoque' };
    }

    await base44.entities.CartItem.update(items[0].id, { quantity });

    return { success: true };
  }

  // Obter carrinho
  async getCart(userId) {
    const items = await base44.entities.CartItem.filter({ user_id: userId });
    
    // Enriquecer com dados atuais dos produtos
    const enriched = [];
    for (const item of items) {
      const products = await base44.entities.StoreItem.filter({ id: item.item_id });
      enriched.push({
        ...item,
        product: products[0],
        available: products[0]?.is_active && 
          (products[0]?.stock === undefined || products[0]?.stock >= item.quantity),
      });
    }

    return enriched;
  }

  // Limpar carrinho
  async clearCart(userId) {
    const items = await base44.entities.CartItem.filter({ user_id: userId });
    for (const item of items) {
      await base44.entities.CartItem.delete(item.id);
    }
    return { success: true };
  }
}

export const checkoutService = new CheckoutServiceClass();
export default checkoutService;