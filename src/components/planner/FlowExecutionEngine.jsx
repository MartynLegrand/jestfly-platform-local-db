/**
 * FlowExecutionEngine - Executa flows do Planner como um workflow engine
 * Inspirado no n8n, processa nodes sequencialmente com suporte a:
 * - Condicionais
 * - Loops
 * - Chamadas LLM
 * - Integrações externas
 * - Paralelismo
 */

import { base44 } from "@/api/base44Client";

class FlowExecutionEngineClass {
  constructor() {
    this.executionContext = {};
    this.nodeResults = {};
    this.abortController = null;
  }

  // ============== EXECUTION ==============

  async executeFlow(flowId, inputData = {}, options = {}) {
    const { onProgress, onNodeComplete, dryRun = false } = options;

    // Fetch flow
    const flows = await base44.entities.PlannerFlow.filter({ id: flowId });
    const flow = flows[0];

    if (!flow) throw new Error('Flow não encontrado');
    if (!flow.nodes || flow.nodes.length === 0) {
      return { success: true, results: {}, message: 'Flow vazio' };
    }

    // Initialize context
    this.executionContext = {
      flowId,
      flowTitle: flow.title,
      startedAt: new Date().toISOString(),
      inputData,
      variables: { ...inputData },
      nodeResults: {},
    };
    this.nodeResults = {};
    this.abortController = new AbortController();

    // Create execution record
    let execution = null;
    if (!dryRun) {
      execution = await base44.entities.FlowExecution.create({
        flow_id: flowId,
        flow_title: flow.title,
        status: 'running',
        started_at: new Date().toISOString(),
        input_data: inputData,
        node_results: {},
      });
    }

    try {
      // Build execution order (topological sort based on edges)
      const executionOrder = this._getExecutionOrder(flow.nodes, flow.edges || []);

      // Execute each node
      for (let i = 0; i < executionOrder.length; i++) {
        const node = executionOrder[i];

        // Check for abort
        if (this.abortController.signal.aborted) {
          throw new Error('Execução cancelada');
        }

        // Report progress
        if (onProgress) {
          onProgress({
            currentNode: node.id,
            currentIndex: i,
            totalNodes: executionOrder.length,
            percentage: Math.round((i / executionOrder.length) * 100),
          });
        }

        // Execute node
        const result = await this._executeNode(node, flow.edges || []);
        this.nodeResults[node.id] = result;
        this.executionContext.nodeResults[node.id] = result;

        // Callback
        if (onNodeComplete) {
          onNodeComplete(node.id, result);
        }

        // Check for conditional break
        if (result.status === 'skip_rest') {
          break;
        }
      }

      // Update execution record
      if (execution) {
        await base44.entities.FlowExecution.update(execution.id, {
          status: 'completed',
          completed_at: new Date().toISOString(),
          node_results: this.nodeResults,
          output_data: this.executionContext.variables,
        });
      }

      return {
        success: true,
        executionId: execution?.id,
        results: this.nodeResults,
        output: this.executionContext.variables,
      };

    } catch (error) {
      // Update execution record with error
      if (execution) {
        await base44.entities.FlowExecution.update(execution.id, {
          status: 'failed',
          completed_at: new Date().toISOString(),
          error_message: error.message,
          node_results: this.nodeResults,
        });
      }

      return {
        success: false,
        executionId: execution?.id,
        error: error.message,
        results: this.nodeResults,
      };
    }
  }

  // Abort current execution
  abort() {
    if (this.abortController) {
      this.abortController.abort();
    }
  }

  // ============== NODE EXECUTION ==============

  async _executeNode(node, edges) {
    const startTime = Date.now();
    const nodeType = node.type;
    const nodeData = node.data || {};

    try {
      let output = null;

      switch (nodeType) {
        case 'trigger':
          output = await this._executeTrigger(node);
          break;

        case 'llm':
          output = await this._executeLLM(node);
          break;

        case 'action':
          output = await this._executeAction(node);
          break;

        case 'condition':
          output = await this._executeCondition(node, edges);
          break;

        case 'loop':
          output = await this._executeLoop(node, edges);
          break;

        case 'http':
          output = await this._executeHTTP(node);
          break;

        case 'entity':
          output = await this._executeEntity(node);
          break;

        case 'transform':
          output = await this._executeTransform(node);
          break;

        case 'delay':
          output = await this._executeDelay(node);
          break;

        case 'notification':
          output = await this._executeNotification(node);
          break;

        default:
          output = { message: `Node type ${nodeType} executed (no-op)` };
      }

      return {
        status: 'success',
        output,
        duration: Date.now() - startTime,
        executedAt: new Date().toISOString(),
      };

    } catch (error) {
      return {
        status: 'error',
        error: error.message,
        duration: Date.now() - startTime,
        executedAt: new Date().toISOString(),
      };
    }
  }

  // ============== NODE TYPE HANDLERS ==============

  async _executeTrigger(node) {
    // Trigger nodes just pass through input data
    return {
      triggered: true,
      data: this.executionContext.inputData,
    };
  }

  async _executeLLM(node) {
    const { prompt, jsonSchema, addContext } = node.data || {};

    if (!prompt) {
      return { error: 'Prompt não definido' };
    }

    // Replace variables in prompt
    const processedPrompt = this._replaceVariables(prompt);

    const response = await base44.integrations.Core.InvokeLLM({
      prompt: processedPrompt,
      response_json_schema: jsonSchema,
      add_context_from_internet: addContext || false,
    });

    // Store in variables
    if (node.data?.outputVariable) {
      this.executionContext.variables[node.data.outputVariable] = response;
    }

    return { response };
  }

  async _executeAction(node) {
    const { actionType, actionConfig } = node.data || {};

    switch (actionType) {
      case 'create_entity':
        const created = await base44.entities[actionConfig.entity].create(actionConfig.data);
        return { created };

      case 'update_entity':
        await base44.entities[actionConfig.entity].update(actionConfig.id, actionConfig.data);
        return { updated: true };

      case 'send_email':
        await base44.integrations.Core.SendEmail({
          to: this._replaceVariables(actionConfig.to),
          subject: this._replaceVariables(actionConfig.subject),
          body: this._replaceVariables(actionConfig.body),
        });
        return { sent: true };

      case 'generate_image':
        const image = await base44.integrations.Core.GenerateImage({
          prompt: this._replaceVariables(actionConfig.prompt),
        });
        return { imageUrl: image.url };

      default:
        return { message: `Action ${actionType} executed` };
    }
  }

  async _executeCondition(node, edges) {
    const { condition, operator, value } = node.data || {};

    // Get the value to check from variables
    const actualValue = this._getVariable(condition);

    let result = false;

    switch (operator) {
      case 'equals':
        result = actualValue === value;
        break;
      case 'not_equals':
        result = actualValue !== value;
        break;
      case 'contains':
        result = String(actualValue).includes(value);
        break;
      case 'greater_than':
        result = Number(actualValue) > Number(value);
        break;
      case 'less_than':
        result = Number(actualValue) < Number(value);
        break;
      case 'exists':
        result = actualValue !== undefined && actualValue !== null;
        break;
      case 'is_empty':
        result = !actualValue || (Array.isArray(actualValue) && actualValue.length === 0);
        break;
      default:
        result = Boolean(actualValue);
    }

    return { 
      condition: result,
      branch: result ? 'true' : 'false',
    };
  }

  async _executeLoop(node, edges) {
    const { loopType, items, maxIterations = 10 } = node.data || {};
    const results = [];

    let itemsToLoop = [];

    if (loopType === 'forEach') {
      itemsToLoop = this._getVariable(items) || [];
    } else if (loopType === 'count') {
      itemsToLoop = Array.from({ length: Math.min(items, maxIterations) }, (_, i) => i);
    }

    for (let i = 0; i < Math.min(itemsToLoop.length, maxIterations); i++) {
      this.executionContext.variables.$index = i;
      this.executionContext.variables.$item = itemsToLoop[i];
      results.push({ index: i, item: itemsToLoop[i] });
    }

    return { iterations: results.length, results };
  }

  async _executeHTTP(node) {
    const { url, method = 'GET', headers = {}, body } = node.data || {};

    const response = await fetch(this._replaceVariables(url), {
      method,
      headers: JSON.parse(this._replaceVariables(JSON.stringify(headers))),
      body: body ? this._replaceVariables(JSON.stringify(body)) : undefined,
    });

    const data = await response.json().catch(() => response.text());

    return { 
      status: response.status,
      data,
    };
  }

  async _executeEntity(node) {
    const { operation, entityName, filter, data, id } = node.data || {};

    switch (operation) {
      case 'list':
        const items = await base44.entities[entityName].filter(filter || {});
        this.executionContext.variables[`${entityName}_list`] = items;
        return { items, count: items.length };

      case 'create':
        const created = await base44.entities[entityName].create(
          JSON.parse(this._replaceVariables(JSON.stringify(data)))
        );
        return { created };

      case 'update':
        await base44.entities[entityName].update(id, 
          JSON.parse(this._replaceVariables(JSON.stringify(data)))
        );
        return { updated: true };

      case 'delete':
        await base44.entities[entityName].delete(id);
        return { deleted: true };

      default:
        return { error: 'Unknown operation' };
    }
  }

  async _executeTransform(node) {
    const { transformType, input, expression } = node.data || {};
    const inputValue = this._getVariable(input);

    let result;

    switch (transformType) {
      case 'map':
        result = Array.isArray(inputValue) 
          ? inputValue.map(item => eval(`(${expression})`)(item))
          : inputValue;
        break;

      case 'filter':
        result = Array.isArray(inputValue)
          ? inputValue.filter(item => eval(`(${expression})`)(item))
          : inputValue;
        break;

      case 'join':
        result = Array.isArray(inputValue) ? inputValue.join(expression || ', ') : inputValue;
        break;

      case 'split':
        result = typeof inputValue === 'string' ? inputValue.split(expression || ',') : inputValue;
        break;

      case 'json_parse':
        result = typeof inputValue === 'string' ? JSON.parse(inputValue) : inputValue;
        break;

      case 'json_stringify':
        result = JSON.stringify(inputValue);
        break;

      default:
        result = inputValue;
    }

    if (node.data?.outputVariable) {
      this.executionContext.variables[node.data.outputVariable] = result;
    }

    return { result };
  }

  async _executeDelay(node) {
    const { delayMs = 1000 } = node.data || {};
    await new Promise(resolve => setTimeout(resolve, delayMs));
    return { delayed: delayMs };
  }

  async _executeNotification(node) {
    const { userId, title, message, type = 'system' } = node.data || {};

    await base44.entities.Notification.create({
      user_id: this._replaceVariables(userId),
      type,
      title: this._replaceVariables(title),
      message: this._replaceVariables(message),
      icon: 'Zap',
      color: 'purple',
    });

    return { sent: true };
  }

  // ============== HELPERS ==============

  _getExecutionOrder(nodes, edges) {
    // Simple topological sort - nodes without incoming edges first
    const inDegree = {};
    const adjacency = {};

    nodes.forEach(n => {
      inDegree[n.id] = 0;
      adjacency[n.id] = [];
    });

    edges.forEach(e => {
      if (inDegree[e.target] !== undefined) {
        inDegree[e.target]++;
      }
      if (adjacency[e.source]) {
        adjacency[e.source].push(e.target);
      }
    });

    const queue = nodes.filter(n => inDegree[n.id] === 0);
    const result = [];

    while (queue.length > 0) {
      const node = queue.shift();
      result.push(node);

      for (const neighbor of adjacency[node.id] || []) {
        inDegree[neighbor]--;
        if (inDegree[neighbor] === 0) {
          const neighborNode = nodes.find(n => n.id === neighbor);
          if (neighborNode) queue.push(neighborNode);
        }
      }
    }

    // Add any remaining nodes not in graph
    const resultIds = new Set(result.map(n => n.id));
    nodes.forEach(n => {
      if (!resultIds.has(n.id)) result.push(n);
    });

    return result;
  }

  _replaceVariables(text) {
    if (typeof text !== 'string') return text;

    return text.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (match, path) => {
      const value = this._getVariable(path);
      return value !== undefined ? String(value) : match;
    });
  }

  _getVariable(path) {
    if (!path) return undefined;

    const parts = path.split('.');
    let value = this.executionContext.variables;

    for (const part of parts) {
      if (value === undefined || value === null) return undefined;
      value = value[part];
    }

    return value;
  }

  // ============== EXECUTION HISTORY ==============

  async getExecutionHistory(flowId, limit = 20) {
    return base44.entities.FlowExecution.filter(
      { flow_id: flowId },
      '-started_at',
      limit
    );
  }

  async getExecution(executionId) {
    const executions = await base44.entities.FlowExecution.filter({ id: executionId });
    return executions[0] || null;
  }

  async retryExecution(executionId) {
    const execution = await this.getExecution(executionId);
    if (!execution) throw new Error('Execução não encontrada');

    return this.executeFlow(execution.flow_id, execution.input_data);
  }
}

export const FlowExecutionEngine = new FlowExecutionEngineClass();
export default FlowExecutionEngine;