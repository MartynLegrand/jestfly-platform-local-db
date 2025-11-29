/**
 * FollowService - Sistema de seguidores
 * Integrado 100% ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/notifications/NotificationService";

class FollowServiceClass {
  // Seguir usuário
  async follow(followerId, targetUserId) {
    if (followerId === targetUserId) {
      throw new Error('Você não pode seguir a si mesmo');
    }

    // Verificar se já segue
    const existing = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: targetUserId,
    });

    if (existing.length > 0) {
      return { success: false, message: 'Já segue este usuário' };
    }

    // Buscar profiles
    const [followerProfiles, targetProfiles] = await Promise.all([
      base44.entities.Profile.filter({ created_by: followerId }),
      base44.entities.Profile.filter({ created_by: targetUserId }),
    ]);

    const followerProfile = followerProfiles[0];
    const targetProfile = targetProfiles[0];

    // Verificar se é mutual
    const reverseFollow = await base44.entities.UserFollow.filter({
      follower_id: targetUserId,
      following_id: followerId,
    });
    const isMutual = reverseFollow.length > 0;

    // Criar follow
    await base44.entities.UserFollow.create({
      follower_id: followerId,
      follower_name: followerProfile?.display_name || 'Usuário',
      follower_avatar: followerProfile?.avatar_url,
      following_id: targetUserId,
      following_name: targetProfile?.display_name || 'Usuário',
      following_avatar: targetProfile?.avatar_url,
      following_persona: targetProfile?.persona_type || 'fan',
      is_mutual: isMutual,
    });

    // Atualizar mutual no follow reverso
    if (isMutual && reverseFollow[0]) {
      await base44.entities.UserFollow.update(reverseFollow[0].id, {
        is_mutual: true,
      });
    }

    // Atualizar contadores nos profiles
    if (followerProfile) {
      await base44.entities.Profile.update(followerProfile.id, {
        following_count: (followerProfile.following_count || 0) + 1,
      });
    }

    if (targetProfile) {
      await base44.entities.Profile.update(targetProfile.id, {
        followers_count: (targetProfile.followers_count || 0) + 1,
      });
    }

    // Notificar
    await NotificationService.notifyFollow(targetUserId, followerProfile);

    // Log activity
    await base44.entities.ActivityFeed.create({
      user_id: followerId,
      action: 'followed',
      target_type: 'User',
      target_id: targetUserId,
      target_name: targetProfile?.display_name,
    });

    return { success: true, isMutual };
  }

  // Deixar de seguir
  async unfollow(followerId, targetUserId) {
    const follows = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: targetUserId,
    });

    if (follows.length === 0) {
      return { success: false, message: 'Não segue este usuário' };
    }

    // Remover follow
    await base44.entities.UserFollow.delete(follows[0].id);

    // Se era mutual, atualizar o outro
    if (follows[0].is_mutual) {
      const reverseFollow = await base44.entities.UserFollow.filter({
        follower_id: targetUserId,
        following_id: followerId,
      });
      if (reverseFollow[0]) {
        await base44.entities.UserFollow.update(reverseFollow[0].id, {
          is_mutual: false,
        });
      }
    }

    // Atualizar contadores
    const [followerProfiles, targetProfiles] = await Promise.all([
      base44.entities.Profile.filter({ created_by: followerId }),
      base44.entities.Profile.filter({ created_by: targetUserId }),
    ]);

    if (followerProfiles[0]) {
      await base44.entities.Profile.update(followerProfiles[0].id, {
        following_count: Math.max(0, (followerProfiles[0].following_count || 0) - 1),
      });
    }

    if (targetProfiles[0]) {
      await base44.entities.Profile.update(targetProfiles[0].id, {
        followers_count: Math.max(0, (targetProfiles[0].followers_count || 0) - 1),
      });
    }

    return { success: true };
  }

  // Verificar se segue
  async isFollowing(followerId, targetUserId) {
    const follows = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: targetUserId,
    });
    return follows.length > 0;
  }

  // Obter status de follow (para UI)
  async getFollowStatus(userId, targetUserId) {
    const [isFollowing, isFollowedBy] = await Promise.all([
      this.isFollowing(userId, targetUserId),
      this.isFollowing(targetUserId, userId),
    ]);

    return {
      isFollowing,
      isFollowedBy,
      isMutual: isFollowing && isFollowedBy,
    };
  }

  // Listar seguidores
  async getFollowers(userId, limit = 50) {
    return base44.entities.UserFollow.filter(
      { following_id: userId },
      '-created_date',
      limit
    );
  }

  // Listar seguindo
  async getFollowing(userId, limit = 50) {
    return base44.entities.UserFollow.filter(
      { follower_id: userId },
      '-created_date',
      limit
    );
  }

  // Listar mutuals (amigos)
  async getMutuals(userId) {
    return base44.entities.UserFollow.filter({
      follower_id: userId,
      is_mutual: true,
    });
  }

  // Obter contagens
  async getCounts(userId) {
    const [followers, following] = await Promise.all([
      base44.entities.UserFollow.filter({ following_id: userId }),
      base44.entities.UserFollow.filter({ follower_id: userId }),
    ]);

    return {
      followers: followers.length,
      following: following.length,
      mutuals: followers.filter(f => f.is_mutual).length,
    };
  }

  // Sugestões de quem seguir
  async getSuggestions(userId, limit = 10) {
    // Buscar quem o usuário já segue
    const following = await base44.entities.UserFollow.filter({
      follower_id: userId,
    });
    const followingIds = new Set(following.map(f => f.following_id));
    followingIds.add(userId); // Não sugerir si mesmo

    // Buscar artistas oficiais
    const profiles = await base44.entities.Profile.filter({
      is_official_artist: true,
    });

    // Filtrar quem já segue
    const suggestions = profiles
      .filter(p => !followingIds.has(p.created_by))
      .slice(0, limit);

    return suggestions;
  }

  // Ativar/desativar notificações de um usuário
  async toggleNotifications(followerId, targetUserId, enabled) {
    const follows = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: targetUserId,
    });

    if (follows[0]) {
      await base44.entities.UserFollow.update(follows[0].id, {
        notifications_enabled: enabled,
      });
    }

    return { success: true };
  }

  // Marcar como close friend
  async setCloseFriend(followerId, targetUserId, isClose) {
    const follows = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: targetUserId,
    });

    if (follows[0]) {
      await base44.entities.UserFollow.update(follows[0].id, {
        close_friend: isClose,
      });
    }

    return { success: true };
  }
}

export const followService = new FollowServiceClass();
export default followService;