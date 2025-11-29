/**
 * ModerationService - Sistema completo de moderação
 * Reports, blocks, mutes e ações de moderação
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from '@/components/notifications/NotificationService';

class ModerationServiceClass {
  // ============== REPORTS ==============

  async reportContent(reporterId, data) {
    const { content_type, content_id, reason, description, evidence_urls } = data;

    // Get reporter profile
    const profiles = await base44.entities.Profile.filter({ created_by: reporterId });
    const reporterProfile = profiles[0];

    // Determine reported user
    let reportedUserId = null;
    let reportedUserName = null;

    if (content_type === 'post') {
      const posts = await base44.entities.CommunityPost.filter({ id: content_id });
      if (posts[0]) {
        reportedUserId = posts[0].author_id;
        reportedUserName = posts[0].author_name;
      }
    } else if (content_type === 'comment') {
      const comments = await base44.entities.PostComment.filter({ id: content_id });
      if (comments[0]) {
        reportedUserId = comments[0].user_id;
        reportedUserName = comments[0].user_name;
      }
    } else if (content_type === 'user') {
      reportedUserId = content_id;
      const userProfiles = await base44.entities.Profile.filter({ created_by: content_id });
      reportedUserName = userProfiles[0]?.display_name;
    } else if (content_type === 'nft') {
      const nfts = await base44.entities.JestToken.filter({ id: content_id });
      if (nfts[0]) {
        reportedUserId = nfts[0].artist_id;
        reportedUserName = nfts[0].artist_name;
      }
    } else if (content_type === 'message') {
      const messages = await base44.entities.Message.filter({ id: content_id });
      if (messages[0]) {
        reportedUserId = messages[0].sender_id;
        reportedUserName = messages[0].sender_name;
      }
    }

    // Check self-report
    if (reportedUserId === reporterId) {
      return { success: false, error: 'Você não pode reportar seu próprio conteúdo' };
    }

    // Check duplicate report
    const existingReports = await base44.entities.ContentReport.filter({
      reporter_id: reporterId,
      content_type,
      content_id,
      status: 'pending',
    });

    if (existingReports.length > 0) {
      return { success: false, error: 'Você já reportou este conteúdo' };
    }

    // Determine priority based on reason
    const highPriorityReasons = ['hate_speech', 'violence', 'harassment'];
    const priority = highPriorityReasons.includes(reason) ? 'high' : 'medium';

    // Create report
    const report = await base44.entities.ContentReport.create({
      reporter_id: reporterId,
      reporter_name: reporterProfile?.display_name || 'Usuário',
      content_type,
      content_id,
      reported_user_id: reportedUserId,
      reported_user_name: reportedUserName,
      reason,
      description,
      evidence_urls: evidence_urls || [],
      status: 'pending',
      priority,
    });

    // Notify admins/staff
    const staffProfiles = await base44.entities.Profile.filter({
      persona_type: 'staff',
    });
    const adminProfiles = await base44.entities.Profile.filter({
      persona_type: 'admin',
    });

    const notifyUsers = [...staffProfiles, ...adminProfiles].slice(0, 5);
    for (const staff of notifyUsers) {
      await NotificationService.create(staff.created_by, {
        type: 'moderation',
        title: 'Novo Report',
        message: `${content_type} reportado por ${reason}`,
        icon: 'Flag',
        color: priority === 'high' ? 'red' : 'amber',
        priority,
        action_url: '/admin-moderation',
      });
    }

    return { success: true, report };
  }

  async getReports(filters = {}) {
    let reports = await base44.entities.ContentReport.list('-created_date', 100);

    if (filters.status) {
      reports = reports.filter(r => r.status === filters.status);
    }
    if (filters.content_type) {
      reports = reports.filter(r => r.content_type === filters.content_type);
    }
    if (filters.priority) {
      reports = reports.filter(r => r.priority === filters.priority);
    }

    return reports;
  }

  async resolveReport(reportId, reviewerId, resolution, notes) {
    const reports = await base44.entities.ContentReport.filter({ id: reportId });
    const report = reports[0];

    if (!report) {
      return { success: false, error: 'Report não encontrado' };
    }

    // Update report
    await base44.entities.ContentReport.update(reportId, {
      status: 'resolved',
      resolution,
      resolution_notes: notes,
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
    });

    // Execute action based on resolution
    if (resolution === 'content_removed') {
      await this._removeContent(report.content_type, report.content_id);
    } else if (resolution === 'warning') {
      await this._warnUser(report.reported_user_id, report);
    } else if (resolution === 'user_suspended') {
      await this._suspendUser(report.reported_user_id, 7); // 7 days
    } else if (resolution === 'user_banned') {
      await this._banUser(report.reported_user_id);
    }

    // Notify reporter
    await NotificationService.create(report.reporter_id, {
      type: 'system',
      title: 'Report Analisado',
      message: `Seu report foi analisado. Ação: ${this._getResolutionLabel(resolution)}`,
      icon: 'CheckCircle',
      color: 'blue',
    });

    return { success: true };
  }

  async dismissReport(reportId, reviewerId, notes) {
    await base44.entities.ContentReport.update(reportId, {
      status: 'dismissed',
      resolution: 'no_action',
      resolution_notes: notes,
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
    });

    return { success: true };
  }

  // ============== BLOCKS & MUTES ==============

  async blockUser(blockerId, blockedId) {
    if (blockerId === blockedId) {
      return { success: false, error: 'Você não pode bloquear a si mesmo' };
    }

    // Check existing block
    const existing = await base44.entities.UserBlock.filter({
      blocker_id: blockerId,
      blocked_id: blockedId,
    });

    if (existing.length > 0) {
      return { success: false, error: 'Usuário já está bloqueado' };
    }

    await base44.entities.UserBlock.create({
      blocker_id: blockerId,
      blocked_id: blockedId,
      block_type: 'block',
    });

    // Unfollow each other
    const follows = await base44.entities.UserFollow.filter({
      follower_id: blockerId,
      following_id: blockedId,
    });
    for (const f of follows) {
      await base44.entities.UserFollow.delete(f.id);
    }

    const reverseFollows = await base44.entities.UserFollow.filter({
      follower_id: blockedId,
      following_id: blockerId,
    });
    for (const f of reverseFollows) {
      await base44.entities.UserFollow.delete(f.id);
    }

    return { success: true };
  }

  async unblockUser(blockerId, blockedId) {
    const blocks = await base44.entities.UserBlock.filter({
      blocker_id: blockerId,
      blocked_id: blockedId,
    });

    for (const b of blocks) {
      await base44.entities.UserBlock.delete(b.id);
    }

    return { success: true };
  }

  async muteUser(muterId, mutedId) {
    if (muterId === mutedId) {
      return { success: false, error: 'Você não pode silenciar a si mesmo' };
    }

    const existing = await base44.entities.UserBlock.filter({
      blocker_id: muterId,
      blocked_id: mutedId,
      block_type: 'mute',
    });

    if (existing.length > 0) {
      return { success: false, error: 'Usuário já está silenciado' };
    }

    await base44.entities.UserBlock.create({
      blocker_id: muterId,
      blocked_id: mutedId,
      block_type: 'mute',
    });

    return { success: true };
  }

  async unmuteUser(muterId, mutedId) {
    const mutes = await base44.entities.UserBlock.filter({
      blocker_id: muterId,
      blocked_id: mutedId,
      block_type: 'mute',
    });

    for (const m of mutes) {
      await base44.entities.UserBlock.delete(m.id);
    }

    return { success: true };
  }

  async getBlockedUsers(userId) {
    const blocks = await base44.entities.UserBlock.filter({
      blocker_id: userId,
      block_type: 'block',
    });

    // Get profiles
    const blockedIds = blocks.map(b => b.blocked_id);
    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return blocks.map(b => ({
      ...b,
      blocked_name: profileMap[b.blocked_id]?.display_name || 'Usuário',
      blocked_avatar: profileMap[b.blocked_id]?.avatar_url,
    }));
  }

  async getMutedUsers(userId) {
    const mutes = await base44.entities.UserBlock.filter({
      blocker_id: userId,
      block_type: 'mute',
    });

    const mutedIds = mutes.map(m => m.blocked_id);
    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    return mutes.map(m => ({
      ...m,
      muted_name: profileMap[m.blocked_id]?.display_name || 'Usuário',
      muted_avatar: profileMap[m.blocked_id]?.avatar_url,
    }));
  }

  async isBlocked(userId, targetId) {
    const blocks = await base44.entities.UserBlock.filter({
      blocker_id: userId,
      blocked_id: targetId,
      block_type: 'block',
    });
    return blocks.length > 0;
  }

  async isBlockedBy(userId, targetId) {
    const blocks = await base44.entities.UserBlock.filter({
      blocker_id: targetId,
      blocked_id: userId,
      block_type: 'block',
    });
    return blocks.length > 0;
  }

  // ============== INTERNAL ACTIONS ==============

  async _removeContent(contentType, contentId) {
    if (contentType === 'post') {
      await base44.entities.CommunityPost.delete(contentId);
    } else if (contentType === 'comment') {
      await base44.entities.PostComment.delete(contentId);
    } else if (contentType === 'message') {
      await base44.entities.Message.update(contentId, { is_deleted: true });
    }
  }

  async _warnUser(userId, report) {
    await NotificationService.create(userId, {
      type: 'moderation',
      title: 'Aviso da Moderação',
      message: `Seu conteúdo foi reportado por "${this._getReasonLabel(report.reason)}". Por favor, revise as regras da comunidade.`,
      icon: 'AlertTriangle',
      color: 'amber',
      priority: 'high',
    });
  }

  async _suspendUser(userId, days) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      const suspendedUntil = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      await base44.entities.Profile.update(profiles[0].id, {
        is_suspended: true,
        suspended_until: suspendedUntil.toISOString(),
      });
    }

    await NotificationService.create(userId, {
      type: 'moderation',
      title: 'Conta Suspensa',
      message: `Sua conta foi suspensa por ${days} dias por violar as regras da comunidade.`,
      icon: 'Ban',
      color: 'red',
      priority: 'urgent',
    });
  }

  async _banUser(userId) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        is_banned: true,
        banned_at: new Date().toISOString(),
      });
    }
  }

  _getReasonLabel(reason) {
    const labels = {
      spam: 'Spam',
      harassment: 'Assédio',
      hate_speech: 'Discurso de ódio',
      violence: 'Violência',
      nudity: 'Nudez',
      copyright: 'Violação de direitos',
      fraud: 'Fraude',
      other: 'Outro',
    };
    return labels[reason] || reason;
  }

  _getResolutionLabel(resolution) {
    const labels = {
      no_action: 'Nenhuma ação necessária',
      warning: 'Aviso enviado',
      content_removed: 'Conteúdo removido',
      user_suspended: 'Usuário suspenso',
      user_banned: 'Usuário banido',
    };
    return labels[resolution] || resolution;
  }
}

export const moderationService = new ModerationServiceClass();
export default moderationService;