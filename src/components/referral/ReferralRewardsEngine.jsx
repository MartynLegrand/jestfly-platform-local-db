/**
 * ReferralRewardsEngine - Motor automático de distribuição de rewards de referral
 * Processa pendentes, valida expiração, distribui automaticamente
 */

import { base44 } from "@/api/base44Client";
import referralService from "./ReferralService";

class ReferralRewardsEngineClass {
  // Processar todos referrals pendentes (auto-claim)
  async processAllPending() {
    const pendingReferrals = await base44.entities.Referral.filter({ 
      status: 'completed' 
    });

    const results = [];

    for (const referral of pendingReferrals) {
      try {
        // Claim rewards for referrer
        if (!referral.referrer_reward?.claimed) {
          await referralService.claimReferralRewards(referral.id, 'referrer');
        }

        // Claim rewards for referred
        if (!referral.referred_reward?.claimed) {
          await referralService.claimReferralRewards(referral.id, 'referred');
        }

        results.push({ 
          referralId: referral.id, 
          success: true 
        });
      } catch (error) {
        results.push({ 
          referralId: referral.id, 
          success: false, 
          error: error.message 
        });
      }
    }

    return {
      processed: results.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results,
    };
  }

  // Processar expirações
  async processExpirations() {
    const now = new Date();
    const pendingReferrals = await base44.entities.Referral.filter({ 
      status: 'pending' 
    });

    const expired = pendingReferrals.filter(r => 
      r.expires_at && new Date(r.expires_at) < now
    );

    for (const referral of expired) {
      await base44.entities.Referral.update(referral.id, { 
        status: 'expired' 
      });
    }

    return { 
      expired: expired.length,
      ids: expired.map(r => r.id),
    };
  }

  // Auto-processar na inicialização do usuário
  async autoProcessUserReferrals(userId) {
    // Check if user has completed referrals to process
    const referrals = await base44.entities.Referral.filter({
      referred_id: userId,
      status: 'pending',
    });

    for (const referral of referrals) {
      // Auto-complete signup referrals
      if (referral.completion_action === 'signup') {
        await referralService.completeReferral(userId, 'signup');
      }
    }

    // Check for pending claims as referrer
    const asReferrer = await base44.entities.Referral.filter({
      referrer_id: userId,
      status: 'completed',
    });

    for (const referral of asReferrer) {
      if (!referral.referrer_reward?.claimed) {
        await referralService.claimReferralRewards(referral.id, 'referrer');
      }
    }

    return { processed: referrals.length + asReferrer.length };
  }

  // Validar e completar ações de referral
  async validateReferralAction(userId, action) {
    const referrals = await base44.entities.Referral.filter({
      referred_id: userId,
      status: 'pending',
      completion_action: action,
    });

    for (const referral of referrals) {
      await referralService.completeReferral(userId, action);
    }

    return { completed: referrals.length };
  }

  // Obter estatísticas globais de referral
  async getGlobalStats() {
    const allReferrals = await base44.entities.Referral.list();

    return {
      total: allReferrals.length,
      pending: allReferrals.filter(r => r.status === 'pending').length,
      completed: allReferrals.filter(r => r.status === 'completed').length,
      rewarded: allReferrals.filter(r => r.status === 'rewarded').length,
      expired: allReferrals.filter(r => r.status === 'expired').length,
      totalJCDistributed: allReferrals
        .filter(r => r.referrer_reward?.claimed)
        .reduce((sum, r) => sum + (r.referrer_reward.jestcoin || 0), 0),
      totalXPDistributed: allReferrals
        .filter(r => r.referrer_reward?.claimed)
        .reduce((sum, r) => sum + (r.referrer_reward.xp || 0), 0),
    };
  }
}

export const referralRewardsEngine = new ReferralRewardsEngineClass();
export default referralRewardsEngine;