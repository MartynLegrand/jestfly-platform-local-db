/**
 * GroupChatService - Sistema de conversas em grupo
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/services/NotificationService";

class GroupChatServiceClass {
  // ============== GROUP CREATION ==============

  async createGroup(creatorId, data) {
    const { name, description, participantIds, groupType = 'private', maxMembers = 50 } = data;

    // Validar
    if (!name) throw new Error('Nome do grupo obrigatório');
    if (!participantIds || participantIds.length < 2) {
      throw new Error('Mínimo de 2 participantes além do criador');
    }

    // Buscar perfis dos participantes
    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    const allParticipantIds = [creatorId, ...participantIds];
    const participants = allParticipantIds.map(id => ({
      id,
      name: profileMap[id]?.display_name || id.split('@')[0],
      avatar: profileMap[id]?.avatar_url,
      role: id === creatorId ? 'admin' : 'member',
      joined_at: new Date().toISOString(),
    }));

    // Criar conversa em grupo
    const group = await base44.entities.Conversation.create({
      type: 'group',
      name,
      description,
      participant_ids: allParticipantIds,
      participants,
      group_type: groupType,
      max_members: maxMembers,
      created_by: creatorId,
      admins: [creatorId],
      last_message_at: new Date().toISOString(),
      unread_count: {},
    });

    // Notificar participantes
    for (const pid of participantIds) {
      await NotificationService.create(pid, {
        type: 'message',
        title: '👥 Adicionado a um Grupo',
        message: `Você foi adicionado ao grupo "${name}"`,
        icon: 'Users',
        priority: 'normal',
        actionUrl: `/messages?conversation=${group.id}`,
      });
    }

    return group;
  }

  async updateGroup(groupId, userId, data) {
    const group = await base44.entities.Conversation.get(groupId);
    if (!group) throw new Error('Grupo não encontrado');
    if (group.type !== 'group') throw new Error('Não é uma conversa em grupo');

    // Verificar se é admin
    if (!group.admins?.includes(userId)) {
      throw new Error('Apenas admins podem editar o grupo');
    }

    await base44.entities.Conversation.update(groupId, data);

    return { success: true };
  }

  // ============== MEMBER MANAGEMENT ==============

  async addMember(groupId, adminId, newMemberId) {
    const group = await base44.entities.Conversation.get(groupId);
    if (!group) throw new Error('Grupo não encontrado');
    if (group.type !== 'group') throw new Error('Não é um grupo');

    // Verificar se é admin
    if (!group.admins?.includes(adminId)) {
      throw new Error('Apenas admins podem adicionar membros');
    }

    // Verificar limite
    if (group.max_members && group.participant_ids.length >= group.max_members) {
      throw new Error('Grupo está lotado');
    }

    // Verificar se já é membro
    if (group.participant_ids.includes(newMemberId)) {
      throw new Error('Usuário já é membro');
    }

    // Buscar perfil do novo membro
    const profiles = await base44.entities.Profile.filter({ created_by: newMemberId });
    const profile = profiles[0];

    const updatedParticipantIds = [...group.participant_ids, newMemberId];
    const updatedParticipants = [
      ...group.participants,
      {
        id: newMemberId,
        name: profile?.display_name || newMemberId.split('@')[0],
        avatar: profile?.avatar_url,
        role: 'member',
        joined_at: new Date().toISOString(),
      },
    ];

    await base44.entities.Conversation.update(groupId, {
      participant_ids: updatedParticipantIds,
      participants: updatedParticipants,
    });

    // Criar mensagem de sistema
    await base44.entities.Message.create({
      conversation_id: groupId,
      sender_id: 'system',
      sender_name: 'Sistema',
      content: `${profile?.display_name || newMemberId} entrou no grupo`,
      message_type: 'system',
    });

    // Notificar novo membro
    await NotificationService.create(newMemberId, {
      type: 'message',
      title: '👥 Adicionado ao Grupo',
      message: `Você foi adicionado ao grupo "${group.name}"`,
      icon: 'Users',
      priority: 'normal',
      actionUrl: `/messages?conversation=${groupId}`,
    });

    return { success: true };
  }

  async removeMember(groupId, adminId, memberId) {
    const group = await base44.entities.Conversation.get(groupId);
    if (!group) throw new Error('Grupo não encontrado');

    // Verificar se é admin
    if (!group.admins?.includes(adminId) && adminId !== memberId) {
      throw new Error('Apenas admins podem remover membros');
    }

    // Não pode remover o criador
    if (memberId === group.created_by && adminId !== memberId) {
      throw new Error('Não é possível remover o criador do grupo');
    }

    const updatedParticipantIds = group.participant_ids.filter(id => id !== memberId);
    const updatedParticipants = group.participants.filter(p => p.id !== memberId);
    const updatedAdmins = (group.admins || []).filter(id => id !== memberId);

    await base44.entities.Conversation.update(groupId, {
      participant_ids: updatedParticipantIds,
      participants: updatedParticipants,
      admins: updatedAdmins,
    });

    // Mensagem de sistema
    const profiles = await base44.entities.Profile.filter({ created_by: memberId });
    await base44.entities.Message.create({
      conversation_id: groupId,
      sender_id: 'system',
      sender_name: 'Sistema',
      content: `${profiles[0]?.display_name || memberId} saiu do grupo`,
      message_type: 'system',
    });

    return { success: true };
  }

  async promoteToAdmin(groupId, currentAdminId, memberId) {
    const group = await base44.entities.Conversation.get(groupId);
    if (!group) throw new Error('Grupo não encontrado');

    if (!group.admins?.includes(currentAdminId)) {
      throw new Error('Apenas admins podem promover membros');
    }

    if (group.admins.includes(memberId)) {
      throw new Error('Usuário já é admin');
    }

    const updatedAdmins = [...(group.admins || []), memberId];
    const updatedParticipants = group.participants.map(p => 
      p.id === memberId ? { ...p, role: 'admin' } : p
    );

    await base44.entities.Conversation.update(groupId, {
      admins: updatedAdmins,
      participants: updatedParticipants,
    });

    // Notificar
    await NotificationService.create(memberId, {
      type: 'message',
      title: '⭐ Promovido a Admin',
      message: `Você agora é admin do grupo "${group.name}"`,
      icon: 'Shield',
      priority: 'high',
    });

    return { success: true };
  }

  async leaveGroup(groupId, userId) {
    return this.removeMember(groupId, userId, userId);
  }

  // ============== GROUP SETTINGS ==============

  async updateGroupSettings(groupId, adminId, settings) {
    const group = await base44.entities.Conversation.get(groupId);
    if (!group) throw new Error('Grupo não encontrado');

    if (!group.admins?.includes(adminId)) {
      throw new Error('Apenas admins podem atualizar configurações');
    }

    const allowedSettings = {
      name: settings.name,
      description: settings.description,
      group_avatar: settings.groupAvatar,
      group_type: settings.groupType,
      max_members: settings.maxMembers,
      settings: {
        ...group.settings,
        only_admins_post: settings.onlyAdminsPost,
        approval_required: settings.approvalRequired,
        mute_notifications: settings.muteNotifications,
      },
    };

    await base44.entities.Conversation.update(groupId, allowedSettings);

    return { success: true };
  }

  // ============== QUERIES ==============

  async getUserGroups(userId) {
    const conversations = await base44.entities.Conversation.filter({
      participant_ids: userId,
      type: 'group',
    });

    return conversations.sort((a, b) => 
      new Date(b.last_message_at || b.created_date) - new Date(a.last_message_at || a.created_date)
    );
  }

  async getGroupDetails(groupId, userId) {
    const group = await base44.entities.Conversation.get(groupId);
    if (!group) throw new Error('Grupo não encontrado');

    // Verificar se é membro
    if (!group.participant_ids?.includes(userId)) {
      throw new Error('Você não é membro deste grupo');
    }

    // Buscar mensagens recentes
    const messages = await base44.entities.Message.filter(
      { conversation_id: groupId },
      '-created_date',
      50
    );

    return {
      ...group,
      messageCount: messages.length,
      isAdmin: group.admins?.includes(userId) || false,
      isCreator: group.created_by === userId,
    };
  }

  async searchGroups(query, limit = 20) {
    const groups = await base44.entities.Conversation.filter(
      { type: 'group', group_type: 'public' },
      '-created_date',
      100
    );

    if (!query) return groups.slice(0, limit);

    const filtered = groups.filter(g => 
      g.name?.toLowerCase().includes(query.toLowerCase()) ||
      g.description?.toLowerCase().includes(query.toLowerCase())
    );

    return filtered.slice(0, limit);
  }

  async getPopularGroups(limit = 10) {
    const groups = await base44.entities.Conversation.filter(
      { type: 'group', group_type: 'public' }
    );

    return groups
      .sort((a, b) => (b.participant_ids?.length || 0) - (a.participant_ids?.length || 0))
      .slice(0, limit);
  }

  // ============== STATS ==============

  async getGroupStats(groupId) {
    const group = await base44.entities.Conversation.get(groupId);
    if (!group) throw new Error('Grupo não encontrado');

    const messages = await base44.entities.Message.filter({
      conversation_id: groupId,
    });

    const uniqueSenders = new Set(messages.map(m => m.sender_id)).size;
    const avgMessagesPerDay = this.calculateAvgMessagesPerDay(messages, group.created_date);

    return {
      totalMembers: group.participant_ids?.length || 0,
      totalMessages: messages.length,
      uniqueSenders,
      avgMessagesPerDay,
      createdAt: group.created_date,
    };
  }

  calculateAvgMessagesPerDay(messages, createdDate) {
    if (messages.length === 0) return 0;

    const created = new Date(createdDate);
    const now = new Date();
    const daysElapsed = Math.max(1, (now - created) / (1000 * 60 * 60 * 24));

    return Math.round(messages.length / daysElapsed);
  }
}

export const groupChatService = new GroupChatServiceClass();
export default groupChatService;