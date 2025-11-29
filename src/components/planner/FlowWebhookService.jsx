/**
 * FlowWebhookService - Gerencia webhooks para disparar flows
 * Permite flows serem acionados via HTTP requests
 */

import { base44 } from "@/api/base44Client";

class FlowWebhookServiceClass {
  // Gerar ID único para webhook
  generateWebhookId() {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let id = '';
    for (let i = 0; i < 24; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return id;
  }

  // Gerar secret
  generateSecret() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let secret = '';
    for (let i = 0; i < 32; i++) {
      secret += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return secret;
  }

  // Criar webhook para um flow
  async createWebhook(flowId, config = {}) {
    const flows = await base44.entities.PlannerFlow.filter({ id: flowId });
    const flow = flows[0];
    if (!flow) throw new Error('Flow não encontrado');

    const user = await base44.auth.me();
    const webhookId = this.generateWebhookId();
    const secret = config.auth_type === 'secret' ? this.generateSecret() : null;

    const webhook = await base44.entities.FlowWebhook.create({
      flow_id: flowId,
      flow_name: flow.title,
      webhook_id: webhookId,
      name: config.name || `Webhook para ${flow.title}`,
      description: config.description || '',
      status: 'active',
      auth_type: config.auth_type || 'secret',
      auth_secret: secret,
      allowed_methods: config.allowed_methods || ['POST'],
      trigger_count: 0,
      created_by: user?.email,
    });

    return {
      ...webhook,
      webhook_url: this.getWebhookUrl(webhookId),
    };
  }

  // Obter URL do webhook
  getWebhookUrl(webhookId) {
    // This would be the actual function endpoint in production
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    return `${baseUrl}/api/webhooks/${webhookId}`;
  }

  // Atualizar webhook
  async updateWebhook(webhookId, updates) {
    const webhooks = await base44.entities.FlowWebhook.filter({ webhook_id: webhookId });
    const webhook = webhooks[0];
    if (!webhook) throw new Error('Webhook não encontrado');

    await base44.entities.FlowWebhook.update(webhook.id, updates);
    return { success: true };
  }

  // Regenerar secret
  async regenerateSecret(webhookId) {
    const webhooks = await base44.entities.FlowWebhook.filter({ webhook_id: webhookId });
    const webhook = webhooks[0];
    if (!webhook) throw new Error('Webhook não encontrado');

    const newSecret = this.generateSecret();
    await base44.entities.FlowWebhook.update(webhook.id, {
      auth_secret: newSecret,
    });

    return { secret: newSecret };
  }

  // Deletar webhook
  async deleteWebhook(webhookId) {
    const webhooks = await base44.entities.FlowWebhook.filter({ webhook_id: webhookId });
    if (webhooks[0]) {
      await base44.entities.FlowWebhook.delete(webhooks[0].id);
    }
    return { success: true };
  }

  // Validar requisição de webhook
  async validateWebhookRequest(webhookId, method, providedSecret = null) {
    const webhooks = await base44.entities.FlowWebhook.filter({ webhook_id: webhookId });
    const webhook = webhooks[0];

    if (!webhook) {
      return { valid: false, error: 'Webhook not found' };
    }

    if (webhook.status !== 'active') {
      return { valid: false, error: 'Webhook is not active' };
    }

    if (!webhook.allowed_methods.includes(method)) {
      return { valid: false, error: `Method ${method} not allowed` };
    }

    if (webhook.auth_type === 'secret' && webhook.auth_secret) {
      if (providedSecret !== webhook.auth_secret) {
        return { valid: false, error: 'Invalid secret' };
      }
    }

    return { valid: true, webhook };
  }

  // Registrar trigger
  async recordTrigger(webhookId, payload) {
    const webhooks = await base44.entities.FlowWebhook.filter({ webhook_id: webhookId });
    const webhook = webhooks[0];
    if (!webhook) return;

    await base44.entities.FlowWebhook.update(webhook.id, {
      trigger_count: (webhook.trigger_count || 0) + 1,
      last_triggered_at: new Date().toISOString(),
      last_payload: payload,
    });
  }

  // Obter webhooks de um flow
  async getFlowWebhooks(flowId) {
    const webhooks = await base44.entities.FlowWebhook.filter({ flow_id: flowId });
    return webhooks.map(w => ({
      ...w,
      webhook_url: this.getWebhookUrl(w.webhook_id),
      // Hide secret in response
      auth_secret: w.auth_secret ? '••••••••' : null,
    }));
  }

  // Obter webhooks do usuário
  async getUserWebhooks(userId) {
    const webhooks = await base44.entities.FlowWebhook.filter({ created_by: userId });
    return webhooks.map(w => ({
      ...w,
      webhook_url: this.getWebhookUrl(w.webhook_id),
      auth_secret: w.auth_secret ? '••••••••' : null,
    }));
  }
}

export const flowWebhookService = new FlowWebhookServiceClass();
export default flowWebhookService;