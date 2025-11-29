/**
 * GroupChatService - Grupos de conversa
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from '@/components/notifications/NotificationService';

class GroupChatServiceClass {
  // Criar grupo
  async createGroup(creatorId, data) {
    const { name, description, avatar_url, member_ids } = data;

    // Get creator profile
    const creatorProfiles = await base44.entities.Profile.filter({ created_by: creatorId });
    const creatorProfile = creatorProfiles[0];

    // Build participants list
    const allMemberIds = [creatorId, ...(member_ids || [])];
    const uniqueMemberIds = [...new Set(allMemberIds)];

    // Get all member profiles
    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    const participants = uniqueMemberIds.map(id => ({
      id,
      name: profileMap[id]?.display_name || 'Usuário',
      avatar: profileMap[id]?.avatar_url,
    }));

    const group = await base44.entities.Conversation.create({
      type: 'group',
      name,
      avatar_url,
      participant_ids: uniqueMemberIds,
      participants,
      admin_ids: [creatorId],
      unread_count: {},
      last_message_at: new Date().toISOString(),
    });

    // Notify members
    for (const memberId of uniqueMemberIds) {
      if (memberId !== creatorId) {
        await NotificationService.create(memberId, {
          type: 'message',
          title: 'Novo Grupo',
          message: `${creatorProfile?.display_name || 'Alguém'} adicionou você ao grupo "${name}"`,
          icon: 'Users',
          color: 'blue',
        });
      }
    }

    return { success: true, group };
  }

  // Adicionar membro
  async addMember(groupId, adminId, newMemberId) {
    const groups = await base44.entities.Conversation.filter({ id: groupId });
    const group = groups[0];

    if (!group || group.type !== 'group') {
      return { success: false, error: 'Grupo não encontrado' };
    }

    if (!group.admin_ids?.includes(adminId)) {
      return { success: false, error: 'Sem permissão' };
    }

    if (group.participant_ids?.includes(newMemberId)) {
      return { success: false, error: 'Usuário já é membro' };
    }

    // Get new member profile
    const profiles = await base44.entities.Profile.filter({ created_by: newMemberId });
    const profile = profiles[0];

    const newParticipants = [
      ...(group.participants || []),
      {
        id: newMemberId,
        name: profile?.display_name || 'Usuário',
        avatar: profile?.avatar_url,
      },
    ];

    await base44.entities.Conversation.update(groupId, {
      participant_ids: [...(group.participant_ids || []), newMemberId],
      participants: newParticipants,
    });

    // Notify new member
    await NotificationService.create(newMemberId, {
      type: 'message',
      title: 'Adicionado ao Grupo',
      message: `Você foi adicionado ao grupo "${group.name}"`,
      icon: 'Users',
      color: 'blue',
    });

    return { success: true };
  }

  // Remover membro
  async removeMember(groupId, adminId, memberId) {
    const groups = await base44.entities.Conversation.filter({ id: groupId });
    const group = groups[0];

    if (!group || group.type !== 'group') {
      return { success: false, error: 'Grupo não encontrado' };
    }

    // Admin pode remover, ou membro pode sair
    const isAdmin = group.admin_ids?.includes(adminId);
    const isSelf = adminId === memberId;

    if (!isAdmin && !isSelf) {
      return { success: false, error: 'Sem permissão' };
    }

    const newParticipantIds = group.participant_ids?.filter(id => id !== memberId) || [];
    const newParticipants = group.participants?.filter(p => p.id !== memberId) || [];
    const newAdminIds = group.admin_ids?.filter(id => id !== memberId) || [];

    // Se não sobrar ninguém, deletar grupo
    if (newParticipantIds.length === 0) {
      await base44.entities.Conversation.delete(groupId);
      return { success: true, deleted: true };
    }

    // Se não sobrar admin, promover primeiro membro
    if (newAdminIds.length === 0 && newParticipantIds.length > 0) {
      newAdminIds.push(newParticipantIds[0]);
    }

    await base44.entities.Conversation.update(groupId, {
      participant_ids: newParticipantIds,
      participants: newParticipants,
      admin_ids: newAdminIds,
    });

    return { success: true };
  }

  // Promover a admin
  async promoteToAdmin(groupId, adminId, memberId) {
    const groups = await base44.entities.Conversation.filter({ id: groupId });
    const group = groups[0];

    if (!group || !group.admin_ids?.includes(adminId)) {
      return { success: false, error: 'Sem permissão' };
    }

    if (group.admin_ids?.includes(memberId)) {
      return { success: false, error: 'Já é admin' };
    }

    await base44.entities.Conversation.update(groupId, {
      admin_ids: [...(group.admin_ids || []), memberId],
    });

    return { success: true };
  }

  // Atualizar grupo
  async updateGroup(groupId, adminId, data) {
    const groups = await base44.entities.Conversation.filter({ id: groupId });
    const group = groups[0];

    if (!group || !group.admin_ids?.includes(adminId)) {
      return { success: false, error: 'Sem permissão' };
    }

    const updates = {};
    if (data.name) updates.name = data.name;
    if (data.avatar_url !== undefined) updates.avatar_url = data.avatar_url;

    await base44.entities.Conversation.update(groupId, updates);

    return { success: true };
  }

  // Listar grupos do usuário
  async getUserGroups(userId) {
    const conversations = await base44.entities.Conversation.filter({
      type: 'group',
    });

    return conversations.filter(c => c.participant_ids?.includes(userId));
  }

  // Sair do grupo
  async leaveGroup(groupId, userId) {
    return this.removeMember(groupId, userId, userId);
  }
}

export const groupChatService = new GroupChatServiceClass();
export default groupChatService;