import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { FlowExecutionEngine } from '../components/planner/FlowExecutionEngine.js';

/**
 * flowWebhookHandler - Endpoint para receber webhooks e disparar flows
 * 
 * URL format: /api/flowWebhookHandler?webhook_id=xxx&secret=yyy
 * Method: POST, GET, PUT (depende da config do webhook)
 */

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const url = new URL(req.url);
    const webhookId = url.searchParams.get('webhook_id');
    const secret = url.searchParams.get('secret');
    const method = req.method;

    if (!webhookId) {
      return Response.json({ 
        error: 'Missing webhook_id parameter' 
      }, { status: 400 });
    }

    // Validate webhook
    const webhooks = await base44.asServiceRole.entities.FlowWebhook.filter({ 
      webhook_id: webhookId 
    });
    
    const webhook = webhooks[0];

    if (!webhook) {
      return Response.json({ 
        error: 'Webhook not found' 
      }, { status: 404 });
    }

    if (webhook.status !== 'active') {
      return Response.json({ 
        error: 'Webhook is not active' 
      }, { status: 403 });
    }

    if (!webhook.allowed_methods.includes(method)) {
      return Response.json({ 
        error: `Method ${method} not allowed for this webhook` 
      }, { status: 405 });
    }

    // Validate auth
    if (webhook.auth_type === 'secret' && webhook.auth_secret) {
      if (secret !== webhook.auth_secret) {
        return Response.json({ 
          error: 'Invalid secret' 
        }, { status: 401 });
      }
    }

    // Get payload
    let payload = {};
    if (method === 'POST' || method === 'PUT') {
      try {
        payload = await req.json();
      } catch (e) {
        payload = {};
      }
    } else {
      // GET - payload from query params
      url.searchParams.forEach((value, key) => {
        if (key !== 'webhook_id' && key !== 'secret') {
          payload[key] = value;
        }
      });
    }

    // Record trigger
    await base44.asServiceRole.entities.FlowWebhook.update(webhook.id, {
      trigger_count: (webhook.trigger_count || 0) + 1,
      last_triggered_at: new Date().toISOString(),
      last_payload: payload,
    });

    // Get flow
    const flows = await base44.asServiceRole.entities.PlannerFlow.filter({ 
      id: webhook.flow_id 
    });
    const flow = flows[0];

    if (!flow) {
      return Response.json({ 
        error: 'Flow not found' 
      }, { status: 404 });
    }

    // Execute flow with payload as context
    const executionEngine = new FlowExecutionEngine(flow, { 
      webhookPayload: payload,
      trigger: 'webhook',
      webhookId,
    });

    const result = await executionEngine.execute();

    // Log execution
    await base44.asServiceRole.entities.FlowExecution.create({
      flow_id: webhook.flow_id,
      flow_name: flow.title,
      trigger_type: 'webhook',
      trigger_id: webhookId,
      status: result.success ? 'success' : 'error',
      input_data: payload,
      output_data: result.output || {},
      nodes_executed: result.nodesExecuted || 0,
      execution_time_ms: result.executionTime || 0,
      error_message: result.error || null,
    });

    return Response.json({
      success: true,
      webhook_id: webhookId,
      flow_id: webhook.flow_id,
      flow_name: flow.title,
      execution: {
        nodesExecuted: result.nodesExecuted,
        success: result.success,
        output: result.output,
      },
    });

  } catch (error) {
    console.error('Webhook handler error:', error);
    return Response.json({ 
      error: error.message 
    }, { status: 500 });
  }
});