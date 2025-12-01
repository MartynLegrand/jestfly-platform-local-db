/**
 * GroupChatService - Gerenciamento de grupos de conversa
 * Integrado 100% ao DB
 */

import { base44 } from "@/api/base44Client";
import { NotificationService } from "@/components/notifications/NotificationService";

class GroupChatServiceClass {
  // Criar grupo
  async createGroup(creatorId, data) {
    const { name, description, members = [], avatarUrl } = data;

    // Buscar profile do criador
    const creatorProfiles = await base44.entities.Profile.filter({ created_by: creatorId });
    const creatorProfile = creatorProfiles[0];

    // Incluir criador nos participantes
    const allParticipantIds = [creatorId, ...members.filter(m => m !== creatorId)];

    // Buscar profiles de todos os membros
    const participantProfiles = await Promise.all(
      allParticipantIds.map(async (id) => {
        const profiles = await base44.entities.Profile.filter({ created_by: id });
        return {
          id,
          name: profiles[0]?.display_name || id.split('@')[0],
          avatar: profiles[0]?.avatar_url,
        };
      })
    );

    // Criar conversa do tipo grupo
    const conversation = await base44.entities.Conversation.create({
      participant_ids: allParticipantIds,
      participants: participantProfiles,
      type: 'group',
      name,
      description,
      avatar_url: avatarUrl,
      admin_ids: [creatorId],
      created_by: creatorId,
      last_message_at: new Date().toISOString(),
      unread_count: {},
      settings: {
        only_admins_can_edit: false,
        only_admins_can_add_members: false,
        allow_reactions: true,
        allow_replies: true,
      },
    });

    // Enviar mensagem de sistema
    await base44.entities.Message.create({
      conversation_id: conversation.id,
      sender_id: 'system',
      sender_name: 'Sistema',
      content: `${creatorProfile?.display_name || 'Alguém'} criou o grupo "${name}"`,
      message_type: 'system',
    });

    // Notificar membros
    for (const memberId of allParticipantIds) {
      if (memberId !== creatorId) {
        await NotificationService.create(memberId, {
          type: 'group_invite',
          title: 'Novo Grupo',
          message: `Você foi adicionado ao grupo "${name}"`,
          icon: 'Users',
          color: 'blue',
          entity_type: 'Conversation',
          entity_id: conversation.id,
          action_url: `/messages?conversation=${conversation.id}`,
        });
      }
    }

    return conversation;
  }

  // Adicionar membros ao grupo
  async addMembers(conversationId, adminId, memberIds) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation) throw new Error('Grupo não encontrado');
    if (conversation.type !== 'group') throw new Error('Não é um grupo');

    // Verificar permissão
    const isAdmin = conversation.admin_ids?.includes(adminId);
    const canAdd = isAdmin || !conversation.settings?.only_admins_can_add_members;
    
    if (!canAdd) throw new Error('Sem permissão para adicionar membros');

    // Buscar profiles dos novos membros
    const newMembers = [];
    for (const memberId of memberIds) {
      if (conversation.participant_ids.includes(memberId)) continue;

      const profiles = await base44.entities.Profile.filter({ created_by: memberId });
      newMembers.push({
        id: memberId,
        name: profiles[0]?.display_name || memberId.split('@')[0],
        avatar: profiles[0]?.avatar_url,
      });
    }

    if (newMembers.length === 0) {
      return { success: false, message: 'Todos já são membros' };
    }

    // Atualizar conversa
    await base44.entities.Conversation.update(conversationId, {
      participant_ids: [...conversation.participant_ids, ...newMembers.map(m => m.id)],
      participants: [...(conversation.participants || []), ...newMembers],
    });

    // Mensagem de sistema
    const adderProfiles = await base44.entities.Profile.filter({ created_by: adminId });
    const adderName = adderProfiles[0]?.display_name || adminId.split('@')[0];
    const addedNames = newMembers.map(m => m.name).join(', ');

    await base44.entities.Message.create({
      conversation_id: conversationId,
      sender_id: 'system',
      sender_name: 'Sistema',
      content: `${adderName} adicionou ${addedNames} ao grupo`,
      message_type: 'system',
    });

    // Notificar novos membros
    for (const member of newMembers) {
      await NotificationService.create(member.id, {
        type: 'group_added',
        title: 'Adicionado ao Grupo',
        message: `Você foi adicionado ao grupo "${conversation.name}"`,
        icon: 'Users',
        color: 'blue',
        entity_type: 'Conversation',
        entity_id: conversationId,
      });
    }

    return { success: true, addedCount: newMembers.length };
  }

  // Remover membro do grupo
  async removeMember(conversationId, adminId, memberId) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation) throw new Error('Grupo não encontrado');
    if (conversation.type !== 'group') throw new Error('Não é um grupo');

    // Verificar permissão (apenas admin ou próprio usuário saindo)
    const isAdmin = conversation.admin_ids?.includes(adminId);
    const isSelf = adminId === memberId;

    if (!isAdmin && !isSelf) throw new Error('Sem permissão');

    // Não pode remover se é o único admin
    if (conversation.admin_ids?.includes(memberId) && conversation.admin_ids.length === 1) {
      throw new Error('Promova outro admin antes de sair');
    }

    // Atualizar conversa
    const newParticipantIds = conversation.participant_ids.filter(id => id !== memberId);
    const newParticipants = (conversation.participants || []).filter(p => p.id !== memberId);
    const newAdminIds = (conversation.admin_ids || []).filter(id => id !== memberId);

    await base44.entities.Conversation.update(conversationId, {
      participant_ids: newParticipantIds,
      participants: newParticipants,
      admin_ids: newAdminIds,
    });

    // Mensagem de sistema
    const profiles = await base44.entities.Profile.filter({ created_by: memberId });
    const memberName = profiles[0]?.display_name || memberId.split('@')[0];

    await base44.entities.Message.create({
      conversation_id: conversationId,
      sender_id: 'system',
      sender_name: 'Sistema',
      content: isSelf 
        ? `${memberName} saiu do grupo`
        : `${memberName} foi removido do grupo`,
      message_type: 'system',
    });

    return { success: true };
  }

  // Promover a admin
  async promoteToAdmin(conversationId, adminId, memberId) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation) throw new Error('Grupo não encontrado');
    if (!conversation.admin_ids?.includes(adminId)) throw new Error('Apenas admins podem promover');

    if (conversation.admin_ids.includes(memberId)) {
      return { success: false, message: 'Já é admin' };
    }

    await base44.entities.Conversation.update(conversationId, {
      admin_ids: [...conversation.admin_ids, memberId],
    });

    // Mensagem de sistema
    const profiles = await base44.entities.Profile.filter({ created_by: memberId });
    await base44.entities.Message.create({
      conversation_id: conversationId,
      sender_id: 'system',
      sender_name: 'Sistema',
      content: `${profiles[0]?.display_name || memberId.split('@')[0]} agora é admin`,
      message_type: 'system',
    });

    return { success: true };
  }

  // Remover admin
  async demoteAdmin(conversationId, adminId, memberId) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation) throw new Error('Grupo não encontrado');
    if (!conversation.admin_ids?.includes(adminId)) throw new Error('Sem permissão');

    if (conversation.admin_ids.length <= 1) {
      throw new Error('O grupo precisa de pelo menos um admin');
    }

    await base44.entities.Conversation.update(conversationId, {
      admin_ids: conversation.admin_ids.filter(id => id !== memberId),
    });

    return { success: true };
  }

  // Atualizar informações do grupo
  async updateGroup(conversationId, adminId, data) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation) throw new Error('Grupo não encontrado');

    // Verificar permissão
    const isAdmin = conversation.admin_ids?.includes(adminId);
    const canEdit = isAdmin || !conversation.settings?.only_admins_can_edit;
    
    if (!canEdit) throw new Error('Sem permissão para editar');

    const updates = {};
    if (data.name) updates.name = data.name;
    if (data.description !== undefined) updates.description = data.description;
    if (data.avatar_url !== undefined) updates.avatar_url = data.avatar_url;

    await base44.entities.Conversation.update(conversationId, updates);

    // Mensagem de sistema se mudou o nome
    if (data.name && data.name !== conversation.name) {
      await base44.entities.Message.create({
        conversation_id: conversationId,
        sender_id: 'system',
        sender_name: 'Sistema',
        content: `Nome do grupo alterado para "${data.name}"`,
        message_type: 'system',
      });
    }

    return { success: true };
  }

  // Atualizar configurações do grupo
  async updateSettings(conversationId, adminId, settings) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation) throw new Error('Grupo não encontrado');
    if (!conversation.admin_ids?.includes(adminId)) throw new Error('Apenas admins');

    await base44.entities.Conversation.update(conversationId, {
      settings: {
        ...conversation.settings,
        ...settings,
      },
    });

    return { success: true };
  }

  // Listar grupos do usuário
  async getUserGroups(userId) {
    const conversations = await base44.entities.Conversation.filter({
      participant_ids: userId,
      type: 'group',
    });

    return conversations.sort((a, b) => 
      new Date(b.last_message_at || b.created_date) - new Date(a.last_message_at || a.created_date)
    );
  }

  // Buscar grupo por ID
  async getGroup(conversationId) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation || conversation.type !== 'group') {
      return null;
    }
    return conversation;
  }

  // Deletar grupo (apenas criador)
  async deleteGroup(conversationId, userId) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation) throw new Error('Grupo não encontrado');
    if (conversation.created_by !== userId) throw new Error('Apenas o criador pode deletar');

    // Deletar todas as mensagens
    const messages = await base44.entities.Message.filter({
      conversation_id: conversationId,
    });

    for (const msg of messages) {
      await base44.entities.Message.delete(msg.id);
    }

    // Deletar conversa
    await base44.entities.Conversation.delete(conversationId);

    return { success: true };
  }

  // Silenciar grupo
  async muteGroup(conversationId, userId, muted = true) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation) throw new Error('Grupo não encontrado');

    const isMuted = conversation.is_muted || {};
    isMuted[userId] = muted;

    await base44.entities.Conversation.update(conversationId, {
      is_muted: isMuted,
    });

    return { success: true };
  }

  // Fixar mensagem no grupo
  async pinMessage(conversationId, adminId, messageId) {
    const conversation = await base44.entities.Conversation.get(conversationId);
    if (!conversation) throw new Error('Grupo não encontrado');
    if (!conversation.admin_ids?.includes(adminId)) throw new Error('Apenas admins');

    await base44.entities.Conversation.update(conversationId, {
      pinned_message_id: messageId,
    });

    await base44.entities.Message.update(messageId, {
      is_pinned: true,
    });

    return { success: true };
  }
}

export const groupChatService = new GroupChatServiceClass();
export default groupChatService;