/**
 * ReviewService - Avaliações de produtos
 */

import { base44 } from "@/api/base44Client";

class ReviewServiceClass {
  async createReview(userId, productId, data) {
    const { rating, title, content, images } = data;

    // Get reviewer profile
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];

    // Get product
    const products = await base44.entities.StoreItem.filter({ id: productId });
    const product = products[0];

    if (!product) {
      return { success: false, error: 'Produto não encontrado' };
    }

    // Check for verified purchase
    const orders = await base44.entities.Order.filter({
      buyer_id: userId,
      order_status: 'completed',
    });

    const hasPurchased = orders.some(order => 
      order.items?.some(item => item.item_id === productId)
    );

    // Check if already reviewed
    const existingReviews = await base44.entities.ProductReview.filter({
      product_id: productId,
      reviewer_id: userId,
    });

    if (existingReviews.length > 0) {
      return { success: false, error: 'Você já avaliou este produto' };
    }

    const review = await base44.entities.ProductReview.create({
      product_id: productId,
      product_name: product.name,
      reviewer_id: userId,
      reviewer_name: profile?.display_name || 'Usuário',
      reviewer_avatar: profile?.avatar_url,
      rating,
      title,
      content,
      images: images || [],
      is_verified_purchase: hasPurchased,
      helpful_count: 0,
      status: 'approved', // Auto-approve for now
    });

    // Update product average rating
    await this._updateProductRating(productId);

    return { success: true, review };
  }

  async updateReview(reviewId, userId, data) {
    const reviews = await base44.entities.ProductReview.filter({ id: reviewId });
    const review = reviews[0];

    if (!review || review.reviewer_id !== userId) {
      return { success: false, error: 'Sem permissão' };
    }

    await base44.entities.ProductReview.update(reviewId, data);
    await this._updateProductRating(review.product_id);

    return { success: true };
  }

  async deleteReview(reviewId, userId, isAdmin = false) {
    const reviews = await base44.entities.ProductReview.filter({ id: reviewId });
    const review = reviews[0];

    if (!review) {
      return { success: false, error: 'Avaliação não encontrada' };
    }

    if (!isAdmin && review.reviewer_id !== userId) {
      return { success: false, error: 'Sem permissão' };
    }

    await base44.entities.ProductReview.delete(reviewId);
    await this._updateProductRating(review.product_id);

    return { success: true };
  }

  async getProductReviews(productId, options = {}) {
    const { sortBy = '-created_date', limit = 50 } = options;
    
    let reviews = await base44.entities.ProductReview.filter(
      { product_id: productId, status: 'approved' },
      sortBy,
      limit
    );

    // Sort by helpful count if requested
    if (options.sortBy === 'helpful') {
      reviews.sort((a, b) => (b.helpful_count || 0) - (a.helpful_count || 0));
    }

    return reviews;
  }

  async markHelpful(reviewId, userId) {
    const reviews = await base44.entities.ProductReview.filter({ id: reviewId });
    const review = reviews[0];

    if (!review) {
      return { success: false, error: 'Avaliação não encontrada' };
    }

    // Can't mark your own review
    if (review.reviewer_id === userId) {
      return { success: false, error: 'Você não pode marcar sua própria avaliação' };
    }

    await base44.entities.ProductReview.update(reviewId, {
      helpful_count: (review.helpful_count || 0) + 1,
    });

    return { success: true };
  }

  async addSellerResponse(reviewId, sellerId, response) {
    const reviews = await base44.entities.ProductReview.filter({ id: reviewId });
    const review = reviews[0];

    if (!review) {
      return { success: false, error: 'Avaliação não encontrada' };
    }

    // Verify seller owns the product
    const products = await base44.entities.StoreItem.filter({ id: review.product_id });
    if (products[0]?.created_by !== sellerId) {
      return { success: false, error: 'Sem permissão' };
    }

    await base44.entities.ProductReview.update(reviewId, {
      seller_response: response,
      seller_response_at: new Date().toISOString(),
    });

    return { success: true };
  }

  async getProductRatingStats(productId) {
    const reviews = await base44.entities.ProductReview.filter({
      product_id: productId,
      status: 'approved',
    });

    if (reviews.length === 0) {
      return {
        average: 0,
        count: 0,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      };
    }

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let total = 0;

    for (const review of reviews) {
      const rating = Math.round(review.rating);
      if (rating >= 1 && rating <= 5) {
        distribution[rating]++;
        total += review.rating;
      }
    }

    return {
      average: Math.round((total / reviews.length) * 10) / 10,
      count: reviews.length,
      distribution,
    };
  }

  async _updateProductRating(productId) {
    const stats = await this.getProductRatingStats(productId);
    
    await base44.entities.StoreItem.update(productId, {
      average_rating: stats.average,
      reviews_count: stats.count,
    });
  }
}

export const reviewService = new ReviewServiceClass();
export default reviewService;