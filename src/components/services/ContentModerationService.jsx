/**
 * ContentModerationService - Serviço completo de moderação
 * Reports, Blocks, Ações de moderação
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/services/NotificationService";
import { AuditService } from "@/components/services/AuditService";

class ContentModerationServiceClass {
  // ============== CONTENT REPORTS ==============

  async reportContent(reporterId, data) {
    const {
      contentType, // 'post', 'comment', 'user', 'nft', 'message'
      contentId,
      reason, // 'spam', 'harassment', 'inappropriate', 'copyright', 'other'
      details,
    } = data;

    // Buscar perfil do reporter
    const profiles = await base44.entities.Profile.filter({ created_by: reporterId });
    const reporterProfile = profiles[0];

    // Verificar se já reportou este conteúdo
    const existing = await base44.entities.ContentReport.filter({
      reporter_id: reporterId,
      content_type: contentType,
      content_id: contentId,
    });

    if (existing.length > 0) {
      throw new Error('Você já reportou este conteúdo');
    }

    // Buscar informações do conteúdo
    let contentInfo = {};
    let contentOwnerId = null;

    if (contentType === 'post') {
      const posts = await base44.entities.CommunityPost.filter({ id: contentId });
      if (posts[0]) {
        contentInfo = { title: posts[0].content?.substring(0, 50), author: posts[0].author_name };
        contentOwnerId = posts[0].author_id;
      }
    } else if (contentType === 'comment') {
      const comments = await base44.entities.PostComment.filter({ id: contentId });
      if (comments[0]) {
        contentInfo = { title: comments[0].content?.substring(0, 50), author: comments[0].user_name };
        contentOwnerId = comments[0].user_id;
      }
    } else if (contentType === 'user') {
      const userProfiles = await base44.entities.Profile.filter({ created_by: contentId });
      if (userProfiles[0]) {
        contentInfo = { title: userProfiles[0].display_name };
        contentOwnerId = contentId;
      }
    } else if (contentType === 'nft') {
      const nfts = await base44.entities.JestToken.filter({ id: contentId });
      if (nfts[0]) {
        contentInfo = { title: nfts[0].name, author: nfts[0].artist_name };
        contentOwnerId = nfts[0].artist_id;
      }
    }

    // Criar report
    const report = await base44.entities.ContentReport.create({
      reporter_id: reporterId,
      reporter_name: reporterProfile?.display_name || reporterId,
      content_type: contentType,
      content_id: contentId,
      content_owner_id: contentOwnerId,
      content_info: contentInfo,
      reason,
      details,
      status: 'pending',
      priority: this.calculatePriority(reason),
    });

    // Log de auditoria
    await AuditService.log('content_reported', reporterId, {
      contentType,
      contentId,
      reason,
      reportId: report.id,
    });

    return report;
  }

  async getReports(options = {}) {
    const { status, contentType, priority, limit = 100 } = options;

    let query = {};
    if (status) query.status = status;
    if (contentType) query.content_type = contentType;
    if (priority) query.priority = priority;

    return base44.entities.ContentReport.filter(query, '-created_date', limit);
  }

  async getReportById(reportId) {
    return base44.entities.ContentReport.get(reportId);
  }

  async resolveReport(reportId, moderatorId, action, notes = '') {
    const report = await base44.entities.ContentReport.get(reportId);
    if (!report) throw new Error('Report não encontrado');

    // Atualizar report
    await base44.entities.ContentReport.update(reportId, {
      status: 'resolved',
      resolved_by: moderatorId,
      resolved_at: new Date().toISOString(),
      resolution_action: action,
      resolution_notes: notes,
    });

    // Executar ação
    if (action === 'remove') {
      await this.removeContent(report.content_type, report.content_id, moderatorId);
    } else if (action === 'warn') {
      await this.warnUser(report.content_owner_id, report.content_type, notes);
    } else if (action === 'ban') {
      await this.banUser(report.content_owner_id, moderatorId, notes);
    }

    // Log de auditoria
    await AuditService.log('report_resolved', moderatorId, {
      reportId,
      action,
      contentType: report.content_type,
      contentId: report.content_id,
    });

    return { success: true };
  }

  async dismissReport(reportId, moderatorId, reason = '') {
    const report = await base44.entities.ContentReport.get(reportId);
    if (!report) throw new Error('Report não encontrado');

    await base44.entities.ContentReport.update(reportId, {
      status: 'dismissed',
      resolved_by: moderatorId,
      resolved_at: new Date().toISOString(),
      resolution_action: 'dismissed',
      resolution_notes: reason,
    });

    await AuditService.log('report_dismissed', moderatorId, {
      reportId,
      reason,
    });

    return { success: true };
  }

  // ============== CONTENT ACTIONS ==============

  async removeContent(contentType, contentId, moderatorId) {
    if (contentType === 'post') {
      const posts = await base44.entities.CommunityPost.filter({ id: contentId });
      if (posts[0]) {
        // Notificar autor
        await NotificationService.create(posts[0].author_id, {
          type: 'moderation',
          title: '⚠️ Post Removido',
          message: 'Seu post foi removido por violar as diretrizes da comunidade.',
          icon: 'AlertTriangle',
          priority: 'high',
        });
        await base44.entities.CommunityPost.delete(contentId);
      }
    } else if (contentType === 'comment') {
      const comments = await base44.entities.PostComment.filter({ id: contentId });
      if (comments[0]) {
        await NotificationService.create(comments[0].user_id, {
          type: 'moderation',
          title: '⚠️ Comentário Removido',
          message: 'Seu comentário foi removido por violar as diretrizes.',
          icon: 'AlertTriangle',
          priority: 'normal',
        });
        await base44.entities.PostComment.delete(contentId);
      }
    } else if (contentType === 'nft') {
      const nfts = await base44.entities.JestToken.filter({ id: contentId });
      if (nfts[0]) {
        await NotificationService.create(nfts[0].artist_id, {
          type: 'moderation',
          title: '⚠️ NFT Removido',
          message: `Seu NFT "${nfts[0].name}" foi removido por violar as diretrizes.`,
          icon: 'AlertTriangle',
          priority: 'high',
        });
        // Marcar como inativo ao invés de deletar
        await base44.entities.JestToken.update(contentId, {
          is_active: false,
          moderation_status: 'removed',
        });
      }
    }

    return { success: true };
  }

  async warnUser(userId, contentType, message) {
    await NotificationService.create(userId, {
      type: 'moderation',
      title: '⚠️ Aviso de Moderação',
      message: message || `Seu ${contentType} foi sinalizado. Por favor, revise as diretrizes da comunidade.`,
      icon: 'AlertTriangle',
      priority: 'high',
    });

    // Registrar warning no perfil
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      const warnings = profiles[0].moderation_warnings || [];
      warnings.push({
        date: new Date().toISOString(),
        contentType,
        message,
      });
      await base44.entities.Profile.update(profiles[0].id, {
        moderation_warnings: warnings,
      });
    }

    return { success: true };
  }

  async banUser(userId, moderatorId, reason) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        is_banned: true,
        ban_reason: reason,
        banned_at: new Date().toISOString(),
        banned_by: moderatorId,
      });
    }

    await NotificationService.create(userId, {
      type: 'moderation',
      title: '🚫 Conta Suspensa',
      message: `Sua conta foi suspensa. Motivo: ${reason}`,
      icon: 'Ban',
      priority: 'critical',
    });

    await AuditService.log('user_banned', moderatorId, {
      userId,
      reason,
    });

    return { success: true };
  }

  async unbanUser(userId, moderatorId) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      await base44.entities.Profile.update(profiles[0].id, {
        is_banned: false,
        ban_reason: null,
        unbanned_at: new Date().toISOString(),
        unbanned_by: moderatorId,
      });
    }

    await NotificationService.create(userId, {
      type: 'moderation',
      title: '✅ Conta Reativada',
      message: 'Sua conta foi reativada. Bem-vindo de volta!',
      icon: 'CheckCircle',
      priority: 'high',
    });

    await AuditService.log('user_unbanned', moderatorId, { userId });

    return { success: true };
  }

  // ============== USER BLOCKS ==============

  async blockUser(blockerId, blockedUserId) {
    if (blockerId === blockedUserId) {
      throw new Error('Você não pode bloquear a si mesmo');
    }

    // Verificar se já bloqueou
    const existing = await base44.entities.UserBlock.filter({
      blocker_id: blockerId,
      blocked_id: blockedUserId,
    });

    if (existing.length > 0) {
      throw new Error('Usuário já bloqueado');
    }

    // Buscar perfis
    const [blockerProfiles, blockedProfiles] = await Promise.all([
      base44.entities.Profile.filter({ created_by: blockerId }),
      base44.entities.Profile.filter({ created_by: blockedUserId }),
    ]);

    await base44.entities.UserBlock.create({
      blocker_id: blockerId,
      blocker_name: blockerProfiles[0]?.display_name || blockerId,
      blocked_id: blockedUserId,
      blocked_name: blockedProfiles[0]?.display_name || blockedUserId,
    });

    // Remover follow mútuo se existir
    const follows = await base44.entities.UserFollow.filter({
      follower_id: blockerId,
      following_id: blockedUserId,
    });
    for (const follow of follows) {
      await base44.entities.UserFollow.delete(follow.id);
    }

    const reverseFollows = await base44.entities.UserFollow.filter({
      follower_id: blockedUserId,
      following_id: blockerId,
    });
    for (const follow of reverseFollows) {
      await base44.entities.UserFollow.delete(follow.id);
    }

    return { success: true };
  }

  async unblockUser(blockerId, blockedUserId) {
    const blocks = await base44.entities.UserBlock.filter({
      blocker_id: blockerId,
      blocked_id: blockedUserId,
    });

    if (blocks.length === 0) {
      throw new Error('Usuário não está bloqueado');
    }

    await base44.entities.UserBlock.delete(blocks[0].id);

    return { success: true };
  }

  async isBlocked(userId, targetUserId) {
    const blocks = await base44.entities.UserBlock.filter({
      blocker_id: userId,
      blocked_id: targetUserId,
    });
    return blocks.length > 0;
  }

  async isBlockedBy(userId, targetUserId) {
    const blocks = await base44.entities.UserBlock.filter({
      blocker_id: targetUserId,
      blocked_id: userId,
    });
    return blocks.length > 0;
  }

  async getBlockedUsers(userId) {
    return base44.entities.UserBlock.filter({ blocker_id: userId }, '-created_date');
  }

  // ============== STATS ==============

  async getModerationStats() {
    const reports = await base44.entities.ContentReport.list();
    const blocks = await base44.entities.UserBlock.list();

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const recentReports = reports.filter(r => new Date(r.created_date) > weekAgo);

    return {
      totalReports: reports.length,
      pendingReports: reports.filter(r => r.status === 'pending').length,
      resolvedReports: reports.filter(r => r.status === 'resolved').length,
      dismissedReports: reports.filter(r => r.status === 'dismissed').length,
      reportsThisWeek: recentReports.length,
      totalBlocks: blocks.length,
      reportsByReason: this.groupByReason(reports),
      reportsByType: this.groupByType(reports),
    };
  }

  // ============== HELPERS ==============

  calculatePriority(reason) {
    const priorities = {
      harassment: 'high',
      copyright: 'high',
      inappropriate: 'medium',
      spam: 'low',
      other: 'low',
    };
    return priorities[reason] || 'medium';
  }

  groupByReason(reports) {
    const groups = {};
    reports.forEach(r => {
      groups[r.reason] = (groups[r.reason] || 0) + 1;
    });
    return groups;
  }

  groupByType(reports) {
    const groups = {};
    reports.forEach(r => {
      groups[r.content_type] = (groups[r.content_type] || 0) + 1;
    });
    return groups;
  }
}

export const contentModerationService = new ContentModerationServiceClass();
export default contentModerationService;