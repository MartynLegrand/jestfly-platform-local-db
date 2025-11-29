/**
 * CartService - Gerencia carrinho de compras
 */

import { base44 } from "@/api/base44Client";
import { walletService } from "@/components/wallet/WalletService";

class CartServiceClass {
  
  // Adicionar item ao carrinho
  async addToCart(userId, itemId, quantity = 1) {
    // Buscar item
    const items = await base44.entities.StoreItem.filter({ id: itemId });
    const item = items[0];
    
    if (!item) throw new Error('Item não encontrado');
    if (!item.is_available) throw new Error('Item indisponível');
    if ((item.stock || 0) < quantity) throw new Error('Estoque insuficiente');

    // Verificar se já existe no carrinho
    const existingCart = await base44.entities.CartItem.filter({
      user_id: userId,
      item_id: itemId,
    });

    if (existingCart.length > 0) {
      // Atualizar quantidade
      const cartItem = existingCart[0];
      const newQuantity = cartItem.quantity + quantity;
      
      if (newQuantity > (item.stock || 0)) {
        throw new Error('Quantidade excede estoque');
      }

      return base44.entities.CartItem.update(cartItem.id, {
        quantity: newQuantity,
      });
    } else {
      // Criar novo item no carrinho
      return base44.entities.CartItem.create({
        user_id: userId,
        item_id: itemId,
        item_name: item.name,
        item_image: item.image_url,
        artist_name: item.artist_name,
        price: item.price,
        quantity,
        category: item.category,
        is_digital: item.is_digital,
      });
    }
  }

  // Remover item do carrinho
  async removeFromCart(cartItemId) {
    return base44.entities.CartItem.delete(cartItemId);
  }

  // Atualizar quantidade
  async updateQuantity(cartItemId, quantity) {
    if (quantity <= 0) {
      return this.removeFromCart(cartItemId);
    }

    return base44.entities.CartItem.update(cartItemId, { quantity });
  }

  // Limpar carrinho
  async clearCart(userId) {
    const cartItems = await base44.entities.CartItem.filter({ user_id: userId });
    await Promise.all(cartItems.map(item => base44.entities.CartItem.delete(item.id)));
    return { success: true };
  }

  // Finalizar compra
  async checkout(userId) {
    // Buscar carrinho
    const cartItems = await base44.entities.CartItem.filter({ user_id: userId });
    
    if (cartItems.length === 0) {
      throw new Error('Carrinho vazio');
    }

    // Calcular total
    const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Verificar saldo
    const wallet = await walletService.getWallet(userId);
    if ((wallet?.jestcoin_balance || 0) < total) {
      throw new Error('Saldo insuficiente');
    }

    // Verificar estoque
    for (const cartItem of cartItems) {
      const storeItems = await base44.entities.StoreItem.filter({ id: cartItem.item_id });
      const storeItem = storeItems[0];
      
      if (!storeItem || !storeItem.is_available) {
        throw new Error(`${cartItem.item_name} não está mais disponível`);
      }
      
      if ((storeItem.stock || 0) < cartItem.quantity) {
        throw new Error(`Estoque insuficiente para ${cartItem.item_name}`);
      }
    }

    // Processar pagamento
    await walletService.spendBalance(userId, total, 'store_purchase', 'Compra na loja');

    // Atualizar estoque e sales_count
    for (const cartItem of cartItems) {
      const storeItems = await base44.entities.StoreItem.filter({ id: cartItem.item_id });
      const storeItem = storeItems[0];
      
      await base44.entities.StoreItem.update(cartItem.item_id, {
        stock: Math.max(0, (storeItem.stock || 0) - cartItem.quantity),
        sales_count: (storeItem.sales_count || 0) + cartItem.quantity,
      });

      // Pagar ao artista (80%)
      const artistShare = Math.floor(cartItem.price * cartItem.quantity * 0.8);
      await walletService.addBalance(
        storeItem.artist_id,
        artistShare,
        'store_sale',
        `Venda: ${cartItem.item_name}`
      );
    }

    // Criar transação
    await base44.entities.Transaction.create({
      user_id: userId,
      type: 'spend',
      amount: total,
      source: 'store',
      description: `Compra na loja (${cartItems.length} itens)`,
      status: 'completed',
      metadata: {
        items: cartItems.map(ci => ({
          item_id: ci.item_id,
          name: ci.item_name,
          quantity: ci.quantity,
          price: ci.price,
        })),
      },
    });

    // Limpar carrinho
    await this.clearCart(userId);

    // Criar notificação
    await base44.entities.Notification.create({
      user_id: userId,
      type: 'transaction',
      title: '🛍️ Compra Confirmada!',
      message: `Compra de ${total} JC realizada com sucesso`,
      icon: 'ShoppingCart',
      color: 'emerald',
    });

    return {
      success: true,
      total,
      itemCount: cartItems.length,
    };
  }

  // Buscar carrinho do usuário
  async getCart(userId) {
    return base44.entities.CartItem.filter({ user_id: userId }, '-created_date');
  }

  // Calcular total do carrinho
  async getCartTotal(userId) {
    const cartItems = await this.getCart(userId);
    return cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }
}

export const CartService = new CartServiceClass();
export default CartService;