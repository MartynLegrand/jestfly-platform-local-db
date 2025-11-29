/**
 * GiftCardService - Cartões presente
 */

import { base44 } from "@/api/base44Client";
import { walletService } from '@/components/wallet/WalletService';
import { NotificationService } from '@/components/notifications/NotificationService';

// Valores disponíveis para gift cards
const GIFT_CARD_VALUES = [50, 100, 250, 500, 1000];

class GiftCardServiceClass {
  // Gerar código único
  generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'JF-';
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      if (i < 3) code += '-';
    }
    return code;
  }

  // Comprar gift card
  async purchaseGiftCard(buyerId, value, recipientEmail = null, message = null) {
    if (!GIFT_CARD_VALUES.includes(value)) {
      return { success: false, error: 'Valor inválido' };
    }

    // Verificar saldo
    const wallet = await walletService.getOrCreateWallet(buyerId);
    if ((wallet.jestcoin_balance || 0) < value) {
      return { success: false, error: 'Saldo insuficiente' };
    }

    // Gerar código
    const code = this.generateCode();

    // Buscar perfil do comprador
    const profiles = await base44.entities.Profile.filter({ created_by: buyerId });

    // Debitar do comprador
    await walletService.deductBalance(buyerId, value, 'gift_card', `Gift Card ${code}`);

    // Criar gift card
    const giftCard = await base44.entities.DiscountCode.create({
      code,
      name: `Gift Card ${value} JC`,
      description: message || `Gift card de ${value} JestCoins`,
      discount_type: 'fixed',
      discount_value: value,
      min_purchase: 0,
      max_discount: value,
      usage_limit: 1,
      usage_count: 0,
      usage_per_user: 1,
      is_active: true,
      applies_to: 'all',
      metadata: {
        type: 'gift_card',
        buyer_id: buyerId,
        buyer_name: profiles[0]?.display_name,
        recipient_email: recipientEmail,
        message,
        original_value: value,
      },
    });

    // Se tem destinatário, notificar
    if (recipientEmail) {
      // Buscar usuário por email
      const recipients = await base44.entities.Profile.filter({ created_by: recipientEmail });
      if (recipients[0]) {
        await NotificationService.create(recipientEmail, {
          type: 'transaction',
          title: '🎁 Você recebeu um Gift Card!',
          message: `${profiles[0]?.display_name || 'Alguém'} te enviou ${value} JC! Código: ${code}`,
          icon: 'Gift',
          color: 'purple',
        });
      }

      // Enviar email (via integração)
      await base44.integrations.Core.SendEmail({
        to: recipientEmail,
        subject: 'Você recebeu um Gift Card Jestfly!',
        body: `
          <h2>🎁 Você recebeu um Gift Card!</h2>
          <p>${profiles[0]?.display_name || 'Alguém'} te enviou um gift card de ${value} JestCoins!</p>
          ${message ? `<p><em>"${message}"</em></p>` : ''}
          <p><strong>Código: ${code}</strong></p>
          <p>Use este código na loja Jestfly para resgatar seu crédito.</p>
        `,
      });
    }

    return {
      success: true,
      giftCard: {
        code,
        value,
        recipientEmail,
        message,
      },
    };
  }

  // Resgatar gift card
  async redeemGiftCard(userId, code) {
    const cards = await base44.entities.DiscountCode.filter({
      code: code.toUpperCase(),
      is_active: true,
    });

    const card = cards[0];

    if (!card) {
      return { success: false, error: 'Código inválido' };
    }

    if (card.metadata?.type !== 'gift_card') {
      return { success: false, error: 'Este não é um gift card' };
    }

    if (card.usage_count >= card.usage_limit) {
      return { success: false, error: 'Gift card já utilizado' };
    }

    // Não pode resgatar próprio gift card
    if (card.metadata?.buyer_id === userId) {
      return { success: false, error: 'Você não pode resgatar seu próprio gift card' };
    }

    const value = card.discount_value;

    // Creditar ao usuário
    await walletService.addBalance(userId, value, 'gift_card_redeem', `Resgate Gift Card ${code}`);

    // Marcar como usado
    await base44.entities.DiscountCode.update(card.id, {
      usage_count: 1,
      is_active: false,
      metadata: {
        ...card.metadata,
        redeemed_by: userId,
        redeemed_at: new Date().toISOString(),
      },
    });

    // Notificar comprador original
    if (card.metadata?.buyer_id) {
      const redeemerProfiles = await base44.entities.Profile.filter({ created_by: userId });
      await NotificationService.create(card.metadata.buyer_id, {
        type: 'transaction',
        title: 'Gift Card Resgatado',
        message: `${redeemerProfiles[0]?.display_name || 'Alguém'} resgatou seu gift card de ${value} JC`,
        icon: 'Gift',
        color: 'emerald',
      });
    }

    return { success: true, value };
  }

  // Verificar gift card (sem resgatar)
  async checkGiftCard(code) {
    const cards = await base44.entities.DiscountCode.filter({
      code: code.toUpperCase(),
    });

    const card = cards[0];

    if (!card || card.metadata?.type !== 'gift_card') {
      return { valid: false, error: 'Código inválido' };
    }

    if (!card.is_active || card.usage_count >= card.usage_limit) {
      return { valid: false, error: 'Gift card já utilizado' };
    }

    return {
      valid: true,
      value: card.discount_value,
      message: card.metadata?.message,
      from: card.metadata?.buyer_name,
    };
  }

  // Listar gift cards comprados
  async getPurchasedGiftCards(userId) {
    const allCards = await base44.entities.DiscountCode.list();
    
    return allCards.filter(c => 
      c.metadata?.type === 'gift_card' && 
      c.metadata?.buyer_id === userId
    );
  }

  // Valores disponíveis
  getAvailableValues() {
    return GIFT_CARD_VALUES;
  }
}

export const giftCardService = new GiftCardServiceClass();
export default giftCardService;