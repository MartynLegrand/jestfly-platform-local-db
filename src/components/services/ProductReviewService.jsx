/**
 * ProductReviewService - Sistema de avaliações de produtos
 * Reviews, ratings, moderação
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/services/NotificationService";
import { gamificationEngine } from "@/components/gamification/GamificationEngine";

class ProductReviewServiceClass {
  
  async createReview(userId, productId, data) {
    const { rating, comment, images = [] } = data;

    if (!rating || rating < 1 || rating > 5) {
      throw new Error('Rating deve ser entre 1 e 5');
    }

    // Verificar se já avaliou
    const existing = await base44.entities.ProductReview.filter({
      user_id: userId,
      product_id: productId,
    });

    if (existing.length > 0) {
      throw new Error('Você já avaliou este produto');
    }

    // Verificar se comprou o produto
    const orders = await base44.entities.Order.filter({
      buyer_id: userId,
      order_status: 'completed',
    });

    const hasPurchased = orders.some(order => 
      order.items?.some(item => item.item_id === productId)
    );

    if (!hasPurchased) {
      throw new Error('Você precisa comprar o produto antes de avaliar');
    }

    // Buscar perfil
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Buscar produto
    const products = await base44.entities.StoreItem.filter({ id: productId });
    const product = products[0];

    // Criar review
    const review = await base44.entities.ProductReview.create({
      user_id: userId,
      user_name: profile?.display_name || userId.split('@')[0],
      user_avatar: profile?.avatar_url,
      product_id: productId,
      product_name: product?.name,
      seller_id: product?.artist_id,
      rating,
      comment,
      images,
      is_verified_purchase: true,
      helpful_count: 0,
      status: 'approved', // Auto-approve, pode ser 'pending' se quiser moderação
    });

    // Atualizar rating médio do produto
    await this.updateProductRating(productId);

    // Notificar vendedor
    if (product?.artist_id) {
      await NotificationService.create(product.artist_id, {
        type: 'review',
        title: '⭐ Nova Avaliação',
        message: `${profile?.display_name || 'Alguém'} avaliou "${product.name}" com ${rating} estrelas`,
        icon: 'Star',
        priority: 'normal',
      });
    }

    // Award XP
    await gamificationEngine.awardXP(userId, 10, 'review', 'Avaliou um produto');

    return review;
  }

  async updateReview(reviewId, userId, data) {
    const review = await base44.entities.ProductReview.get(reviewId);
    
    if (!review) throw new Error('Review não encontrada');
    if (review.user_id !== userId) throw new Error('Sem permissão');

    const updated = await base44.entities.ProductReview.update(reviewId, {
      ...data,
      is_edited: true,
      edited_at: new Date().toISOString(),
    });

    await this.updateProductRating(review.product_id);

    return updated;
  }

  async deleteReview(reviewId, userId, isAdmin = false) {
    const review = await base44.entities.ProductReview.get(reviewId);
    
    if (!review) throw new Error('Review não encontrada');
    if (review.user_id !== userId && !isAdmin) throw new Error('Sem permissão');

    const productId = review.product_id;

    await base44.entities.ProductReview.delete(reviewId);
    await this.updateProductRating(productId);

    return { success: true };
  }

  async getProductReviews(productId, options = {}) {
    const { limit = 50, rating, sortBy = '-created_date' } = options;

    let query = { product_id: productId, status: 'approved' };
    if (rating) query.rating = rating;

    let reviews = await base44.entities.ProductReview.filter(query, sortBy, limit);

    if (sortBy === 'helpful') {
      reviews.sort((a, b) => (b.helpful_count || 0) - (a.helpful_count || 0));
    }

    return reviews;
  }

  async getUserReviews(userId, limit = 50) {
    return base44.entities.ProductReview.filter(
      { user_id: userId },
      '-created_date',
      limit
    );
  }

  async markHelpful(reviewId, userId) {
    const review = await base44.entities.ProductReview.get(reviewId);
    if (!review) throw new Error('Review não encontrada');

    await base44.entities.ProductReview.update(reviewId, {
      helpful_count: (review.helpful_count || 0) + 1,
    });

    return { success: true, newCount: (review.helpful_count || 0) + 1 };
  }

  async updateProductRating(productId) {
    const reviews = await base44.entities.ProductReview.filter({
      product_id: productId,
      status: 'approved',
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

  async getReviewStats(productId) {
    const reviews = await base44.entities.ProductReview.filter({
      product_id: productId,
      status: 'approved',
    });

    const ratingDistribution = {
      5: reviews.filter(r => r.rating === 5).length,
      4: reviews.filter(r => r.rating === 4).length,
      3: reviews.filter(r => r.rating === 3).length,
      2: reviews.filter(r => r.rating === 2).length,
      1: reviews.filter(r => r.rating === 1).length,
    };

    const avgRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    return {
      totalReviews: reviews.length,
      averageRating: Math.round(avgRating * 10) / 10,
      ratingDistribution,
      verifiedPurchases: reviews.filter(r => r.is_verified_purchase).length,
    };
  }
}

export const productReviewService = new ProductReviewServiceClass();
export default productReviewService;