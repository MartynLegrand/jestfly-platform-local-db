/**
 * ProductReviewService - Sistema de avaliações de produtos
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/services/NotificationService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";

class ProductReviewServiceClass {
  // ============== REVIEW CRUD ==============

  async createReview(userId, productId, data) {
    const { rating, title, comment, images = [] } = data;

    // Validar rating
    if (!rating || rating < 1 || rating > 5) {
      throw new Error('Rating deve estar entre 1 e 5');
    }

    // Verificar se já avaliou
    const existing = await base44.entities.ProductReview.filter({
      user_id: userId,
      product_id: productId,
    });

    if (existing.length > 0) {
      throw new Error('Você já avaliou este produto');
    }

    // Buscar produto
    const products = await base44.entities.StoreItem.filter({ id: productId });
    const product = products[0];

    if (!product) {
      throw new Error('Produto não encontrado');
    }

    // Buscar perfil do usuário
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Criar review
    const review = await base44.entities.ProductReview.create({
      user_id: userId,
      user_name: profile?.display_name || userId.split('@')[0],
      user_avatar: profile?.avatar_url,
      product_id: productId,
      product_name: product.name,
      seller_id: product.artist_id,
      rating,
      title,
      comment,
      images,
      is_verified_purchase: await this.isVerifiedPurchase(userId, productId),
      helpful_count: 0,
      status: 'published',
    });

    // Atualizar rating médio do produto
    await this.updateProductRating(productId);

    // Notificar seller
    await NotificationService.create(product.artist_id, {
      type: 'store',
      title: '⭐ Nova Avaliação',
      message: `${profile?.display_name || 'Alguém'} avaliou "${product.name}" com ${rating} estrelas`,
      icon: 'Star',
      priority: 'normal',
    });

    // Award XP
    await gamificationEngine.awardXP(userId, 10, 'product_review', 'Avaliou um produto');

    return review;
  }

  async updateReview(reviewId, userId, data) {
    const review = await base44.entities.ProductReview.get(reviewId);
    if (!review) throw new Error('Avaliação não encontrada');
    if (review.user_id !== userId) throw new Error('Sem permissão');

    const updated = await base44.entities.ProductReview.update(reviewId, {
      ...data,
      updated_at: new Date().toISOString(),
    });

    // Recalcular rating do produto
    await this.updateProductRating(review.product_id);

    return updated;
  }

  async deleteReview(reviewId, userId, isAdmin = false) {
    const review = await base44.entities.ProductReview.get(reviewId);
    if (!review) throw new Error('Avaliação não encontrada');
    if (review.user_id !== userId && !isAdmin) throw new Error('Sem permissão');

    const productId = review.product_id;

    await base44.entities.ProductReview.delete(reviewId);

    // Recalcular rating
    await this.updateProductRating(productId);

    return { success: true };
  }

  async getProductReviews(productId, options = {}) {
    const { rating, sortBy = '-created_date', limit = 50 } = options;

    let query = { product_id: productId, status: 'published' };
    if (rating) query.rating = rating;

    const reviews = await base44.entities.ProductReview.filter(query, sortBy, limit);

    return reviews;
  }

  async getUserReviews(userId) {
    return base44.entities.ProductReview.filter(
      { user_id: userId },
      '-created_date'
    );
  }

  // ============== HELPFUL VOTES ==============

  async markHelpful(reviewId, userId) {
    const review = await base44.entities.ProductReview.get(reviewId);
    if (!review) throw new Error('Avaliação não encontrada');

    // Verificar se já marcou como útil
    const helpful = review.helpful_by || [];
    if (helpful.includes(userId)) {
      throw new Error('Você já marcou esta avaliação como útil');
    }

    helpful.push(userId);

    await base44.entities.ProductReview.update(reviewId, {
      helpful_count: (review.helpful_count || 0) + 1,
      helpful_by: helpful,
    });

    return { success: true };
  }

  async unmarkHelpful(reviewId, userId) {
    const review = await base44.entities.ProductReview.get(reviewId);
    if (!review) throw new Error('Avaliação não encontrada');

    const helpful = (review.helpful_by || []).filter(id => id !== userId);

    await base44.entities.ProductReview.update(reviewId, {
      helpful_count: Math.max(0, (review.helpful_count || 0) - 1),
      helpful_by: helpful,
    });

    return { success: true };
  }

  // ============== STATS ==============

  async updateProductRating(productId) {
    const reviews = await base44.entities.ProductReview.filter({
      product_id: productId,
      status: 'published',
    });

    if (reviews.length === 0) {
      await base44.entities.StoreItem.update(productId, {
        rating: 0,
        reviews_count: 0,
      });
      return;
    }

    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await base44.entities.StoreItem.update(productId, {
      rating: Math.round(avgRating * 10) / 10,
      reviews_count: reviews.length,
    });
  }

  async getProductRatingBreakdown(productId) {
    const reviews = await base44.entities.ProductReview.filter({
      product_id: productId,
      status: 'published',
    });

    const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach(r => {
      breakdown[r.rating] = (breakdown[r.rating] || 0) + 1;
    });

    return {
      total: reviews.length,
      avgRating: reviews.length > 0 
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
        : 0,
      breakdown,
      verifiedPurchases: reviews.filter(r => r.is_verified_purchase).length,
    };
  }

  // ============== HELPERS ==============

  async isVerifiedPurchase(userId, productId) {
    // Buscar orders onde o usuário comprou este produto
    const orders = await base44.entities.Order.filter({
      buyer_id: userId,
      order_status: 'completed',
    });

    for (const order of orders) {
      const items = order.items || [];
      if (items.some(item => item.item_id === productId)) {
        return true;
      }
    }

    return false;
  }

  async hasReviewed(userId, productId) {
    const reviews = await base44.entities.ProductReview.filter({
      user_id: userId,
      product_id: productId,
    });
    return reviews.length > 0;
  }
}

export const productReviewService = new ProductReviewServiceClass();
export default productReviewService;