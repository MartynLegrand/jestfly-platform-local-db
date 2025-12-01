import React from 'react';
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

// Flow Execution Engine - Executes nodes in real-time and persists results
export class FlowExecutionEngine {
  constructor(flow, options = {}) {
    this.flow = flow;
    this.nodes = flow.nodes || [];
    this.edges = flow.edges || [];
    this.onNodeStart = options.onNodeStart || (() => {});
    this.onNodeComplete = options.onNodeComplete || (() => {});
    this.onNodeError = options.onNodeError || (() => {});
    this.onComplete = options.onComplete || (() => {});
    this.onProgress = options.onProgress || (() => {});
    this.onPause = options.onPause || (() => {});
    this.onResume = options.onResume || (() => {});
    
    this.context = {};
    this.executionLog = [];
    this.notesCreated = [];
    this.isRunning = false;
    this.isPaused = false;
    this.isCancelled = false;
    this.isDryRun = options.dryRun || false; // Simulation mode
    this.executionId = null;
    this.pausePromise = null;
    this.pauseResolve = null;
  }
  
  // Pause execution
  pause() {
    if (this.isRunning && !this.isPaused) {
      this.isPaused = true;
      this.pausePromise = new Promise(resolve => {
        this.pauseResolve = resolve;
      });
      this.onPause();
    }
  }
  
  // Resume execution
  resume() {
    if (this.isPaused && this.pauseResolve) {
      this.isPaused = false;
      this.pauseResolve();
      this.pausePromise = null;
      this.pauseResolve = null;
      this.onResume();
    }
  }
  
  // Check if should wait for resume
  async checkPause() {
    if (this.isPaused && this.pausePromise) {
      await this.pausePromise;
    }
    return !this.isCancelled;
  }

  // Find nodes with no incoming edges (start nodes)
  getStartNodes() {
    const targetNodes = new Set(this.edges.map(e => e.target));
    return this.nodes.filter(n => !targetNodes.has(n.id));
  }

  // Get outgoing edges from a node
  getOutgoingEdges(nodeId) {
    return this.edges.filter(e => e.source === nodeId);
  }

  // Get next nodes to execute
  getNextNodes(nodeId, conditionResult = true) {
    const outgoingEdges = this.getOutgoingEdges(nodeId);
    return outgoingEdges
      .filter(edge => {
        // For condition nodes, filter by branch
        if (edge.handleType === 'true' && !conditionResult) return false;
        if (edge.handleType === 'false' && conditionResult) return false;
        return true;
      })
      .map(edge => this.nodes.find(n => n.id === edge.target))
      .filter(Boolean);
  }

  // Execute a single node
  async executeNode(node, input = null) {
    const startTime = Date.now();
    this.onNodeStart(node.id);
    
    try {
      let output = null;
      const data = node.data || {};

      switch (node.type) {
        // AI/LLM Nodes
        case 'llm':
        case 'analyzer':
        case 'summarizer':
          if (data.prompt) {
            const prompt = this.interpolate(data.prompt, input);
            if (this.isDryRun) {
              // Simulation mode - return mock data
              output = { text: `[SIMULAÇÃO] Resposta da IA para: "${prompt.substring(0, 50)}..."`, simulated: true };
            } else {
              const response = await base44.integrations.Core.InvokeLLM({ 
                prompt,
                response_json_schema: data.response_schema
              });
              output = typeof response === 'string' ? { text: response } : response;
            }
          }
          break;

        case 'translator':
          if (data.prompt) {
            const text = this.interpolate(data.prompt, input);
            const response = await base44.integrations.Core.InvokeLLM({
              prompt: `Translate the following to ${data.target_language || 'English'}: ${text}`
            });
            output = { translated: response };
          }
          break;

        case 'image_gen':
          if (data.prompt) {
            const prompt = this.interpolate(data.prompt, input);
            if (this.isDryRun) {
              output = { url: 'https://via.placeholder.com/512x512?text=Simulated+Image', simulated: true };
            } else {
              const response = await base44.integrations.Core.GenerateImage({ prompt });
              output = response;
            }
          }
          break;

        // Entity Nodes - Create real records
        case 'note':
          const noteTitle = data.title || 'Flow Generated Note';
          const noteContent = this.interpolate(data.content || '', input);
          if (this.isDryRun) {
            output = { note_id: 'simulated-note-id', title: noteTitle, simulated: true };
          } else {
            const note = await base44.entities.PlannerNote.create({
              title: noteTitle,
              content: noteContent,
              flow_id: this.flow.id,
              tags: ['auto-generated', 'flow-output']
            });
            this.notesCreated.push(note.id);
            output = { note_id: note.id, title: noteTitle };
          }
          break;

        case 'store_item':
          if (this.isDryRun) {
            output = { item_id: 'simulated-item-id', title: data.title, simulated: true };
          } else {
            const item = await base44.entities.StoreItem.create({
              name: data.title || 'New Item',
              description: data.description,
              price: data.price || 0,
              category: data.item_type || 'digital',
              image_url: data.image_url || input?.url,
              stock: data.stock ?? -1,
              is_available: false
            });
            output = { item_id: item.id };
          }
          break;

        case 'nft':
          if (this.isDryRun) {
            output = { nft_id: 'simulated-nft-id', name: data.title, simulated: true };
          } else {
            const nft = await base44.entities.JestToken.create({
              name: data.title || 'New NFT',
              description: data.description,
              image_url: data.image_url || input?.url,
              token_type: data.token_type || 'collectible',
              rarity: data.rarity || 'common',
              price: data.price,
              total_editions: data.total_editions || 1,
              is_listed: false
            });
            output = { nft_id: nft.id };
          }
          break;

        case 'airdrop':
          if (this.isDryRun) {
            output = { campaign_id: 'simulated-campaign-id', title: data.title, simulated: true };
          } else {
            const campaign = await base44.entities.AirdropCampaign.create({
              title: data.title || 'New Airdrop',
              description: data.description,
              reward_type: data.reward_type || 'jestcoin',
              reward_amount: data.reward_amount || 10,
              max_claims: data.max_claims || 100,
              claimed_count: 0,
              status: 'draft'
            });
            output = { campaign_id: campaign.id };
          }
          break;

        case 'community_post':
          if (this.isDryRun) {
            output = { post_id: 'simulated-post-id', content: data.content?.substring(0, 50), simulated: true };
          } else {
            const post = await base44.entities.CommunityPost.create({
              content: this.interpolate(data.content || '', input),
              post_type: data.post_type || 'general'
            });
            output = { post_id: post.id };
          }
          break;

        case 'booking':
          if (this.isDryRun) {
            output = { booking_id: 'simulated-booking-id', title: data.title, simulated: true };
          } else {
            const booking = await base44.entities.Booking.create({
              title: data.title || 'New Booking',
              description: data.description,
              booking_type: data.booking_type || 'consultation',
              date: data.date,
              start_time: data.time_slot,
              duration_minutes: data.duration_minutes || 60,
              status: 'pending'
            });
            output = { booking_id: booking.id };
          }
          break;

        // Communication Nodes
        case 'email':
          if (data.to) {
            if (this.isDryRun) {
              output = { sent: false, to: data.to, simulated: true };
            } else {
              await base44.integrations.Core.SendEmail({
                to: this.interpolate(data.to, input),
                subject: this.interpolate(data.subject || 'Notification', input),
                body: this.interpolate(data.body || '', input)
              });
              output = { sent: true, to: data.to };
            }
          }
          break;

        case 'user_notify':
          if (this.isDryRun) {
            output = { notified: false, target: data.user_target, simulated: true };
          } else {
            await base44.entities.Notification.create({
              user_id: this.interpolate(data.user_target, input),
              title: 'Flow Notification',
              message: this.interpolate(data.message || '', input),
              type: 'system'
            });
            output = { notified: true };
          }
          break;

        case 'user_reward':
          if (this.isDryRun) {
            output = { rewarded: false, amount: data.reward_amount, simulated: true };
          } else {
            const targetUser = this.interpolate(data.user_target, input);
            const profiles = await base44.entities.Profile.filter({ created_by: targetUser });
            if (profiles[0]) {
              await base44.entities.Profile.update(profiles[0].id, {
                jestcoin_balance: (profiles[0].jestcoin_balance || 0) + (data.reward_amount || 0)
              });
              await base44.entities.Transaction.create({
                user_id: targetUser,
                amount: data.reward_amount || 0,
                type: 'earn',
                source: 'admin_grant',
                description: 'Flow reward'
              });
            }
            output = { rewarded: true, amount: data.reward_amount };
          }
          break;

        // Logic Nodes
        case 'condition':
          const condition = this.interpolate(data.condition || 'true', input);
          try {
            output = { result: eval(condition), condition };
          } catch {
            output = { result: false, condition };
          }
          break;

        case 'delay':
          const seconds = data.delay_seconds || 5;
          const unit = data.delay_unit || 'seconds';
          let ms = seconds * 1000;
          if (unit === 'minutes') ms = seconds * 60 * 1000;
          if (unit === 'hours') ms = seconds * 60 * 60 * 1000;
          await new Promise(r => setTimeout(r, Math.min(ms, 30000))); // Max 30s delay
          output = { delayed: seconds, unit };
          break;

        case 'transform':
          try {
            const transformFn = new Function('input', `return ${data.transform || 'input'}`);
            output = transformFn(input);
          } catch (e) {
            output = input;
          }
          break;

        case 'code':
          try {
            const codeFn = new Function('input', 'context', data.code || 'return input');
            output = codeFn(input, this.context);
          } catch (e) {
            output = { error: e.message };
          }
          break;

        case 'log':
          const logMessage = this.interpolate(data.message || '{{input}}', input);
          console.log('[Flow Log]', logMessage);
          output = { logged: logMessage };
          break;

        // Pass-through nodes
        case 'text_input':
        case 'file_input':
          const passValue = input || data.default_value;
          output = passValue && typeof passValue === 'object' ? passValue : { value: passValue };
          break;

        default:
          output = input && typeof input === 'object' ? input : { value: input };
      }

      // Store in context
      this.context[node.id] = output;

      // Ensure output is always an object for the log
      const safeOutput = output === null || output === undefined 
        ? {} 
        : (typeof output === 'object' ? output : { value: output });

      const logEntry = {
        node_id: node.id,
        node_type: node.type,
        status: 'success',
        output: safeOutput,
        timestamp: new Date().toISOString(),
        duration_ms: Date.now() - startTime
      };
      this.executionLog.push(logEntry);
      this.onNodeComplete(node.id, output);

      return { success: true, output };
    } catch (error) {
      const logEntry = {
        node_id: node.id,
        node_type: node.type,
        status: 'error',
        error: error.message,
        timestamp: new Date().toISOString(),
        duration_ms: Date.now() - startTime
      };
      this.executionLog.push(logEntry);
      this.onNodeError(node.id, error);
      
      return { success: false, error: error.message };
    }
  }

  // Interpolate variables in strings
  interpolate(template, input) {
    if (!template) return template;
    let result = template;
    
    // Replace {{input}} with input value
    result = result.replace(/\{\{input\}\}/g, 
      typeof input === 'object' ? JSON.stringify(input) : String(input || '')
    );
    
    // Replace {{context.nodeId}} with node outputs
    result = result.replace(/\{\{context\.([^}]+)\}\}/g, (_, key) => {
      const value = this.context[key];
      return typeof value === 'object' ? JSON.stringify(value) : String(value || '');
    });
    
    // Replace {{input.field}} with input fields
    result = result.replace(/\{\{input\.([^}]+)\}\}/g, (_, key) => {
      if (input && typeof input === 'object') {
        return String(input[key] || '');
      }
      return '';
    });
    
    return result;
  }

  // Main execution method
  async execute(initialInput = null) {
    if (this.isRunning) {
      throw new Error('Execution already in progress');
    }
    
    this.isRunning = true;
    this.executionLog = [];
    this.notesCreated = [];
    this.context = { input: initialInput };
    
    // Create execution record
    const execution = await base44.entities.FlowExecution.create({
      flow_id: this.flow.id,
      flow_title: this.flow.title,
      status: 'running',
      started_at: new Date().toISOString(),
      total_nodes: this.nodes.length,
      executed_nodes: 0,
      failed_nodes: 0
    });
    this.executionId = execution.id;

    try {
      const startNodes = this.getStartNodes();
      if (startNodes.length === 0 && this.nodes.length > 0) {
        startNodes.push(this.nodes[0]);
      }

      const executionQueue = startNodes.map(n => ({ node: n, input: initialInput }));
      const executed = new Set();
      let executedCount = 0;
      let failedCount = 0;

      while (executionQueue.length > 0) {
        // Check for pause/cancel
        const shouldContinue = await this.checkPause();
        if (!shouldContinue) {
          throw new Error('Execution cancelled');
        }
        
        const { node, input } = executionQueue.shift();
        
        if (executed.has(node.id)) continue;
        executed.add(node.id);
        
        const result = await this.executeNode(node, input);
        executedCount++;
        
        if (!result.success) {
          failedCount++;
        }
        
        // Update progress
        this.onProgress(executedCount, this.nodes.length);
        
        // Get next nodes
        const nextNodes = this.getNextNodes(node.id, result.output?.result);
        for (const nextNode of nextNodes) {
          if (!executed.has(nextNode.id)) {
            executionQueue.push({ node: nextNode, input: result.output });
          }
        }
        
        // Small delay between nodes
        await new Promise(r => setTimeout(r, 100));
      }

      // Update execution record
      await base44.entities.FlowExecution.update(this.executionId, {
        status: failedCount > 0 ? 'completed' : 'completed',
        completed_at: new Date().toISOString(),
        executed_nodes: executedCount,
        failed_nodes: failedCount,
        execution_log: this.executionLog,
        notes_created: this.notesCreated,
        outputs: this.context
      });

      this.isRunning = false;
      this.onComplete({
        success: true,
        executedCount,
        failedCount,
        notesCreated: this.notesCreated
      });

      return {
        success: true,
        executionId: this.executionId,
        log: this.executionLog,
        notesCreated: this.notesCreated
      };

    } catch (error) {
      await base44.entities.FlowExecution.update(this.executionId, {
        status: 'failed',
        completed_at: new Date().toISOString(),
        error_message: error.message,
        execution_log: this.executionLog
      });

      this.isRunning = false;
      this.onComplete({ success: false, error: error.message });

      return {
        success: false,
        error: error.message,
        executionId: this.executionId
      };
    }
  }

  // Cancel execution
  async cancel() {
    this.isCancelled = true;
    if (this.isPaused) {
      this.resume(); // Unblock if paused
    }
    if (this.executionId && !this.isDryRun) {
      await base44.entities.FlowExecution.update(this.executionId, {
        status: 'cancelled',
        completed_at: new Date().toISOString()
      });
    }
    this.isRunning = false;
  }
}

// Hook for using the engine in React components
export function useFlowExecution(flow) {
  const [isExecuting, setIsExecuting] = React.useState(false);
  const [isPaused, setIsPaused] = React.useState(false);
  const [isDryRun, setIsDryRun] = React.useState(false);
  const [executionResults, setExecutionResults] = React.useState({});
  const [executionPath, setExecutionPath] = React.useState([]);
  const [currentNode, setCurrentNode] = React.useState(null);
  const [progress, setProgress] = React.useState({ current: 0, total: 0 });
  const engineRef = React.useRef(null);

  const execute = React.useCallback(async (initialInput = null, options = {}) => {
    if (!flow) return;
    
    const dryRun = options.dryRun || false;
    setIsDryRun(dryRun);
    setIsExecuting(true);
    setIsPaused(false);
    setExecutionResults({});
    setExecutionPath([]);
    setCurrentNode(null);
    
    const engine = new FlowExecutionEngine(flow, {
      dryRun,
      onNodeStart: (nodeId) => {
        setCurrentNode(nodeId);
        setExecutionPath(prev => [...prev, nodeId]);
        setExecutionResults(prev => ({ ...prev, [nodeId]: { status: 'running' } }));
      },
      onNodeComplete: (nodeId, output) => {
        setExecutionResults(prev => ({ 
          ...prev, 
          [nodeId]: { status: 'success', result: output, simulated: output?.simulated } 
        }));
      },
      onNodeError: (nodeId, error) => {
        setExecutionResults(prev => ({ 
          ...prev, 
          [nodeId]: { status: 'error', error: error.message } 
        }));
      },
      onProgress: (current, total) => {
        setProgress({ current, total });
      },
      onPause: () => {
        setIsPaused(true);
      },
      onResume: () => {
        setIsPaused(false);
      },
      onComplete: (result) => {
        setIsExecuting(false);
        setIsPaused(false);
        setCurrentNode(null);
        if (result.success) {
          const msg = dryRun 
            ? 'Simulação concluída!' 
            : `Fluxo executado! ${result.notesCreated?.length || 0} notas criadas.`;
          toast.success(msg);
        } else {
          toast.error(`Falha: ${result.error}`);
        }
      }
    });
    
    engineRef.current = engine;
    return await engine.execute(initialInput);
  }, [flow]);
  
  const pause = React.useCallback(() => {
    if (engineRef.current) {
      engineRef.current.pause();
    }
  }, []);
  
  const resume = React.useCallback(() => {
    if (engineRef.current) {
      engineRef.current.resume();
    }
  }, []);

  const cancel = React.useCallback(async () => {
    if (engineRef.current) {
      await engineRef.current.cancel();
    }
    setIsExecuting(false);
    setCurrentNode(null);
  }, []);

  const reset = React.useCallback(() => {
    setExecutionResults({});
    setExecutionPath([]);
    setCurrentNode(null);
    setProgress({ current: 0, total: 0 });
  }, []);

  return {
    isExecuting,
    isPaused,
    isDryRun,
    executionResults,
    executionPath,
    currentNode,
    progress,
    execute,
    pause,
    resume,
    cancel,
    reset
  };
}

export default FlowExecutionEngine;