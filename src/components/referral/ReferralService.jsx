import { base44 } from '@/api/base44Client';
import { walletService } from '@/components/wallet/WalletService';
import { gamificationEngine } from '@/components/gamification/GamificationEngine';

// Reward tiers based on referral count
const REFERRAL_TIERS = [
  { count: 1, jestcoin: 50, xp: 100, referredBonus: 25 },
  { count: 5, jestcoin: 75, xp: 150, referredBonus: 30 },
  { count: 10, jestcoin: 100, xp: 200, referredBonus: 40 },
  { count: 25, jestcoin: 150, xp: 300, referredBonus: 50 },
  { count: 50, jestcoin: 200, xp: 400, referredBonus: 75 },
  { count: 100, jestcoin: 300, xp: 500, referredBonus: 100 },
];

// Multi-tier referral config (tier 2, tier 3 rewards)
const MULTI_TIER_CONFIG = {
  tier2: { jestcoin: 10, xp: 20 }, // Referral of referral
  tier3: { jestcoin: 5, xp: 10 },  // Third level
};

class ReferralService {
  // ============== CODE GENERATION ==============

  // Generate unique referral code for user
  generateReferralCode(userId) {
    const base = userId.split('@')[0].toUpperCase().slice(0, 4);
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${base}-${random}`;
  }

  // Get or create user's referral code
  async getUserReferralCode(userId) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    const profile = profiles[0];
    
    if (profile?.referral_code) {
      return profile.referral_code;
    }

    // Generate and save new code
    const code = this.generateReferralCode(userId);
    if (profile) {
      await base44.entities.Profile.update(profile.id, { referral_code: code });
    }
    return code;
  }

  // Validate referral code
  async validateCode(code) {
    if (!code) return { valid: false, error: 'Código não fornecido' };

    const profiles = await base44.entities.Profile.filter({ referral_code: code.toUpperCase() });
    if (profiles.length === 0) {
      return { valid: false, error: 'Código inválido' };
    }

    return { 
      valid: true, 
      referrer: profiles[0],
      referrerId: profiles[0].created_by 
    };
  }

  // ============== REFERRAL TRACKING ==============

  // Apply referral code on signup
  async applyReferralCode(newUserId, code) {
    const validation = await this.validateCode(code);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Check if user already has a referrer
    const existingProfiles = await base44.entities.Profile.filter({ created_by: newUserId });
    if (existingProfiles[0]?.referred_by) {
      return { success: false, error: 'Você já foi indicado por alguém' };
    }

    // Check self-referral
    if (validation.referrerId === newUserId) {
      return { success: false, error: 'Você não pode usar seu próprio código' };
    }

    // Get referrer's tier
    const referrerStats = await this.getReferralStats(validation.referrerId);
    const tier = this.getTierForCount(referrerStats.totalReferrals + 1);

    // Create referral record
    const referral = await base44.entities.Referral.create({
      referrer_id: validation.referrerId,
      referred_id: newUserId,
      referral_code: code.toUpperCase(),
      status: 'pending',
      completion_action: 'signup',
      tier: tier.count,
      referrer_reward: {
        jestcoin: tier.jestcoin,
        xp: tier.xp,
        seal_points: 10,
        claimed: false,
      },
      referred_reward: {
        jestcoin: tier.referredBonus,
        xp: 50,
        seal_points: 5,
        claimed: false,
      },
      expires_at: this.getExpirationDate(30), // 30 days
    });

    // Update new user's profile with referrer
    if (existingProfiles[0]) {
      await base44.entities.Profile.update(existingProfiles[0].id, {
        referred_by: code.toUpperCase(),
      });
    }

    return { 
      success: true, 
      referral,
      referrerName: validation.referrer.display_name,
      bonus: tier.referredBonus,
    };
  }

  // Complete referral (triggered when action is completed)
  async completeReferral(referredUserId, action = 'signup') {
    const referrals = await base44.entities.Referral.filter({
      referred_id: referredUserId,
      status: 'pending',
      completion_action: action,
    });

    if (referrals.length === 0) return null;

    const referral = referrals[0];

    // Check expiration
    if (referral.expires_at && new Date(referral.expires_at) < new Date()) {
      await base44.entities.Referral.update(referral.id, { status: 'expired' });
      return { success: false, error: 'Referral expirado' };
    }

    // Mark as completed
    await base44.entities.Referral.update(referral.id, {
      status: 'completed',
      completed_at: new Date().toISOString(),
    });

    // Auto-claim rewards for both parties
    await this.claimReferralRewards(referral.id, 'referrer');
    await this.claimReferralRewards(referral.id, 'referred');

    // Track action for gamification
    await gamificationEngine.trackAction(referral.referrer_id, 'refer_friend');

    // Update leaderboard
    await gamificationEngine.updateLeaderboard(referral.referrer_id, 'referrals', 1);

    // Process multi-tier rewards
    await this.processMultiTierRewards(referredUserId);

    return { success: true, referral };
  }

  // Claim rewards
  async claimReferralRewards(referralId, party) {
    const referrals = await base44.entities.Referral.filter({ id: referralId });
    const referral = referrals[0];
    if (!referral) throw new Error('Referral não encontrado');

    const rewardField = party === 'referrer' ? 'referrer_reward' : 'referred_reward';
    const userId = party === 'referrer' ? referral.referrer_id : referral.referred_id;
    const rewards = referral[rewardField];

    if (rewards.claimed) {
      return { success: false, error: 'Recompensa já resgatada' };
    }

    // Award rewards
    if (rewards.jestcoin > 0) {
      await walletService.addBalance(userId, rewards.jestcoin, 'referral', 
        party === 'referrer' ? 'Bônus por indicação' : 'Bônus de boas-vindas');
    }

    if (rewards.xp > 0) {
      await gamificationEngine.awardXP(userId, rewards.xp, 'referral', 'Referral');
    }

    if (rewards.seal_points > 0) {
      await gamificationEngine.addSealPoints(userId, rewards.seal_points, 'referral');
    }

    // Mark as claimed
    const updateData = {
      [rewardField]: {
        ...rewards,
        claimed: true,
        claimed_at: new Date().toISOString(),
      },
    };

    // Check if both claimed → mark as rewarded
    const otherField = party === 'referrer' ? 'referred_reward' : 'referrer_reward';
    if (referral[otherField]?.claimed) {
      updateData.status = 'rewarded';
    }

    await base44.entities.Referral.update(referral.id, updateData);

    return { success: true, rewards };
  }

  // ============== STATS & ANALYTICS ==============

  async getReferralStats(userId) {
    const referrals = await base44.entities.Referral.filter({ referrer_id: userId });
    
    const stats = {
      totalReferrals: referrals.length,
      pendingReferrals: referrals.filter(r => r.status === 'pending').length,
      completedReferrals: referrals.filter(r => ['completed', 'rewarded'].includes(r.status)).length,
      expiredReferrals: referrals.filter(r => r.status === 'expired').length,
      totalEarned: {
        jestcoin: referrals
          .filter(r => r.referrer_reward?.claimed)
          .reduce((sum, r) => sum + (r.referrer_reward?.jestcoin || 0), 0),
        xp: referrals
          .filter(r => r.referrer_reward?.claimed)
          .reduce((sum, r) => sum + (r.referrer_reward?.xp || 0), 0),
      },
      currentTier: this.getTierForCount(referrals.filter(r => 
        ['completed', 'rewarded'].includes(r.status)).length),
      nextTier: this.getNextTier(referrals.filter(r => 
        ['completed', 'rewarded'].includes(r.status)).length),
      referrals: referrals.sort((a, b) => 
        new Date(b.created_date) - new Date(a.created_date)),
    };

    // Get referred names
    const referredIds = referrals.map(r => r.referred_id);
    if (referredIds.length > 0) {
      const profiles = await base44.entities.Profile.list();
      const profileMap = {};
      profiles.forEach(p => { profileMap[p.created_by] = p; });
      
      stats.referrals = stats.referrals.map(r => ({
        ...r,
        referred_name: profileMap[r.referred_id]?.display_name || r.referred_id.split('@')[0],
        referred_avatar: profileMap[r.referred_id]?.avatar_url,
      }));
    }

    return stats;
  }

  // Get referral leaderboard
  async getReferralLeaderboard(limit = 20) {
    const allReferrals = await base44.entities.Referral.filter({ 
      status: 'rewarded' 
    });

    // Group by referrer
    const referrerCounts = {};
    allReferrals.forEach(r => {
      referrerCounts[r.referrer_id] = (referrerCounts[r.referrer_id] || 0) + 1;
    });

    // Sort and get top referrers
    const sorted = Object.entries(referrerCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

    // Get profiles for names
    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return sorted.map(([userId, count], idx) => ({
      rank: idx + 1,
      userId,
      userName: profileMap[userId]?.display_name || userId.split('@')[0],
      userAvatar: profileMap[userId]?.avatar_url,
      referralCount: count,
      tier: this.getTierForCount(count),
    }));
  }

  // ============== HELPERS ==============

  getTierForCount(count) {
    const tier = [...REFERRAL_TIERS].reverse().find(t => count >= t.count);
    return tier || REFERRAL_TIERS[0];
  }

  getNextTier(count) {
    return REFERRAL_TIERS.find(t => t.count > count) || null;
  }

  getExpirationDate(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString();
  }

  // Get shareable referral link
  getReferralLink(code) {
    const baseUrl = window.location.origin;
    return `${baseUrl}?ref=${code}`;
  }

  // Copy referral link to clipboard
  async copyReferralLink(code) {
    const link = this.getReferralLink(code);
    await navigator.clipboard.writeText(link);
    return link;
  }

  // ============== MULTI-TIER REFERRAL ==============

  // Process multi-tier rewards (called when a referral completes)
  async processMultiTierRewards(referredUserId) {
    // Get config to check if multi-tier is enabled
    try {
      const { platformConfigService } = await import('@/components/config/PlatformConfigService');
      const config = await platformConfigService.getReferralConfig();
      
      if (!config.multi_tier_enabled) return;

      const tierLevels = config.tier_levels || 1;
      if (tierLevels < 2) return;

      // Find who referred this user
      const referral = (await base44.entities.Referral.filter({
        referred_id: referredUserId,
        status: 'rewarded',
      }))[0];

      if (!referral) return;

      // Award tier 2 rewards to the original referrer's referrer
      const tier1ReferrerProfile = (await base44.entities.Profile.filter({ 
        created_by: referral.referrer_id 
      }))[0];

      if (tier1ReferrerProfile?.referred_by) {
        // Find tier 2 referrer
        const tier2ReferrerProfiles = await base44.entities.Profile.filter({ 
          referral_code: tier1ReferrerProfile.referred_by 
        });
        
        if (tier2ReferrerProfiles.length > 0) {
          const tier2ReferrerId = tier2ReferrerProfiles[0].created_by;
          
          // Award tier 2 rewards
          if (MULTI_TIER_CONFIG.tier2.jestcoin > 0) {
            await walletService.addBalance(
              tier2ReferrerId, 
              MULTI_TIER_CONFIG.tier2.jestcoin, 
              'referral', 
              'Bônus de indicação Tier 2'
            );
          }
          
          if (MULTI_TIER_CONFIG.tier2.xp > 0) {
            await gamificationEngine.awardXP(
              tier2ReferrerId, 
              MULTI_TIER_CONFIG.tier2.xp, 
              'referral', 
              'Tier 2 Referral'
            );
          }

          // Process tier 3 if enabled
          if (tierLevels >= 3 && tier2ReferrerProfiles[0]?.referred_by) {
            const tier3ReferrerProfiles = await base44.entities.Profile.filter({ 
              referral_code: tier2ReferrerProfiles[0].referred_by 
            });
            
            if (tier3ReferrerProfiles.length > 0) {
              const tier3ReferrerId = tier3ReferrerProfiles[0].created_by;
              
              if (MULTI_TIER_CONFIG.tier3.jestcoin > 0) {
                await walletService.addBalance(
                  tier3ReferrerId, 
                  MULTI_TIER_CONFIG.tier3.jestcoin, 
                  'referral', 
                  'Bônus de indicação Tier 3'
                );
              }
              
              if (MULTI_TIER_CONFIG.tier3.xp > 0) {
                await gamificationEngine.awardXP(
                  tier3ReferrerId, 
                  MULTI_TIER_CONFIG.tier3.xp, 
                  'referral', 
                  'Tier 3 Referral'
                );
              }
            }
          }
        }
      }
    } catch (e) {
      console.warn('Multi-tier referral processing error:', e);
    }
  }
}

export const referralService = new ReferralService();
export default referralService;