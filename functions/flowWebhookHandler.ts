import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';

/**
 * flowWebhookHandler - Recebe webhooks externos e dispara flows
 * 
 * URL: /functions/flowWebhookHandler?webhook_id=xxx
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const url = new URL(req.url);
    const webhookId = url.searchParams.get('webhook_id');

    if (!webhookId) {
      return Response.json({ error: 'webhook_id required' }, { status: 400 });
    }

    // Buscar webhook config
    const webhooks = await base44.asServiceRole.entities.FlowWebhook.filter({
      webhook_id: webhookId,
      status: 'active',
    });

    if (webhooks.length === 0) {
      return Response.json({ error: 'Webhook not found or inactive' }, { status: 404 });
    }

    const webhook = webhooks[0];

    // Verificar método permitido
    if (!webhook.allowed_methods.includes(req.method)) {
      return Response.json({ 
        error: `Method ${req.method} not allowed. Allowed: ${webhook.allowed_methods.join(', ')}` 
      }, { status: 405 });
    }

    // Verificar autenticação
    if (webhook.auth_type === 'secret') {
      const authHeader = req.headers.get('X-Webhook-Secret') || url.searchParams.get('secret');
      if (authHeader !== webhook.auth_secret) {
        return Response.json({ error: 'Invalid webhook secret' }, { status: 401 });
      }
    } else if (webhook.auth_type === 'bearer') {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader || !authHeader.startsWith('Bearer ') || authHeader.slice(7) !== webhook.auth_secret) {
        return Response.json({ error: 'Invalid bearer token' }, { status: 401 });
      }
    }

    // Parse payload
    let payload = {};
    const contentType = req.headers.get('Content-Type') || '';

    if (contentType.includes('application/json')) {
      try {
        payload = await req.json();
      } catch (e) {
        payload = {};
      }
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      const text = await req.text();
      const params = new URLSearchParams(text);
      payload = Object.fromEntries(params);
    }

    // Buscar o flow
    const flow = await base44.asServiceRole.entities.PlannerFlow.get(webhook.flow_id);
    if (!flow || flow.status !== 'active') {
      return Response.json({ error: 'Associated flow not found or inactive' }, { status: 404 });
    }

    // Criar execução
    const execution = await base44.asServiceRole.entities.FlowExecution.create({
      flow_id: flow.id,
      flow_name: flow.name,
      triggered_by: 'webhook',
      webhook_id: webhook.id,
      status: 'running',
      started_at: new Date().toISOString(),
      input_data: payload,
      nodes_executed: 0,
      nodes_total: flow.nodes?.length || 0,
    });

    // Atualizar webhook stats
    await base44.asServiceRole.entities.FlowWebhook.update(webhook.id, {
      trigger_count: (webhook.trigger_count || 0) + 1,
      last_triggered_at: new Date().toISOString(),
      last_payload: payload,
    });

    // Executar flow (simplified - in production use FlowExecutionEngine)
    try {
      // Process nodes sequentially
      const outputs = [];
      
      for (const node of (flow.nodes || [])) {
        // Simple node processing - just log
        outputs.push({
          nodeId: node.id,
          type: node.type,
          status: 'completed',
        });
      }

      // Mark execution as completed
      await base44.asServiceRole.entities.FlowExecution.update(execution.id, {
        status: 'completed',
        completed_at: new Date().toISOString(),
        nodes_executed: flow.nodes?.length || 0,
        output_data: { outputs },
      });

      return Response.json({
        success: true,
        webhookId: webhook.webhook_id,
        flowId: flow.id,
        flowName: flow.name,
        executionId: execution.id,
        status: 'completed',
      });

    } catch (execError) {
      // Mark execution as failed
      await base44.asServiceRole.entities.FlowExecution.update(execution.id, {
        status: 'failed',
        completed_at: new Date().toISOString(),
        error_message: execError.message,
      });

      return Response.json({
        success: false,
        webhookId: webhook.webhook_id,
        executionId: execution.id,
        error: execError.message,
      }, { status: 500 });
    }

  } catch (error) {
    console.error('Webhook handler error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});