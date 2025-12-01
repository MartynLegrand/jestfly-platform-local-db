/**
 * GiftCardService - Sistema de cartões-presente
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { walletService } from "@/components/wallet/WalletService";
import { NotificationService } from "@/components/services/NotificationService";

class GiftCardServiceClass {
  // ============== GIFT CARD CRUD ==============

  async createGiftCard(senderId, data) {
    const { amount, recipientEmail, message, design = 'default' } = data;

    // Validar valor
    if (!amount || amount < 10) {
      throw new Error('Valor mínimo: 10 JC');
    }

    // Processar pagamento
    await walletService.deductBalance(
      senderId,
      amount,
      'gift_card_purchase',
      'Compra de Gift Card'
    );

    // Gerar código único
    const code = this.generateGiftCode();

    // Buscar perfil do sender
    const profiles = await base44.entities.Profile.filter({ created_by: senderId });
    const senderProfile = profiles[0];

    // Criar gift card (usando DiscountCode entity com adaptação)
    const giftCard = await base44.entities.DiscountCode.create({
      code,
      name: `Gift Card de ${senderProfile?.display_name || 'Anônimo'}`,
      description: message || 'Um presente para você!',
      discount_type: 'fixed',
      discount_value: amount,
      is_active: true,
      usage_limit: 1,
      usage_count: 0,
      valid_from: new Date().toISOString(),
      valid_until: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      created_by: senderId,
      metadata: {
        is_gift_card: true,
        sender_id: senderId,
        sender_name: senderProfile?.display_name,
        recipient_email: recipientEmail,
        design,
      },
    });

    // Notificar destinatário se email fornecido
    if (recipientEmail) {
      // Buscar usuário pelo email
      const users = await base44.entities.User.list();
      const recipient = users.find(u => u.email === recipientEmail);

      if (recipient) {
        await NotificationService.create(recipient.email, {
          type: 'gift',
          title: '🎁 Você Recebeu um Gift Card!',
          message: `${senderProfile?.display_name || 'Alguém'} te enviou ${amount} JC. Código: ${code}`,
          icon: 'Gift',
          priority: 'high',
        });
      }
    }

    return { success: true, code, giftCard };
  }

  async redeemGiftCard(userId, code) {
    const giftCards = await base44.entities.DiscountCode.filter({
      code: code.toUpperCase(),
      is_active: true,
    });

    if (giftCards.length === 0) {
      throw new Error('Código inválido ou expirado');
    }

    const giftCard = giftCards[0];

    // Verificar se é gift card
    if (!giftCard.metadata?.is_gift_card) {
      throw new Error('Este código não é um gift card');
    }

    // Verificar se já foi usado
    if (giftCard.usage_count >= giftCard.usage_limit) {
      throw new Error('Gift card já foi resgatado');
    }

    // Verificar validade
    if (giftCard.valid_until && new Date(giftCard.valid_until) < new Date()) {
      throw new Error('Gift card expirado');
    }

    // Verificar se não é o próprio sender tentando resgatar
    if (giftCard.created_by === userId) {
      throw new Error('Você não pode resgatar seu próprio gift card');
    }

    const amount = giftCard.discount_value;

    // Creditar ao usuário
    await walletService.addBalance(
      userId,
      amount,
      'gift_card_redeem',
      `Gift Card: ${code}`
    );

    // Marcar como usado
    await base44.entities.DiscountCode.update(giftCard.id, {
      usage_count: giftCard.usage_count + 1,
      is_active: false,
      metadata: {
        ...giftCard.metadata,
        redeemed_by: userId,
        redeemed_at: new Date().toISOString(),
      },
    });

    // Notificar sender
    if (giftCard.created_by) {
      await NotificationService.create(giftCard.created_by, {
        type: 'gift',
        title: '🎉 Gift Card Resgatado!',
        message: `Seu gift card de ${amount} JC foi resgatado!`,
        icon: 'Gift',
        priority: 'normal',
      });
    }

    // Notificar recipient
    await NotificationService.create(userId, {
      type: 'gift',
      title: '✅ Gift Card Resgatado!',
      message: `Você recebeu ${amount} JC!`,
      icon: 'Coins',
      priority: 'high',
    });

    return { success: true, amount };
  }

  async getGiftCardBalance(code) {
    const giftCards = await base44.entities.DiscountCode.filter({
      code: code.toUpperCase(),
    });

    if (giftCards.length === 0) {
      return { valid: false, error: 'Código não encontrado' };
    }

    const giftCard = giftCards[0];

    if (!giftCard.metadata?.is_gift_card) {
      return { valid: false, error: 'Não é um gift card' };
    }

    if (giftCard.usage_count >= giftCard.usage_limit) {
      return { valid: false, error: 'Já resgatado', balance: 0 };
    }

    if (giftCard.valid_until && new Date(giftCard.valid_until) < new Date()) {
      return { valid: false, error: 'Expirado', balance: 0 };
    }

    return {
      valid: true,
      balance: giftCard.discount_value,
      message: giftCard.description,
      senderName: giftCard.metadata?.sender_name,
      expiresAt: giftCard.valid_until,
    };
  }

  // ============== QUERIES ==============

  async getSentGiftCards(userId) {
    const allCodes = await base44.entities.DiscountCode.filter({
      created_by: userId,
    });

    return allCodes.filter(c => c.metadata?.is_gift_card);
  }

  async getReceivedGiftCards(userId) {
    const allCodes = await base44.entities.DiscountCode.list();
    
    return allCodes.filter(c => 
      c.metadata?.is_gift_card && 
      c.metadata?.redeemed_by === userId
    );
  }

  // ============== HELPERS ==============

  generateGiftCode() {
    const prefix = 'GIFT';
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = prefix;
    for (let i = 0; i < 12; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
      if ((i + 1) % 4 === 0 && i < 11) code += '-';
    }
    return code;
  }

  getDesignPresets() {
    return {
      default: {
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        pattern: 'dots',
      },
      festive: {
        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        pattern: 'snowflakes',
      },
      elegant: {
        background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        pattern: 'lines',
      },
      dark: {
        background: 'linear-gradient(135deg, #000000 0%, #434343 100%)',
        pattern: 'grid',
      },
    };
  }
}

export const giftCardService = new GiftCardServiceClass();
export default giftCardService;