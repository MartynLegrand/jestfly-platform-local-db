/**
 * accountDeletionCron - Processa exclusões de conta agendadas
 * Executar diariamente
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const now = new Date();

    // Buscar perfis com exclusão agendada
    const profiles = await base44.asServiceRole.entities.Profile.filter({
      deletion_requested: true,
    });

    const toDelete = profiles.filter(p => 
      p.deletion_scheduled && new Date(p.deletion_scheduled) <= now
    );

    let deletedCount = 0;

    for (const profile of toDelete) {
      const userId = profile.created_by;

      try {
        // Anonimizar perfil
        await base44.asServiceRole.entities.Profile.update(profile.id, {
          display_name: 'Usuário Removido',
          avatar_url: null,
          banner_url: null,
          bio: null,
          location: null,
          is_deleted: true,
          deletion_requested: false,
          deletion_scheduled: null,
        });

        // Anonimizar posts
        const posts = await base44.asServiceRole.entities.CommunityPost.filter({ author_id: userId });
        for (const post of posts) {
          await base44.asServiceRole.entities.CommunityPost.update(post.id, {
            author_name: 'Usuário Removido',
            author_avatar: null,
          });
        }

        // Anonimizar comentários
        const comments = await base44.asServiceRole.entities.PostComment.filter({ author_id: userId });
        for (const comment of comments) {
          await base44.asServiceRole.entities.PostComment.update(comment.id, {
            author_name: 'Usuário Removido',
            author_avatar: null,
          });
        }

        // Deletar wallet
        const wallets = await base44.asServiceRole.entities.Wallet.filter({ user_id: userId });
        for (const w of wallets) {
          await base44.asServiceRole.entities.Wallet.delete(w.id);
        }

        // Deletar sessões
        const sessions = await base44.asServiceRole.entities.UserSession.filter({ user_id: userId });
        for (const s of sessions) {
          await base44.asServiceRole.entities.UserSession.delete(s.id);
        }

        // Deletar preferências
        const prefs = await base44.asServiceRole.entities.UserPreferences.filter({ user_id: userId });
        for (const p of prefs) {
          await base44.asServiceRole.entities.UserPreferences.delete(p.id);
        }

        // Deletar notificações
        const notifications = await base44.asServiceRole.entities.Notification.filter({ user_id: userId });
        for (const n of notifications) {
          await base44.asServiceRole.entities.Notification.delete(n.id);
        }

        // Log
        await base44.asServiceRole.entities.AuditLog.create({
          user_email: 'system',
          action: 'account_deleted',
          entity_type: 'GDPR',
          details: { deleted_user: userId },
        });

        deletedCount++;
      } catch (err) {
        console.error(`Error deleting account ${userId}:`, err);
      }
    }

    return Response.json({
      success: true,
      message: `${deletedCount} contas processadas`,
      totalPending: toDelete.length,
      deletedCount,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});