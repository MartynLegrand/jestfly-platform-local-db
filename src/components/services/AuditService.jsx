import { base44 } from "@/api/base44Client";

// Centralized Audit Logging Service
// Records all important actions for compliance and debugging

class AuditServiceClass {
  constructor() {
    this.queue = [];
    this.isProcessing = false;
    this.batchSize = 10;
    this.flushInterval = 5000; // 5 seconds
    
    // Start batch processor
    if (typeof window !== 'undefined') {
      setInterval(() => this.flush(), this.flushInterval);
    }
  }

  async log(action, details = {}) {
    try {
      const user = await base44.auth.me();
      
      const entry = {
        user_id: user?.id || 'anonymous',
        user_email: user?.email || 'anonymous',
        action,
        entity_type: details.entity_type || null,
        entity_id: details.entity_id || null,
        details: {
          ...details,
          timestamp: new Date().toISOString(),
        },
        persona: details.persona || 'system',
        ip_address: details.ip_address || null,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
      };

      // Add to queue for batch processing
      this.queue.push(entry);

      // If queue is full, flush immediately
      if (this.queue.length >= this.batchSize) {
        await this.flush();
      }

      return entry;
    } catch (error) {
      console.error('Audit log failed:', error);
      return null;
    }
  }

  async flush() {
    if (this.isProcessing || this.queue.length === 0) return;

    this.isProcessing = true;
    const batch = this.queue.splice(0, this.batchSize);

    try {
      // Bulk create audit entries
      await base44.entities.AuditLog.bulkCreate(batch);
    } catch (error) {
      // Put failed entries back in queue
      this.queue.unshift(...batch);
      console.error('Audit flush failed:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  // Convenience methods for common actions
  async logLogin(user) {
    return this.log('user_login', {
      entity_type: 'User',
      entity_id: user?.id,
      persona: 'system',
    });
  }

  async logLogout(user) {
    return this.log('user_logout', {
      entity_type: 'User',
      entity_id: user?.id,
      persona: 'system',
    });
  }

  async logCreate(entityType, entityId, persona, extra = {}) {
    return this.log('create', {
      entity_type: entityType,
      entity_id: entityId,
      persona,
      ...extra,
    });
  }

  async logUpdate(entityType, entityId, persona, changes = {}) {
    return this.log('update', {
      entity_type: entityType,
      entity_id: entityId,
      persona,
      changes,
    });
  }

  async logDelete(entityType, entityId, persona) {
    return this.log('delete', {
      entity_type: entityType,
      entity_id: entityId,
      persona,
    });
  }

  // Alias for backward compatibility
  async logEntityDelete(entityType, entityId, persona) {
    return this.logDelete(entityType, entityId, persona);
  }

  async logEntityCreate(entityType, entityId, data = {}) {
    return this.logCreate(entityType, entityId, 'artist', { data });
  }

  async logEntityUpdate(entityType, entityId, data = {}) {
    return this.logUpdate(entityType, entityId, 'artist', data);
  }

  async logPurchase(itemType, itemId, amount, currency = 'jestcoin') {
    return this.log('purchase', {
      entity_type: itemType,
      entity_id: itemId,
      persona: 'fan',
      amount,
      currency,
    });
  }

  async logAirdropClaim(campaignId, reward) {
    return this.log('claim_airdrop', {
      entity_type: 'AirdropCampaign',
      entity_id: campaignId,
      persona: 'fan',
      reward,
    });
  }

  async logNFTMint(tokenId, artistId) {
    return this.log('nft_mint', {
      entity_type: 'JestToken',
      entity_id: tokenId,
      persona: 'artist',
      artist_id: artistId,
    });
  }

  async logNFTTransfer(tokenId, fromId, toId) {
    return this.log('nft_transfer', {
      entity_type: 'JestToken',
      entity_id: tokenId,
      persona: 'system',
      from_user: fromId,
      to_user: toId,
    });
  }

  async logStakeStart(tokenId, duration) {
    return this.log('stake_start', {
      entity_type: 'NFTStake',
      entity_id: tokenId,
      persona: 'fan',
      duration,
    });
  }

  async logStakeEnd(tokenId, rewards) {
    return this.log('stake_end', {
      entity_type: 'NFTStake',
      entity_id: tokenId,
      persona: 'fan',
      rewards,
    });
  }

  async logPermissionChange(userId, changes) {
    return this.log('permission_change', {
      entity_type: 'User',
      entity_id: userId,
      persona: 'admin',
      changes,
    });
  }

  async logConfigChange(configType, changes) {
    return this.log('config_change', {
      entity_type: configType,
      persona: 'admin',
      changes,
    });
  }

  async logModeration(action, targetType, targetId, reason) {
    return this.log(`moderation_${action}`, {
      entity_type: targetType,
      entity_id: targetId,
      persona: 'staff',
      reason,
    });
  }
}

export const AuditService = new AuditServiceClass();
export default AuditService;