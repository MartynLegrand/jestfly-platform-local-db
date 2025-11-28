import { base44 } from '@/api/base44Client';
import { NotificationService } from '@/components/notifications/NotificationService';
import { ActivityService } from '@/components/activity/ActivityService';
import { gamificationEngine } from '@/components/gamification/GamificationEngine';

class FollowServiceClass {
  // ============== FOLLOW/UNFOLLOW ==============

  async follow(followerId, followingId) {
    // Check if already following
    const existing = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: followingId,
    });

    if (existing.length > 0) {
      return { success: false, error: 'Você já segue este usuário' };
    }

    // Can't follow yourself
    if (followerId === followingId) {
      return { success: false, error: 'Você não pode seguir a si mesmo' };
    }

    // Get both profiles
    const [followerProfiles, followingProfiles] = await Promise.all([
      base44.entities.Profile.filter({ created_by: followerId }),
      base44.entities.Profile.filter({ created_by: followingId }),
    ]);

    const followerProfile = followerProfiles[0];
    const followingProfile = followingProfiles[0];

    // Check if mutual follow
    const reverseFollow = await base44.entities.UserFollow.filter({
      follower_id: followingId,
      following_id: followerId,
    });
    const isMutual = reverseFollow.length > 0;

    // Create follow record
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
    });

    // Update reverse follow to mutual if exists
    if (isMutual && reverseFollow[0]) {
      await base44.entities.UserFollow.update(reverseFollow[0].id, { is_mutual: true });
    }

    // Update follower counts
    await this.updateFollowCounts(followerId, followingId);

    // Log activity
    await ActivityService.logFollow(followerId, followingProfile, followerProfile);

    // Send notification
    await NotificationService.notifyFollow(followingId, followerProfile);

    // Award XP for following
    await gamificationEngine.awardXP(followerId, 5, 'follow', 'Seguiu um usuário');

    // Track for missions/challenges
    await gamificationEngine.trackAction(followerId, 'follow');

    return { success: true, follow, isMutual };
  }

  async unfollow(followerId, followingId) {
    const existing = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: followingId,
    });

    if (existing.length === 0) {
      return { success: false, error: 'Você não segue este usuário' };
    }

    // Delete follow record
    await base44.entities.UserFollow.delete(existing[0].id);

    // Update reverse follow to not mutual
    const reverseFollow = await base44.entities.UserFollow.filter({
      follower_id: followingId,
      following_id: followerId,
    });
    if (reverseFollow.length > 0) {
      await base44.entities.UserFollow.update(reverseFollow[0].id, { is_mutual: false });
    }

    // Update follower counts
    await this.updateFollowCounts(followerId, followingId);

    return { success: true };
  }

  // Toggle follow state
  async toggleFollow(followerId, followingId) {
    const isFollowing = await this.isFollowing(followerId, followingId);
    if (isFollowing) {
      return this.unfollow(followerId, followingId);
    } else {
      return this.follow(followerId, followingId);
    }
  }

  // ============== QUERIES ==============

  async isFollowing(followerId, followingId) {
    const follow = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: followingId,
    });
    return follow.length > 0;
  }

  async getFollowState(userId, targetId) {
    const [following, followedBy] = await Promise.all([
      this.isFollowing(userId, targetId),
      this.isFollowing(targetId, userId),
    ]);

    return {
      isFollowing: following,
      isFollowedBy: followedBy,
      isMutual: following && followedBy,
    };
  }

  // Get followers of a user
  async getFollowers(userId, limit = 50) {
    return base44.entities.UserFollow.filter(
      { following_id: userId },
      '-created_date',
      limit
    );
  }

  // Get who a user is following
  async getFollowing(userId, limit = 50) {
    return base44.entities.UserFollow.filter(
      { follower_id: userId },
      '-created_date',
      limit
    );
  }

  // Get mutual follows
  async getMutualFollows(userId, limit = 50) {
    return base44.entities.UserFollow.filter(
      { follower_id: userId, is_mutual: true },
      '-created_date',
      limit
    );
  }

  // Get close friends
  async getCloseFriends(userId, limit = 50) {
    return base44.entities.UserFollow.filter(
      { follower_id: userId, close_friend: true },
      '-created_date',
      limit
    );
  }

  // Get follower/following counts
  async getFollowCounts(userId) {
    const [followers, following] = await Promise.all([
      base44.entities.UserFollow.filter({ following_id: userId }),
      base44.entities.UserFollow.filter({ follower_id: userId }),
    ]);

    return {
      followers: followers.length,
      following: following.length,
      mutual: followers.filter(f => f.is_mutual).length,
    };
  }

  // ============== MANAGEMENT ==============

  async toggleNotifications(followerId, followingId, enabled) {
    const follow = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: followingId,
    });

    if (follow.length === 0) return { success: false };

    await base44.entities.UserFollow.update(follow[0].id, {
      notifications_enabled: enabled,
    });

    return { success: true };
  }

  async toggleCloseFriend(followerId, followingId, isClose) {
    const follow = await base44.entities.UserFollow.filter({
      follower_id: followerId,
      following_id: followingId,
    });

    if (follow.length === 0) return { success: false };

    await base44.entities.UserFollow.update(follow[0].id, {
      close_friend: isClose,
    });

    return { success: true };
  }

  // ============== SUGGESTIONS ==============

  async getSuggestions(userId, limit = 10) {
    // Get who user follows
    const following = await this.getFollowing(userId);
    const followingIds = following.map(f => f.following_id);

    // Get all profiles that user doesn't follow
    const allProfiles = await base44.entities.Profile.list('-followers_count', 100);
    
    const suggestions = allProfiles
      .filter(p => 
        p.created_by !== userId && 
        !followingIds.includes(p.created_by)
      )
      .slice(0, limit)
      .map(p => ({
        userId: p.created_by,
        displayName: p.display_name,
        avatar: p.avatar_url,
        persona: p.persona_type,
        isArtist: p.is_official_artist,
        followers: p.followers_count || 0,
      }));

    return suggestions;
  }

  // Get artists to follow
  async getArtistSuggestions(userId, limit = 10) {
    const following = await this.getFollowing(userId);
    const followingIds = following.map(f => f.following_id);

    const artists = await base44.entities.Profile.filter(
      { persona_type: 'artist', is_official_artist: true },
      '-followers_count',
      50
    );

    return artists
      .filter(a => a.created_by !== userId && !followingIds.includes(a.created_by))
      .slice(0, limit)
      .map(a => ({
        userId: a.created_by,
        displayName: a.display_name,
        avatar: a.avatar_url,
        bio: a.bio,
        followers: a.followers_count || 0,
      }));
  }

  // ============== HELPERS ==============

  async updateFollowCounts(followerId, followingId) {
    const [followerCounts, followingCounts] = await Promise.all([
      this.getFollowCounts(followerId),
      this.getFollowCounts(followingId),
    ]);

    // Update profiles
    const [followerProfiles, followingProfiles] = await Promise.all([
      base44.entities.Profile.filter({ created_by: followerId }),
      base44.entities.Profile.filter({ created_by: followingId }),
    ]);

    const updates = [];
    if (followerProfiles[0]) {
      updates.push(base44.entities.Profile.update(followerProfiles[0].id, {
        following_count: followerCounts.following,
      }));
    }
    if (followingProfiles[0]) {
      updates.push(base44.entities.Profile.update(followingProfiles[0].id, {
        followers_count: followingCounts.followers,
      }));
    }

    await Promise.all(updates);
  }
}

export const FollowService = new FollowServiceClass();
export default FollowService;