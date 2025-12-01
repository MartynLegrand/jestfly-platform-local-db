/**
 * GiftCardService - Sistema de cartões-presente
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { walletService } from "@/components/wallet/WalletService";
import { NotificationService } from "@/components/services/NotificationService";

class GiftCardServiceClass {
  
  generateCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'GIFT-';
    for (let i = 0; i < 12; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
      if (i === 3 || i === 7) code += '-';
    }
    return code;
  }

  async purchaseGiftCard(buyerId, data) {
    const { amount, recipientEmail, message, design } = data;

    if (amount < 10) {
      throw new Error('Valor mínimo: 10 JC');
    }

    if (amount > 10000) {
      throw new Error('Valor máximo: 10000 JC');
    }

    await walletService.deductBalance(
      buyerId,
      amount,
      'gift_card_purchase',
      `Compra de Gift Card`
    );

    const buyerProfiles = await base44.entities.Profile.filter({ created_by: buyerId });
    const buyerProfile = buyerProfiles[0];

    const code = this.generateCode();
    const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    const giftCard = await base44.entities.Transaction.create({
      user_id: buyerId,
      type: 'spend',
      amount,
      source: 'gift_card',
      description: `Gift Card: ${code}`,
      status: 'completed',
      metadata: {
        is_gift_card: true,
        code,
        recipient_email: recipientEmail,
        message,
        design: design || 'default',
        original_amount: amount,
        remaining_balance: amount,
        is_redeemed: false,
        expires_at: expiresAt.toISOString(),
      },
    });

    if (recipientEmail) {
      await NotificationService.create(recipientEmail, {
        type: 'gift',
        title: '🎁 Você Recebeu um Gift Card!',
        message: `${buyerProfile?.display_name || 'Alguém'} te enviou ${amount} JC de presente${message ? `: "${message}"` : ''}`,
        icon: 'Gift',
        priority: 'high',
        metadata: {
          code,
          amount,
          sender_name: buyerProfile?.display_name,
        },
      });
    }

    return { success: true, code, giftCard };
  }

  async redeemGiftCard(userId, code) {
    const transactions = await base44.entities.Transaction.filter({
      source: 'gift_card',
    });

    const giftCard = transactions.find(t => 
      t.metadata?.code === code.toUpperCase() && !t.metadata?.is_redeemed
    );

    if (!giftCard) {
      throw new Error('Código inválido ou já utilizado');
    }

    if (new Date(giftCard.metadata.expires_at) < new Date()) {
      throw new Error('Gift Card expirado');
    }

    const amount = giftCard.metadata.remaining_balance || giftCard.amount;

    await walletService.addBalance(
      userId,
      amount,
      'gift_card_redeem',
      `Gift Card resgatado: ${code}`
    );

    await base44.entities.Transaction.update(giftCard.id, {
      metadata: {
        ...giftCard.metadata,
        is_redeemed: true,
        redeemed_by: userId,
        redeemed_at: new Date().toISOString(),
      },
    });

    await NotificationService.create(userId, {
      type: 'transaction',
      title: '✅ Gift Card Resgatado!',
      message: `Você recebeu ${amount} JC`,
      icon: 'Coins',
      priority: 'high',
    });

    if (giftCard.user_id && giftCard.user_id !== userId) {
      const profiles = await base44.entities.Profile.filter({ created_by: userId });
      await NotificationService.create(giftCard.user_id, {
        type: 'gift',
        title: '🎉 Gift Card Resgatado',
        message: `${profiles[0]?.display_name || 'Alguém'} resgatou seu gift card!`,
        icon: 'Gift',
        priority: 'normal',
      });
    }

    return { success: true, amount };
  }

  async getGiftCardBalance(code) {
    const transactions = await base44.entities.Transaction.filter({
      source: 'gift_card',
    });

    const giftCard = transactions.find(t => t.metadata?.code === code.toUpperCase());

    if (!giftCard) {
      return { found: false };
    }

    const isRedeemed = giftCard.metadata?.is_redeemed || false;
    const isExpired = new Date(giftCard.metadata?.expires_at) < new Date();

    return {
      found: true,
      isRedeemed,
      isExpired,
      balance: giftCard.metadata?.remaining_balance || giftCard.amount,
      originalAmount: giftCard.metadata?.original_amount || giftCard.amount,
      expiresAt: giftCard.metadata?.expires_at,
    };
  }

  async getUserGiftCards(userId, options = {}) {
    const { sent, received } = options;

    const transactions = await base44.entities.Transaction.filter({
      source: 'gift_card',
    });

    let filtered = transactions.filter(t => t.metadata?.is_gift_card);

    if (sent) {
      filtered = filtered.filter(t => t.user_id === userId);
    }

    if (received) {
      filtered = filtered.filter(t => 
        t.metadata?.recipient_email === userId || t.metadata?.redeemed_by === userId
      );
    }

    if (!sent && !received) {
      filtered = filtered.filter(t => 
        t.user_id === userId || 
        t.metadata?.recipient_email === userId || 
        t.metadata?.redeemed_by === userId
      );
    }

    return filtered.sort((a, b) => 
      new Date(b.created_date) - new Date(a.created_date)
    );
  }
}

export const giftCardService = new GiftCardServiceClass();
export default giftCardService;