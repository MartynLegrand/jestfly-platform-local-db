/**
 * ExclusiveContentService - Conteúdo exclusivo para membros/holders
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { fanClubService } from "@/components/services/FanClubService";

class ExclusiveContentServiceClass {
  
  async createContent(artistId, data) {
    const {
      title,
      description,
      contentType,
      fileUrl,
      thumbnailUrl,
      accessType,
      requiredTier,
      requiredNFTCollection,
      requiredBadge,
    } = data;

    const profiles = await base44.entities.Profile.filter({ created_by: artistId });
    const profile = profiles[0];

    const content = await base44.entities.ExclusiveContent.create({
      artist_id: artistId,
      artist_name: profile?.display_name || artistId.split('@')[0],
      title,
      description,
      content_type: contentType || 'video',
      file_url: fileUrl,
      thumbnail_url: thumbnailUrl,
      access_type: accessType || 'fanclub',
      required_tier: requiredTier,
      required_nft_collection: requiredNFTCollection,
      required_badge: requiredBadge,
      views_count: 0,
      likes_count: 0,
      status: 'active',
    });

    return content;
  }

  async checkAccess(contentId, userId) {
    const content = await base44.entities.ExclusiveContent.get(contentId);
    
    if (!content) {
      return { hasAccess: false, reason: 'Conteúdo não encontrado' };
    }

    if (content.status !== 'active') {
      return { hasAccess: false, reason: 'Conteúdo não disponível' };
    }

    if (content.artist_id === userId) {
      return { hasAccess: true, reason: 'owner' };
    }

    if (content.access_type === 'fanclub') {
      const fanClub = await fanClubService.getArtistFanClub(content.artist_id);
      if (!fanClub) {
        return { hasAccess: false, reason: 'Fan Club não encontrado' };
      }

      const isMember = await fanClubService.isMember(fanClub.id, userId);
      if (!isMember) {
        return { hasAccess: false, reason: 'Membership necessária', fanClubId: fanClub.id };
      }

      if (content.required_tier) {
        const members = await base44.entities.FanClubMember.filter({
          fanclub_id: fanClub.id,
          user_id: userId,
          status: 'active',
        });

        if (members.length === 0 || members[0].tier !== content.required_tier) {
          return { hasAccess: false, reason: `Tier ${content.required_tier} necessária` };
        }
      }

      return { hasAccess: true, reason: 'fanclub_member' };
    }

    if (content.access_type === 'nft_holder') {
      const nfts = await base44.entities.JestToken.filter({
        owner_id: userId,
      });

      if (content.required_nft_collection) {
        const hasNFT = nfts.some(n => n.collection_id === content.required_nft_collection);
        if (!hasNFT) {
          return { hasAccess: false, reason: 'NFT da coleção necessário' };
        }
      } else {
        if (nfts.length === 0) {
          return { hasAccess: false, reason: 'NFT necessário' };
        }
      }

      return { hasAccess: true, reason: 'nft_holder' };
    }

    if (content.access_type === 'badge_holder') {
      const badges = await base44.entities.UserBadge.filter({
        user_id: userId,
      });

      if (content.required_badge) {
        const hasBadge = badges.some(b => b.badge_id === content.required_badge);
        if (!hasBadge) {
          return { hasAccess: false, reason: 'Badge necessário' };
        }
      }

      return { hasAccess: true, reason: 'badge_holder' };
    }

    return { hasAccess: false, reason: 'Requisitos não atendidos' };
  }

  async getContent(contentId, userId) {
    const access = await this.checkAccess(contentId, userId);
    
    if (!access.hasAccess) {
      return { content: null, access };
    }

    const content = await base44.entities.ExclusiveContent.get(contentId);

    await base44.entities.ExclusiveContent.update(contentId, {
      views_count: (content.views_count || 0) + 1,
    });

    return { content, access };
  }

  async getArtistContent(artistId, options = {}) {
    const { contentType, accessType, status = 'active', limit = 50 } = options;

    let query = { artist_id: artistId };
    if (status) query.status = status;
    if (contentType) query.content_type = contentType;
    if (accessType) query.access_type = accessType;

    return base44.entities.ExclusiveContent.filter(query, '-created_date', limit);
  }

  async getUserAccessibleContent(userId, limit = 50) {
    const allContent = await base44.entities.ExclusiveContent.filter(
      { status: 'active' },
      '-created_date',
      100
    );

    const accessible = [];

    for (const content of allContent) {
      const access = await this.checkAccess(content.id, userId);
      if (access.hasAccess) {
        accessible.push({ ...content, accessReason: access.reason });
      }
      if (accessible.length >= limit) break;
    }

    return accessible;
  }

  async likeContent(contentId, userId) {
    const content = await base44.entities.ExclusiveContent.get(contentId);
    if (!content) throw new Error('Conteúdo não encontrado');

    const access = await this.checkAccess(contentId, userId);
    if (!access.hasAccess) {
      throw new Error('Sem acesso a este conteúdo');
    }

    await base44.entities.ExclusiveContent.update(contentId, {
      likes_count: (content.likes_count || 0) + 1,
    });

    await gamificationEngine.awardXP(userId, 3, 'content_like', 'Curtiu conteúdo exclusivo');

    return { success: true, newCount: (content.likes_count || 0) + 1 };
  }

  async deleteContent(contentId, artistId) {
    const content = await base44.entities.ExclusiveContent.get(contentId);
    
    if (!content) throw new Error('Conteúdo não encontrado');
    if (content.artist_id !== artistId) throw new Error('Sem permissão');

    await base44.entities.ExclusiveContent.update(contentId, {
      status: 'deleted',
    });

    return { success: true };
  }
}

export const exclusiveContentService = new ExclusiveContentServiceClass();
export default exclusiveContentService;