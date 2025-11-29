/**
 * GiftCardService - Sistema de cartões presente
 * Integrado 100% ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/notifications/NotificationService";

// Denominações disponíveis
const GIFT_CARD_DENOMINATIONS = [50, 100, 250, 500, 1000, 2500, 5000];

class GiftCardServiceClass {
  // Gerar código único
  generateCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'JFLY-';
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      if (i < 3) code += '-';
    }
    return code;
  }

  // Comprar gift card
  async purchaseGiftCard(buyerId, amount, recipientEmail = null, message = '') {
    // Validar denominação
    if (!GIFT_CARD_DENOMINATIONS.includes(amount)) {
      throw new Error('Valor inválido para gift card');
    }

    // Verificar saldo
    const wallets = await base44.entities.Wallet.filter({ user_id: buyerId });
    const wallet = wallets[0];

    if (!wallet || wallet.jestcoin_balance < amount) {
      throw new Error('Saldo insuficiente');
    }

    // Buscar profile do comprador
    const profiles = await base44.entities.Profile.filter({ created_by: buyerId });
    const buyerName = profiles[0]?.display_name || buyerId.split('@')[0];

    // Gerar código
    const code = this.generateCode();

    // Criar gift card na base (usando DiscountCode como workaround ou criar nova entidade)
    // Por simplicidade, vamos usar uma estrutura de transação especial
    const giftCard = await base44.entities.Transaction.create({
      user_id: buyerId,
      type: 'spend',
      amount,
      source: 'gift_card_purchase',
      description: `Gift Card ${code}`,
      status: 'completed',
      metadata: {
        is_gift_card: true,
        code,
        original_amount: amount,
        remaining_amount: amount,
        buyer_id: buyerId,
        buyer_name: buyerName,
        recipient_email: recipientEmail,
        message,
        is_redeemed: false,
        purchased_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 ano
      },
    });

    // Debitar do comprador
    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: wallet.jestcoin_balance - amount,
      total_spent: (wallet.total_spent || 0) + amount,
    });

    // Enviar por email se tiver destinatário
    if (recipientEmail) {
      await base44.integrations.Core.SendEmail({
        to: recipientEmail,
        subject: `🎁 Você recebeu um Gift Card de ${buyerName}!`,
        body: `
          <h2>Presente para você!</h2>
          <p>${buyerName} enviou um Gift Card de <strong>${amount} JestCoins</strong> para você!</p>
          ${message ? `<p>Mensagem: "${message}"</p>` : ''}
          <p>Seu código: <strong style="font-size: 24px; letter-spacing: 2px;">${code}</strong></p>
          <p>Resgate em: jestfly.com/redeem</p>
          <p>Válido até: ${new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toLocaleDateString()}</p>
        `,
      });
    }

    return {
      success: true,
      giftCard: {
        id: giftCard.id,
        code,
        amount,
        recipientEmail,
        message,
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      },
    };
  }

  // Verificar gift card
  async verifyGiftCard(code) {
    const transactions = await base44.entities.Transaction.filter({
      source: 'gift_card_purchase',
    });

    const giftCard = transactions.find(t => 
      t.metadata?.code === code && 
      t.metadata?.is_gift_card === true
    );

    if (!giftCard) {
      return { valid: false, reason: 'Código não encontrado' };
    }

    if (giftCard.metadata.is_redeemed) {
      return { valid: false, reason: 'Gift card já resgatado' };
    }

    if (new Date(giftCard.metadata.expires_at) < new Date()) {
      return { valid: false, reason: 'Gift card expirado' };
    }

    return {
      valid: true,
      amount: giftCard.metadata.remaining_amount,
      buyerName: giftCard.metadata.buyer_name,
      message: giftCard.metadata.message,
      expiresAt: giftCard.metadata.expires_at,
    };
  }

  // Resgatar gift card
  async redeemGiftCard(userId, code) {
    // Verificar
    const verification = await this.verifyGiftCard(code);
    if (!verification.valid) {
      throw new Error(verification.reason);
    }

    // Buscar gift card
    const transactions = await base44.entities.Transaction.filter({
      source: 'gift_card_purchase',
    });

    const giftCard = transactions.find(t => 
      t.metadata?.code === code && 
      t.metadata?.is_gift_card === true
    );

    // Creditar ao usuário
    const wallets = await base44.entities.Wallet.filter({ user_id: userId });
    let wallet = wallets[0];

    if (!wallet) {
      // Criar wallet se não existe
      wallet = await base44.entities.Wallet.create({
        user_id: userId,
        jestcoin_balance: 0,
        total_earned: 0,
        total_spent: 0,
      });
    }

    await base44.entities.Wallet.update(wallet.id, {
      jestcoin_balance: (wallet.jestcoin_balance || 0) + verification.amount,
      total_earned: (wallet.total_earned || 0) + verification.amount,
    });

    // Registrar transação de resgate
    await base44.entities.Transaction.create({
      user_id: userId,
      type: 'earn',
      amount: verification.amount,
      source: 'gift_card_redeem',
      description: `Gift Card resgatado: ${code}`,
      status: 'completed',
      metadata: {
        gift_card_code: code,
        from: giftCard.metadata.buyer_name,
      },
    });

    // Marcar como resgatado
    await base44.entities.Transaction.update(giftCard.id, {
      metadata: {
        ...giftCard.metadata,
        is_redeemed: true,
        redeemed_by: userId,
        redeemed_at: new Date().toISOString(),
        remaining_amount: 0,
      },
    });

    // Notificar
    await NotificationService.create(userId, {
      type: 'gift_card',
      title: '🎁 Gift Card Resgatado!',
      message: `+${verification.amount} JC de ${verification.buyerName}`,
      icon: 'Gift',
      color: 'emerald',
    });

    // Notificar comprador
    if (giftCard.metadata.buyer_id) {
      await NotificationService.create(giftCard.metadata.buyer_id, {
        type: 'gift_card',
        title: 'Gift Card Resgatado!',
        message: `Seu gift card foi resgatado`,
        icon: 'Gift',
        color: 'blue',
      });
    }

    return {
      success: true,
      amount: verification.amount,
      from: verification.buyerName,
    };
  }

  // Listar gift cards comprados
  async getPurchasedGiftCards(userId) {
    const transactions = await base44.entities.Transaction.filter({
      user_id: userId,
      source: 'gift_card_purchase',
    });

    return transactions
      .filter(t => t.metadata?.is_gift_card)
      .map(t => ({
        id: t.id,
        code: t.metadata.code,
        amount: t.metadata.original_amount,
        recipientEmail: t.metadata.recipient_email,
        message: t.metadata.message,
        isRedeemed: t.metadata.is_redeemed,
        redeemedAt: t.metadata.redeemed_at,
        expiresAt: t.metadata.expires_at,
        purchasedAt: t.metadata.purchased_at,
      }))
      .sort((a, b) => new Date(b.purchasedAt) - new Date(a.purchasedAt));
  }

  // Obter denominações disponíveis
  getDenominations() {
    return GIFT_CARD_DENOMINATIONS;
  }

  // Criar gift card promocional (admin)
  async createPromoGiftCard(adminId, amount, expirationDays = 30, note = '') {
    // Verificar se é admin
    const user = await base44.auth.me();
    if (user.role !== 'admin') {
      throw new Error('Apenas admins podem criar gift cards promocionais');
    }

    const code = this.generateCode();
    const expiresAt = new Date(Date.now() + expirationDays * 24 * 60 * 60 * 1000);

    const giftCard = await base44.entities.Transaction.create({
      user_id: adminId,
      type: 'system',
      amount: 0, // Não debita de ninguém
      source: 'gift_card_purchase',
      description: `Gift Card Promocional ${code}`,
      status: 'completed',
      metadata: {
        is_gift_card: true,
        is_promotional: true,
        code,
        original_amount: amount,
        remaining_amount: amount,
        buyer_id: adminId,
        buyer_name: 'Jestfly',
        is_redeemed: false,
        note,
        purchased_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
      },
    });

    return {
      success: true,
      code,
      amount,
      expiresAt: expiresAt.toISOString(),
    };
  }
}

export const giftCardService = new GiftCardServiceClass();
export default giftCardService;