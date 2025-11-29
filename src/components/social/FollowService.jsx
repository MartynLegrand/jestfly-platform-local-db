/**
 * FollowService - Sistema de follows/seguidores
 */

import { base44 } from "@/api/base44Client";
import { ActivityService } from "@/components/activity/ActivityService";

class FollowServiceClass {
  
  // Seguir usuário
  async follow(followerId, followingId) {
    if (followerId === followingId) {
      throw new Error('Você não pode seguir a si mesmo');
    }

    // Verificar se já segue
    const existing = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: followingId,
    });

    if (existing.length > 0) {
      throw new Error('Você já segue este usuário');
    }

    // Buscar perfis
    const followerProfiles = await base44.entities.Profile.filter({ created_by: followerId });
    const followingProfiles = await base44.entities.Profile.filter({ created_by: followingId });
    
    const followerProfile = followerProfiles[0];
    const followingProfile = followingProfiles[0];

    // Verificar se é mútuo
    const reverseFollow = await base44.entities.UserFollow.filter({
      follower_id: followingId,
      following_id: followerId,
    });
    const isMutual = reverseFollow.length > 0;

    // Criar follow
    const follow = await base44.entities.UserFollow.create({
      follower_id: followerId,
      follower_name: followerProfile?.display_name || followerId.split('@')[0],
      follower_avatar: followerProfile?.avatar_url,
      following_id: followingId,
      following_name: followingProfile?.display_name || followingId.split('@')[0],
      following_avatar: followingProfile?.avatar_url,
      following_persona: followingProfile?.persona_type || 'fan',
      is_mutual: isMutual,
      notifications_enabled: true,
      close_friend: false,
    });

    // Se for mútuo, atualizar o follow reverso
    if (isMutual && reverseFollow[0]) {
      await base44.entities.UserFollow.update(reverseFollow[0].id, { is_mutual: true });
    }

    // Registrar activity
    await ActivityService.log(followerId, 'follow', {
      userProfile: followerProfile,
      targetType: 'user',
      targetUserId: followingId,
      targetUserName: followingProfile?.display_name,
      targetUserAvatar: followingProfile?.avatar_url,
    });

    // Notificar quem foi seguido
    await base44.entities.Notification.create({
      user_id: followingId,
      type: 'follow',
      title: 'Novo Seguidor!',
      message: `${followerProfile?.display_name || 'Alguém'} começou a seguir você`,
      icon: 'UserPlus',
      color: 'blue',
      sender_id: followerId,
      sender_name: followerProfile?.display_name,
      sender_avatar: followerProfile?.avatar_url,
      action_url: `/profile/${followerId}`,
    });

    return follow;
  }

  // Deixar de seguir
  async unfollow(followerId, followingId) {
    const follows = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: followingId,
    });

    if (follows.length === 0) {
      throw new Error('Você não segue este usuário');
    }

    await base44.entities.UserFollow.delete(follows[0].id);

    // Atualizar follow reverso se existir
    const reverseFollow = await base44.entities.UserFollow.filter({
      follower_id: followingId,
      following_id: followerId,
    });

    if (reverseFollow[0]) {
      await base44.entities.UserFollow.update(reverseFollow[0].id, { is_mutual: false });
    }

    return { success: true };
  }

  // Verificar se segue
  async isFollowing(followerId, followingId) {
    const follows = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: followingId,
    });
    return follows.length > 0;
  }

  // Buscar seguidores
  async getFollowers(userId, limit = 50) {
    return base44.entities.UserFollow.filter(
      { following_id: userId },
      '-created_date',
      limit
    );
  }

  // Buscar quem está seguindo
  async getFollowing(userId, limit = 50) {
    return base44.entities.UserFollow.filter(
      { follower_id: userId },
      '-created_date',
      limit
    );
  }

  // Estatísticas
  async getFollowStats(userId) {
    const followers = await this.getFollowers(userId);
    const following = await this.getFollowing(userId);

    return {
      followersCount: followers.length,
      followingCount: following.length,
      mutualCount: followers.filter(f => f.is_mutual).length,
    };
  }

  // Toggle close friend
  async toggleCloseFriend(followerId, followingId) {
    const follows = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: followingId,
    });

    if (follows.length === 0) {
      throw new Error('Você não segue este usuário');
    }

    const follow = follows[0];
    await base44.entities.UserFollow.update(follow.id, {
      close_friend: !follow.close_friend,
    });

    return { success: true, close_friend: !follow.close_friend };
  }

  // Toggle notifications
  async toggleNotifications(followerId, followingId) {
    const follows = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: followingId,
    });

    if (follows.length === 0) {
      throw new Error('Você não segue este usuário');
    }

    const follow = follows[0];
    await base44.entities.UserFollow.update(follow.id, {
      notifications_enabled: !follow.notifications_enabled,
    });

    return { success: true, notifications_enabled: !follow.notifications_enabled };
  }
}

export const FollowService = new FollowServiceClass();
export default FollowService;