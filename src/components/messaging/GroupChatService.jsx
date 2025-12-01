/**
 * GroupChatService - Conversas em grupo
 * 100% integrado ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/services/NotificationService";

class GroupChatServiceClass {
  
  async createGroup(creatorId, data) {
    const { name, description, memberIds, avatarUrl } = data;

    if (!name || !memberIds || memberIds.length < 2) {
      throw new Error('Nome e pelo menos 2 membros são obrigatórios');
    }

    if (memberIds.length > 50) {
      throw new Error('Máximo de 50 membros por grupo');
    }

    const allMemberIds = [creatorId, ...memberIds.filter(id => id !== creatorId)];

    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    const participants = allMemberIds.map(id => ({
      id,
      name: profileMap[id]?.display_name || id.split('@')[0],
      avatar: profileMap[id]?.avatar_url,
      role: id === creatorId ? 'admin' : 'member',
    }));

    const conversation = await base44.entities.Conversation.create({
      participant_ids: allMemberIds,
      participants,
      type: 'group',
      group_name: name,
      group_description: description,
      group_avatar: avatarUrl,
      created_by: creatorId,
      admins: [creatorId],
      last_message_at: new Date().toISOString(),
      unread_count: {},
    });

    for (const memberId of allMemberIds) {
      if (memberId !== creatorId) {
        await NotificationService.create(memberId, {
          type: 'message',
          title: 'Adicionado a um Grupo',
          message: `${profileMap[creatorId]?.display_name || 'Alguém'} te adicionou ao grupo "${name}"`,
          icon: 'Users',
          priority: 'normal',
          action_url: `/messages?conversation=${conversation.id}`,
        });
      }
    }

    return conversation;
  }

  async addMembers(conversationId, adminId, newMemberIds) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    
    if (!conversation) throw new Error('Grupo não encontrado');
    if (conversation.type !== 'group') throw new Error('Não é um grupo');
    
    const admins = conversation.admins || [];
    if (!admins.includes(adminId)) {
      throw new Error('Apenas admins podem adicionar membros');
    }

    const currentIds = conversation.participant_ids || [];
    const toAdd = newMemberIds.filter(id => !currentIds.includes(id));

    if (toAdd.length === 0) {
      throw new Error('Todos já são membros');
    }

    if (currentIds.length + toAdd.length > 50) {
      throw new Error('Limite de 50 membros excedido');
    }

    const profiles = await base44.entities.Profile.list();
    const profileMap = {};
    profiles.forEach(p => { profileMap[p.created_by] = p; });

    const newParticipants = toAdd.map(id => ({
      id,
      name: profileMap[id]?.display_name || id.split('@')[0],
      avatar: profileMap[id]?.avatar_url,
      role: 'member',
    }));

    await base44.entities.Conversation.update(conversationId, {
      participant_ids: [...currentIds, ...toAdd],
      participants: [...conversation.participants, ...newParticipants],
    });

    for (const memberId of toAdd) {
      await NotificationService.create(memberId, {
        type: 'message',
        title: 'Adicionado ao Grupo',
        message: `Você foi adicionado ao grupo "${conversation.group_name}"`,
        icon: 'Users',
        priority: 'normal',
        action_url: `/messages?conversation=${conversationId}`,
      });
    }

    const systemMessage = await base44.entities.Message.create({
      conversation_id: conversationId,
      sender_id: 'system',
      sender_name: 'Sistema',
      content: `${profileMap[adminId]?.display_name || 'Admin'} adicionou ${toAdd.length} membro(s)`,
      message_type: 'system',
      is_read: true,
    });

    return { success: true, added: toAdd.length };
  }

  async removeMember(conversationId, adminId, memberId) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    
    if (!conversation) throw new Error('Grupo não encontrado');
    if (conversation.type !== 'group') throw new Error('Não é um grupo');
    
    const admins = conversation.admins || [];
    if (!admins.includes(adminId) && adminId !== memberId) {
      throw new Error('Apenas admins podem remover membros');
    }

    const currentIds = conversation.participant_ids || [];
    const newIds = currentIds.filter(id => id !== memberId);

    if (newIds.length < 2) {
      throw new Error('Grupo precisa ter pelo menos 2 membros');
    }

    const newParticipants = conversation.participants.filter(p => p.id !== memberId);

    await base44.entities.Conversation.update(conversationId, {
      participant_ids: newIds,
      participants: newParticipants,
    });

    const profiles = await base44.entities.Profile.filter({ created_by: adminId });
    
    await base44.entities.Message.create({
      conversation_id: conversationId,
      sender_id: 'system',
      sender_name: 'Sistema',
      content: adminId === memberId 
        ? `${profiles[0]?.display_name || 'Membro'} saiu do grupo`
        : `${profiles[0]?.display_name || 'Admin'} removeu um membro`,
      message_type: 'system',
      is_read: true,
    });

    return { success: true };
  }

  async leaveGroup(conversationId, userId) {
    return this.removeMember(conversationId, userId, userId);
  }

  async updateGroup(conversationId, adminId, updates) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    
    if (!conversation) throw new Error('Grupo não encontrado');
    if (conversation.type !== 'group') throw new Error('Não é um grupo');
    
    const admins = conversation.admins || [];
    if (!admins.includes(adminId)) {
      throw new Error('Apenas admins podem editar o grupo');
    }

    const allowedUpdates = {};
    if (updates.group_name) allowedUpdates.group_name = updates.group_name;
    if (updates.group_description !== undefined) allowedUpdates.group_description = updates.group_description;
    if (updates.group_avatar !== undefined) allowedUpdates.group_avatar = updates.group_avatar;

    await base44.entities.Conversation.update(conversationId, allowedUpdates);

    return { success: true };
  }

  async promoteToAdmin(conversationId, currentAdminId, memberId) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    
    if (!conversation) throw new Error('Grupo não encontrado');
    
    const admins = conversation.admins || [];
    if (!admins.includes(currentAdminId)) {
      throw new Error('Apenas admins podem promover membros');
    }

    if (admins.includes(memberId)) {
      throw new Error('Usuário já é admin');
    }

    admins.push(memberId);

    const participants = conversation.participants.map(p => 
      p.id === memberId ? { ...p, role: 'admin' } : p
    );

    await base44.entities.Conversation.update(conversationId, {
      admins,
      participants,
    });

    await base44.entities.Message.create({
      conversation_id: conversationId,
      sender_id: 'system',
      sender_name: 'Sistema',
      content: `${participants.find(p => p.id === memberId)?.name || 'Membro'} foi promovido a admin`,
      message_type: 'system',
      is_read: true,
    });

    return { success: true };
  }

  async getGroupMembers(conversationId) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation || conversation.type !== 'group') {
      return [];
    }

    return conversation.participants || [];
  }

  async muteGroup(conversationId, userId, muted = true) {
    // Salvar preferência de mute no perfil do usuário
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (profiles[0]) {
      const mutedGroups = profiles[0].muted_groups || [];
      
      if (muted && !mutedGroups.includes(conversationId)) {
        mutedGroups.push(conversationId);
      } else if (!muted) {
        const index = mutedGroups.indexOf(conversationId);
        if (index > -1) mutedGroups.splice(index, 1);
      }

      await base44.entities.Profile.update(profiles[0].id, {
        muted_groups: mutedGroups,
      });
    }

    return { success: true };
  }

  async isGroupMuted(conversationId, userId) {
    const profiles = await base44.entities.Profile.filter({ created_by: userId });
    if (!profiles[0]) return false;

    const mutedGroups = profiles[0].muted_groups || [];
    return mutedGroups.includes(conversationId);
  }
}

export const groupChatService = new GroupChatServiceClass();
export default groupChatService;