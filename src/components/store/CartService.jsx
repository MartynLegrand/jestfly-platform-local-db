import { base44 } from "@/api/base44Client";

class CartServiceClass {
  async getCartItems(userId) {
    if (!userId) return [];
    const items = await base44.entities.CartItem.filter({ user_id: userId });
    return items;
  }

  async addToCart(userId, storeItem) {
    if (!userId || !storeItem) throw new Error("Missing data");

    // Check if item already in cart
    const existing = await base44.entities.CartItem.filter({ 
      user_id: userId, 
      store_item_id: storeItem.id 
    });

    if (existing.length > 0) {
      // Update quantity
      const updated = await base44.entities.CartItem.update(existing[0].id, {
        quantity: existing[0].quantity + 1
      });
      return updated;
    }

    // Create new cart item
    const cartItem = await base44.entities.CartItem.create({
      user_id: userId,
      store_item_id: storeItem.id,
      quantity: 1,
      price_at_addition: storeItem.price,
      item_title: storeItem.title,
      item_image_url: storeItem.image_url,
      item_type: storeItem.type,
      linked_nft_id: storeItem.metadata?.linked_nft_id || null,
    });

    return cartItem;
  }

  async updateQuantity(cartItemId, quantity) {
    if (quantity <= 0) {
      return this.removeFromCart(cartItemId);
    }
    const updated = await base44.entities.CartItem.update(cartItemId, { quantity });
    return updated;
  }

  async removeFromCart(cartItemId) {
    await base44.entities.CartItem.delete(cartItemId);
    return true;
  }

  async clearCart(userId) {
    const items = await this.getCartItems(userId);
    await Promise.all(items.map(item => base44.entities.CartItem.delete(item.id)));
    return true;
  }

  async getCartTotal(userId) {
    const items = await this.getCartItems(userId);
    return items.reduce((total, item) => total + (item.price_at_addition * item.quantity), 0);
  }

  async getCartCount(userId) {
    const items = await this.getCartItems(userId);
    return items.reduce((count, item) => count + item.quantity, 0);
  }
}

export const CartService = new CartServiceClass();