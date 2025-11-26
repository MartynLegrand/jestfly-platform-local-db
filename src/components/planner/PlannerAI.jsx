import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { 
  Sparkles, Wand2, ArrowRight, Lightbulb, FileText, 
  Loader2, X, ChevronDown, ChevronUp, Plus, Copy, Zap, Settings2,
  LayoutTemplate, ShieldAlert, BookOpen, Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { NODE_CONFIG } from './FlowNode';

// Workflow templates by category
const WORKFLOW_TEMPLATES = [
  { id: 'onboarding', label: 'Customer Onboarding', icon: '👋', category: 'customer' },
  { id: 'content_pipeline', label: 'Content Creation Pipeline', icon: '✍️', category: 'content' },
  { id: 'nft_launch', label: 'NFT Launch Campaign', icon: '🚀', category: 'marketing' },
  { id: 'fan_engagement', label: 'Fan Engagement Automation', icon: '💬', category: 'engagement' },
  { id: 'airdrop_campaign', label: 'Airdrop Campaign', icon: '🎁', category: 'marketing' },
  { id: 'booking_flow', label: 'Booking & Scheduling', icon: '📅', category: 'operations' },
  { id: 'data_processing', label: 'Data Processing Pipeline', icon: '⚙️', category: 'automation' },
  { id: 'notification_system', label: 'Multi-Channel Notifications', icon: '🔔', category: 'communication' },
];

// Available node types for AI generation with descriptions
const NODE_TYPES = Object.keys(NODE_CONFIG);

// Action patterns for smart node generation
const ACTION_PATTERNS = {
  'enviar email': { type: 'email', fields: ['to', 'subject', 'body'] },
  'send email': { type: 'email', fields: ['to', 'subject', 'body'] },
  'criar post': { type: 'community_post', fields: ['content', 'post_type'] },
  'create post': { type: 'community_post', fields: ['content', 'post_type'] },
  'gerar imagem': { type: 'image_gen', fields: ['prompt', 'style'] },
  'generate image': { type: 'image_gen', fields: ['prompt', 'style'] },
  'notificar': { type: 'user_notify', fields: ['user_target', 'message'] },
  'notify': { type: 'user_notify', fields: ['user_target', 'message'] },
  'recompensar': { type: 'user_reward', fields: ['user_target', 'reward_amount'] },
  'reward': { type: 'user_reward', fields: ['user_target', 'reward_amount'] },
  'criar nft': { type: 'nft', fields: ['title', 'description', 'rarity'] },
  'create nft': { type: 'nft', fields: ['title', 'description', 'rarity'] },
  'airdrop': { type: 'airdrop', fields: ['title', 'reward_amount', 'max_claims'] },
  'agendar': { type: 'booking', fields: ['title', 'date', 'booking_type'] },
  'schedule': { type: 'booking', fields: ['title', 'date', 'booking_type'] },
  'analisar': { type: 'analyzer', fields: ['prompt'] },
  'analyze': { type: 'analyzer', fields: ['prompt'] },
  'resumir': { type: 'summarizer', fields: ['prompt'] },
  'summarize': { type: 'summarizer', fields: ['prompt'] },
  'traduzir': { type: 'translator', fields: ['prompt', 'target_language'] },
  'translate': { type: 'translator', fields: ['prompt', 'target_language'] },
  'webhook': { type: 'webhook', fields: ['url', 'method'] },
  'api': { type: 'api_call', fields: ['url', 'method'] },
  'condição': { type: 'condition', fields: ['condition'] },
  'condition': { type: 'condition', fields: ['condition'] },
  'esperar': { type: 'delay', fields: ['delay_seconds', 'delay_unit'] },
  'wait': { type: 'delay', fields: ['delay_seconds', 'delay_unit'] },
  'delay': { type: 'delay', fields: ['delay_seconds', 'delay_unit'] },
};

export default function PlannerAI({ 
  nodes, 
  edges, 
  onGenerateFlow, 
  onAddSuggestedNodes,
  onClose 
}) {
  const [activeTab, setActiveTab] = useState('generate');
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [expanded, setExpanded] = useState(true);
  const [optimizations, setOptimizations] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');

  // Generate a complete flow from description with smart action detection
  const handleGenerateFlow = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    setResult(null);
    
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `You are an expert workflow builder AI. Create a detailed, production-ready visual flow based on this description: "${prompt}"
        
Available node types with their purposes:
- llm: AI text generation (fields: prompt, temperature)
- analyzer: Analyze content/data (fields: prompt)
- summarizer: Summarize text (fields: prompt)
- translator: Translate text (fields: prompt, target_language)
- image_gen: Generate AI images (fields: prompt, style)
- email: Send emails (fields: to, subject, body)
- user_notify: Send in-app notification (fields: user_target, message, channel)
- user_reward: Give JestCoin reward (fields: user_target, reward_amount, reward_type)
- community_post: Create community post (fields: content, post_type)
- nft: Create NFT token (fields: title, description, rarity, token_type, price)
- airdrop: Create airdrop campaign (fields: title, reward_type, reward_amount, max_claims)
- store_item: Create store product (fields: title, description, price, item_type)
- booking: Create booking (fields: title, booking_type, date, duration_minutes)
- webhook: Call external webhook (fields: url, method, headers)
- condition: Branch based on condition (fields: condition)
- loop: Iterate over items (fields: items_var, item_var)
- delay: Wait before continuing (fields: delay_seconds, delay_unit)
- transform: Transform data (fields: transform)
- code: Custom JavaScript (fields: code)
- note: Documentation note (fields: content)
- text_input: User text input (fields: placeholder, default_value)
- file_input: User file upload (fields: accept, max_size)

IMPORTANT: Generate detailed, descriptive titles and fill in realistic data for each node.
For example:
- Instead of "Send Email", use "Enviar Email de Boas-Vindas ao Novo Usuário"
- Instead of "Generate Image", use "Gerar Arte de Capa para Nova Release"
- Fill prompt fields with actual content, not placeholders

Generate a JSON with:
1. nodes: array of {id, type, x, y, data: {title (detailed descriptive title), description (what this node does), ...all relevant fields with realistic values}}
2. edges: array of {id, source, target}

Position nodes in a logical flow (left to right, top to bottom).
Start nodes at x:200, increment by 320 for each column.
y positions: start at 100, increment by 160 for rows.

Return ONLY valid JSON.`,
        response_json_schema: {
          type: "object",
          properties: {
            nodes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  type: { type: "string" },
                  x: { type: "number" },
                  y: { type: "number" },
                  data: { type: "object" }
                }
              }
            },
            edges: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  source: { type: "string" },
                  target: { type: "string" }
                }
              }
            }
          }
        }
      });

      setResult({ type: 'flow', data: response });
      toast.success('Fluxo gerado com sucesso!');
    } catch (err) {
      toast.error('Erro ao gerar fluxo');
      console.error(err);
    }
    setIsLoading(false);
  };

  // Generate action nodes from natural language
  const handleGenerateAction = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    setResult(null);

    // First, check for quick action patterns
    const lowerPrompt = prompt.toLowerCase();
    let quickAction = null;
    for (const [pattern, config] of Object.entries(ACTION_PATTERNS)) {
      if (lowerPrompt.includes(pattern)) {
        quickAction = config;
        break;
      }
    }

    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Create action nodes based on this request: "${prompt}"

Available action node types:
- email: Send email (to, subject, body)
- user_notify: In-app notification (user_target, message)
- user_reward: Give rewards (user_target, reward_amount)
- community_post: Create post (content, post_type)
- nft: Create NFT (title, description, rarity)
- airdrop: Create campaign (title, reward_amount)
- store_item: Create product (title, price)
- webhook: Call API (url, method)
- image_gen: Generate image (prompt)
- booking: Schedule (title, date)

For EACH action mentioned, create a node with:
1. Detailed, specific title in Portuguese
2. Complete description of what it does
3. All relevant fields filled with realistic example values

Return JSON with array of action objects.`,
        response_json_schema: {
          type: "object",
          properties: {
            actions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  type: { type: "string" },
                  title: { type: "string" },
                  description: { type: "string" },
                  data: { type: "object" }
                }
              }
            }
          }
        }
      });

      setResult({ type: 'actions', data: response.actions || [] });
      toast.success('Ações geradas!');
    } catch (err) {
      toast.error('Erro ao gerar ações');
    }
    setIsLoading(false);
  };

  // Suggest optimizations for existing flow
  const handleSuggestOptimizations = async () => {
    if (nodes.length < 2) {
      toast.error('Adicione mais nós para otimizar');
      return;
    }
    setIsLoading(true);
    setOptimizations([]);

    const flowDescription = nodes.map(n => `${n.id}: ${n.type} - ${n.data?.title || 'Untitled'}`).join('\n');
    const edgesDescription = edges.map(e => `${e.source} → ${e.target}`).join(', ');

    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this workflow and suggest specific optimizations:

NODES:
${flowDescription}

CONNECTIONS: ${edgesDescription}

Available optimization types:
1. GROUP: Combine similar sequential actions (e.g., multiple emails → batch email)
2. CONDITION: Add conditional logic to handle different scenarios
3. PARALLEL: Actions that can run simultaneously
4. ERROR_HANDLING: Add error recovery nodes
5. CACHING: Add data caching between expensive operations
6. DELAY: Add delays between API calls to avoid rate limits
7. LOOP: Convert repeated patterns into loops
8. NOTIFICATION: Add user notifications at key points

For each optimization, provide:
- type: The optimization type
- title: Clear name in Portuguese
- description: What improvement it brings
- affected_nodes: IDs of nodes affected
- new_nodes: Any new nodes to add (with full data)
- edges_to_add: New connections needed
- edges_to_remove: Connections to remove
- impact: Expected improvement (time, reliability, cost)

Return 3-5 most impactful optimizations.`,
        response_json_schema: {
          type: "object",
          properties: {
            optimizations: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  type: { type: "string" },
                  title: { type: "string" },
                  description: { type: "string" },
                  affected_nodes: { type: "array", items: { type: "string" } },
                  new_nodes: { type: "array" },
                  edges_to_add: { type: "array" },
                  edges_to_remove: { type: "array" },
                  impact: { type: "string" }
                }
              }
            }
          }
        }
      });

      setOptimizations(response.optimizations || []);
      setResult({ type: 'optimizations', data: response.optimizations || [] });
      toast.success('Otimizações encontradas!');
    } catch (err) {
      toast.error('Erro ao analisar otimizações');
    }
    setIsLoading(false);
  };

  // Generate workflow from template
  const handleGenerateTemplate = async () => {
    if (!selectedTemplate) return;
    setIsLoading(true);
    setResult(null);

    const template = WORKFLOW_TEMPLATES.find(t => t.id === selectedTemplate);

    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Generate a complete, production-ready workflow for: "${template.label}"

Create a detailed workflow with these requirements:
1. Include all necessary steps from start to finish
2. Add appropriate error handling nodes where needed
3. Include user notifications at key points
4. Add conditional logic for different scenarios
5. Include data validation steps

Available node types:
- start: Beginning of flow
- llm: AI text generation
- analyzer: Analyze content
- email: Send emails
- user_notify: In-app notification
- user_reward: Give rewards
- community_post: Create post
- nft: Create NFT
- airdrop: Create campaign
- store_item: Create product
- booking: Create booking
- webhook: External API call
- condition: Branch logic
- loop: Iterate items
- delay: Wait/pause
- transform: Transform data
- log: Debug logging
- stop: End flow

Generate nodes with:
- Detailed Portuguese titles describing the action
- Complete descriptions
- Realistic field values
- Proper positioning (x starts at 200, increment by 320; y starts at 100, increment by 160)

Include error handling pattern:
- After critical nodes (API calls, email), add a condition to check success
- On failure, add notification + retry or graceful stop

Return JSON with nodes and edges arrays.`,
        response_json_schema: {
          type: "object",
          properties: {
            nodes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  type: { type: "string" },
                  x: { type: "number" },
                  y: { type: "number" },
                  data: { type: "object" }
                }
              }
            },
            edges: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  source: { type: "string" },
                  target: { type: "string" }
                }
              }
            }
          }
        }
      });

      setResult({ type: 'template', data: response, templateName: template.label });
      toast.success('Template gerado!');
    } catch (err) {
      toast.error('Erro ao gerar template');
    }
    setIsLoading(false);
  };

  // Add error handling nodes to flow
  const handleAddErrorHandling = async () => {
    if (nodes.length < 2) {
      toast.error('Adicione mais nós primeiro');
      return;
    }
    setIsLoading(true);
    setResult(null);

    const flowDescription = nodes.map(n => `${n.id}: ${n.type} - ${n.data?.title || 'Untitled'}`).join('\n');
    const edgesDescription = edges.map(e => `${e.source} → ${e.target}`).join(', ');

    // Identify critical nodes that need error handling
    const criticalTypes = ['webhook', 'api_call', 'email', 'llm', 'image_gen', 'nft', 'airdrop'];
    const criticalNodes = nodes.filter(n => criticalTypes.includes(n.type));

    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this workflow and add error handling nodes:

CURRENT NODES:
${flowDescription}

CURRENT CONNECTIONS: ${edgesDescription}

CRITICAL NODES NEEDING ERROR HANDLING:
${criticalNodes.map(n => `- ${n.id}: ${n.type} (${n.data?.title})`).join('\n')}

For each critical node, add:
1. A condition node after it to check success/failure
2. On failure path: notification node + optional retry logic + graceful stop
3. On success path: continue to next node

Error handling patterns:
- After API/webhook calls: Check response status
- After email: Check if sent successfully
- After AI nodes: Check if output is valid
- After NFT/Airdrop creation: Verify creation succeeded

Generate new nodes to add with:
- Clear Portuguese titles
- Proper positioning (place near the critical node)
- Realistic condition expressions

Return:
- new_nodes: Array of error handling nodes to add
- new_edges: New connections including error paths
- edges_to_modify: Existing edges that need to be rerouted`,
        response_json_schema: {
          type: "object",
          properties: {
            new_nodes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  type: { type: "string" },
                  x: { type: "number" },
                  y: { type: "number" },
                  data: { type: "object" },
                  after_node: { type: "string" }
                }
              }
            },
            new_edges: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  source: { type: "string" },
                  target: { type: "string" },
                  label: { type: "string" }
                }
              }
            },
            edges_to_remove: {
              type: "array",
              items: { type: "string" }
            }
          }
        }
      });

      setResult({ type: 'error_handling', data: response });
      toast.success('Error handling gerado!');
    } catch (err) {
      toast.error('Erro ao gerar error handling');
    }
    setIsLoading(false);
  };

  // Apply error handling
  const applyErrorHandling = () => {
    if (result?.type !== 'error_handling') return;

    const data = result.data;
    let newNodes = [...nodes];
    let newEdges = [...edges];

    // Add new nodes with proper positioning
    if (data.new_nodes?.length > 0) {
      data.new_nodes.forEach(n => {
        const afterNode = nodes.find(node => node.id === n.after_node);
        newNodes.push({
          id: n.id,
          type: n.type,
          x: n.x || (afterNode ? afterNode.x + 150 : 400),
          y: n.y || (afterNode ? afterNode.y + 100 : 200),
          data: n.data
        });
      });
    }

    // Remove old edges
    if (data.edges_to_remove?.length > 0) {
      newEdges = newEdges.filter(e => !data.edges_to_remove.includes(e.id));
    }

    // Add new edges
    if (data.new_edges?.length > 0) {
      data.new_edges.forEach(e => {
        newEdges.push({
          id: e.id || `edge-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          source: e.source,
          target: e.target
        });
      });
    }

    onGenerateFlow(newNodes, newEdges);
    toast.success('Error handling aplicado!');
    setResult(null);
  };

  // Generate documentation/runbook
  const handleGenerateDocumentation = async () => {
    if (nodes.length === 0) {
      toast.error('Adicione nós primeiro');
      return;
    }
    setIsLoading(true);
    setResult(null);

    const flowData = {
      nodes: nodes.map(n => ({ id: n.id, type: n.type, title: n.data?.title, data: n.data })),
      edges: edges.map(e => ({ source: e.source, target: e.target }))
    };

    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Generate comprehensive documentation/runbook for this workflow:

FLOW STRUCTURE:
${JSON.stringify(flowData, null, 2)}

Create detailed documentation including:

1. OVERVIEW
- Flow name (suggest based on content)
- Purpose and main objective
- When to use this flow
- Expected outcomes

2. PREREQUISITES
- Required permissions
- External services needed
- Data requirements

3. STEP-BY-STEP GUIDE
For each node in execution order:
- Step number and name
- What happens at this step
- Input requirements
- Expected output
- Potential issues and solutions

4. ERROR HANDLING
- Common failure points
- How to diagnose issues
- Recovery procedures

5. MAINTENANCE
- How often to review
- What to check
- Update considerations

6. TROUBLESHOOTING
- Common issues and solutions
- Contact/escalation info

Format in Markdown with clear headers and sections.
Write in Portuguese.`,
        response_json_schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            markdown: { type: "string" },
            summary: { type: "string" },
            key_steps: { type: "array", items: { type: "string" } },
            potential_issues: { type: "array", items: { type: "string" } },
            maintenance_schedule: { type: "string" }
          }
        }
      });

      setResult({ type: 'documentation', data: response });
      toast.success('Documentação gerada!');
    } catch (err) {
      toast.error('Erro ao gerar documentação');
    }
    setIsLoading(false);
  };

  // Apply an optimization
  const applyOptimization = (opt) => {
    const newNodes = [...nodes];
    const newEdges = [...edges];

    // Add new nodes
    if (opt.new_nodes?.length > 0) {
      const lastNode = nodes[nodes.length - 1];
      opt.new_nodes.forEach((n, i) => {
        newNodes.push({
          id: n.id || `opt-node-${Date.now()}-${i}`,
          type: n.type,
          x: lastNode ? lastNode.x + 300 : 200,
          y: (lastNode?.y || 100) + (i * 150),
          data: n.data || { title: n.title }
        });
      });
    }

    // Add new edges
    if (opt.edges_to_add?.length > 0) {
      opt.edges_to_add.forEach((e, i) => {
        newEdges.push({
          id: e.id || `opt-edge-${Date.now()}-${i}`,
          source: e.source,
          target: e.target
        });
      });
    }

    // Remove edges
    if (opt.edges_to_remove?.length > 0) {
      const toRemove = new Set(opt.edges_to_remove.map(e => `${e.source}-${e.target}`));
      const filteredEdges = newEdges.filter(e => !toRemove.has(`${e.source}-${e.target}`));
      onGenerateFlow(newNodes, filteredEdges);
    } else {
      onGenerateFlow(newNodes, newEdges);
    }

    toast.success('Otimização aplicada!');
  };

  // Suggest next steps based on current flow
  const handleSuggestNextSteps = async () => {
    if (nodes.length === 0) {
      toast.error('Adicione alguns nós primeiro');
      return;
    }
    setIsLoading(true);
    setResult(null);

    const flowDescription = nodes.map(n => `${n.type}: ${n.data?.title || 'Untitled'}`).join(', ');
    
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this workflow and suggest 3-5 logical next steps or improvements.

Current flow nodes: ${flowDescription}
Connections: ${edges.map(e => `${e.source} → ${e.target}`).join(', ')}

Available node types: ${NODE_TYPES.join(', ')}

For each suggestion, provide:
1. A brief description
2. The node type to add
3. Why it would improve the flow

Return as JSON array.`,
        response_json_schema: {
          type: "object",
          properties: {
            suggestions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  description: { type: "string" },
                  node_type: { type: "string" },
                  reason: { type: "string" },
                  connect_after: { type: "string" }
                }
              }
            }
          }
        }
      });

      setResult({ type: 'suggestions', data: response.suggestions || [] });
    } catch (err) {
      toast.error('Erro ao gerar sugestões');
    }
    setIsLoading(false);
  };

  // Generate insights/summary from complex flow
  const handleGenerateInsights = async () => {
    if (nodes.length === 0) {
      toast.error('Adicione alguns nós primeiro');
      return;
    }
    setIsLoading(true);
    setResult(null);

    const flowData = {
      nodes: nodes.map(n => ({ type: n.type, title: n.data?.title, data: n.data })),
      edges: edges.map(e => ({ source: e.source, target: e.target }))
    };

    // Calculate flow metrics
    const nodeCount = nodes.length;
    const edgeCount = edges.length;
    const nodeTypes = [...new Set(nodes.map(n => n.type))];
    const hasConditionals = nodes.some(n => n.type === 'condition');
    const hasLoops = nodes.some(n => n.type === 'loop');
    const hasApiCalls = nodes.some(n => ['webhook', 'api_call', 'email'].includes(n.type));
    const hasAI = nodes.some(n => ['llm', 'analyzer', 'summarizer', 'translator', 'image_gen'].includes(n.type));
    
    // Find start/end nodes
    const targetIds = new Set(edges.map(e => e.target));
    const sourceIds = new Set(edges.map(e => e.source));
    const startNodes = nodes.filter(n => !targetIds.has(n.id));
    const endNodes = nodes.filter(n => !sourceIds.has(n.id));
    
    try {
      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `You are a workflow analysis expert. Analyze this workflow in detail:

Flow Structure:
- Total nodes: ${nodeCount}
- Total connections: ${edgeCount}
- Node types used: ${nodeTypes.join(', ')}
- Start points: ${startNodes.length}
- End points: ${endNodes.length}
- Has conditionals: ${hasConditionals}
- Has loops: ${hasLoops}
- Has API/external calls: ${hasApiCalls}
- Has AI/LLM nodes: ${hasAI}

Flow Details: ${JSON.stringify(flowData, null, 2)}

Provide a comprehensive analysis with:
1. summary: A clear description of the workflow's purpose and what it accomplishes (2-3 sentences)
2. strengths: Array of 3-4 key strengths of this workflow design
3. improvements: Array of 3-4 actionable suggestions to improve the workflow (be specific with node types to add or changes to make)
4. complexity: Exactly one of "simple", "moderate", or "complex" based on:
   - simple: < 5 nodes, linear flow, no conditionals
   - moderate: 5-12 nodes, some branching, 1-2 integrations
   - complex: > 12 nodes, multiple branches, loops, many integrations
5. complexity_reason: Brief explanation of why this complexity level
6. purpose: Main category (e.g., "Automation", "Content Generation", "Data Processing", "Notification", "E-commerce", "Marketing")
7. estimated_execution_time: Rough estimate ("instant", "seconds", "minutes", "depends on external APIs")
8. risk_areas: Array of 1-3 potential failure points or bottlenecks
9. optimization_score: Number 1-10 rating the current optimization level

Return as valid JSON.`,
        response_json_schema: {
          type: "object",
          properties: {
            summary: { type: "string" },
            strengths: { type: "array", items: { type: "string" } },
            improvements: { type: "array", items: { type: "string" } },
            complexity: { type: "string" },
            complexity_reason: { type: "string" },
            purpose: { type: "string" },
            estimated_execution_time: { type: "string" },
            risk_areas: { type: "array", items: { type: "string" } },
            optimization_score: { type: "number" }
          }
        }
      });

      // Add metrics to result
      setResult({ 
        type: 'insights', 
        data: {
          ...response,
          metrics: {
            nodeCount,
            edgeCount,
            nodeTypes: nodeTypes.length,
            startNodes: startNodes.length,
            endNodes: endNodes.length,
            hasConditionals,
            hasLoops,
            hasApiCalls,
            hasAI
          }
        }
      });
    } catch (err) {
      toast.error('Erro ao gerar insights');
    }
    setIsLoading(false);
  };

  const applyGeneratedFlow = () => {
    if (result?.type === 'flow' && result.data) {
      onGenerateFlow(result.data.nodes || [], result.data.edges || []);
      toast.success('Fluxo aplicado!');
      setResult(null);
      setPrompt('');
    }
  };

  const addSuggestedNode = (suggestion) => {
    const lastNode = nodes[nodes.length - 1];
    const newNode = {
      id: `node-${Date.now()}`,
      type: suggestion.node_type,
      x: lastNode ? lastNode.x + 300 : 200,
      y: lastNode ? lastNode.y : 100,
      data: { title: suggestion.description }
    };
    
    const newEdge = suggestion.connect_after && nodes.find(n => n.id === suggestion.connect_after)
      ? { id: `edge-${Date.now()}`, source: suggestion.connect_after, target: newNode.id }
      : lastNode 
        ? { id: `edge-${Date.now()}`, source: lastNode.id, target: newNode.id }
        : null;

    onAddSuggestedNodes([newNode], newEdge ? [newEdge] : []);
    toast.success('Nó adicionado!');
  };

  return (
    <div className="absolute top-16 right-4 z-30 w-96 bg-gray-900/95 backdrop-blur-xl rounded-2xl border border-gray-700 shadow-2xl overflow-hidden">
      {/* Header */}
      <div 
        className="flex items-center justify-between px-4 py-3 border-b border-gray-800 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-primary/20">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <span className="font-semibold text-white">Assistente IA</span>
        </div>
        <div className="flex items-center gap-2">
          {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
          <button onClick={(e) => { e.stopPropagation(); onClose(); }} className="p-1 hover:bg-gray-800 rounded-lg">
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </div>

      {expanded && (
        <>
          {/* Tabs - Two rows for better organization */}
          <div className="border-b border-gray-800">
            <div className="flex">
              {[
                { id: 'generate', icon: Wand2, label: 'Gerar' },
                { id: 'templates', icon: LayoutTemplate, label: 'Templates' },
                { id: 'actions', icon: Zap, label: 'Ações' },
                { id: 'errors', icon: ShieldAlert, label: 'Erros' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id); setResult(null); }}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-1 py-2 text-[10px] font-medium transition-colors",
                    activeTab === tab.id 
                      ? "text-primary border-b-2 border-primary bg-primary/5" 
                      : "text-gray-500 hover:text-white"
                  )}
                >
                  <tab.icon className="w-3 h-3" />
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="flex">
              {[
                { id: 'optimize', icon: Settings2, label: 'Otimizar' },
                { id: 'suggest', icon: Lightbulb, label: 'Sugerir' },
                { id: 'docs', icon: BookOpen, label: 'Docs' },
                { id: 'insights', icon: FileText, label: 'Insights' },
              ].map(tab => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setResult(null); }}
                className={cn(
                  "flex-1 flex items-center justify-center gap-1 py-2 text-[10px] font-medium transition-colors",
                  activeTab === tab.id 
                    ? "text-primary border-b-2 border-primary bg-primary/5" 
                    : "text-gray-500 hover:text-white"
                )}
              >
                <tab.icon className="w-3 h-3" />
                {tab.label}
              </button>
            ))}
            </div>
          </div>

          {/* Content */}
          <div className="p-4">
            {activeTab === 'generate' && (
              <div className="space-y-3">
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Descreva o fluxo que deseja criar... Ex: 'Um fluxo para processar pedidos: receber pedido, validar, notificar cliente, enviar para estoque'"
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 resize-none text-sm"
                  rows={3}
                />
                <Button
                  onClick={handleGenerateFlow}
                  disabled={isLoading || !prompt.trim()}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wand2 className="w-4 h-4 mr-2" />}
                  Gerar Fluxo
                </Button>
              </div>
            )}

            {activeTab === 'templates' && (
              <div className="space-y-3">
                <p className="text-xs text-gray-400">
                  Escolha um template e gere um fluxo completo com error handling incluso.
                </p>
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-white">
                    <SelectValue placeholder="Selecione um template..." />
                  </SelectTrigger>
                  <SelectContent>
                    {WORKFLOW_TEMPLATES.map(t => (
                      <SelectItem key={t.id} value={t.id}>
                        <span className="flex items-center gap-2">
                          <span>{t.icon}</span>
                          <span>{t.label}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  onClick={handleGenerateTemplate}
                  disabled={isLoading || !selectedTemplate}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <LayoutTemplate className="w-4 h-4 mr-2" />}
                  Gerar Template
                </Button>
              </div>
            )}

            {activeTab === 'errors' && (
              <div className="space-y-3">
                <p className="text-xs text-gray-400">
                  Adicione nós de error handling automaticamente: retry, notificação em falha, validação.
                </p>
                <Button
                  onClick={handleAddErrorHandling}
                  disabled={isLoading || nodes.length < 2}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ShieldAlert className="w-4 h-4 mr-2" />}
                  Adicionar Error Handling
                </Button>
                {nodes.length < 2 && (
                  <p className="text-xs text-amber-400">Adicione pelo menos 2 nós</p>
                )}
              </div>
            )}

            {activeTab === 'docs' && (
              <div className="space-y-3">
                <p className="text-xs text-gray-400">
                  Gere documentação/runbook completo para seu fluxo com passos, troubleshooting e manutenção.
                </p>
                <Button
                  onClick={handleGenerateDocumentation}
                  disabled={isLoading || nodes.length === 0}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <BookOpen className="w-4 h-4 mr-2" />}
                  Gerar Documentação
                </Button>
                {nodes.length === 0 && (
                  <p className="text-xs text-amber-400">Adicione nós primeiro</p>
                )}
              </div>
            )}

            {activeTab === 'actions' && (
              <div className="space-y-3">
                <p className="text-xs text-gray-400">
                  Descreva ações em linguagem natural. Ex: "enviar email de confirmação e criar post no community"
                </p>
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Descreva as ações... Ex: 'enviar email para usuário, gerar imagem de capa, criar NFT'"
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 resize-none text-sm"
                  rows={3}
                />
                <Button
                  onClick={handleGenerateAction}
                  disabled={isLoading || !prompt.trim()}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Zap className="w-4 h-4 mr-2" />}
                  Gerar Nós de Ação
                </Button>
              </div>
            )}

            {activeTab === 'optimize' && (
              <div className="space-y-3">
                <p className="text-xs text-gray-400">
                  Analise seu fluxo e descubra otimizações: agrupamento, lógica condicional, paralelismo.
                </p>
                <Button
                  onClick={handleSuggestOptimizations}
                  disabled={isLoading || nodes.length < 2}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Settings2 className="w-4 h-4 mr-2" />}
                  Analisar Otimizações
                </Button>
                {nodes.length < 2 && (
                  <p className="text-xs text-amber-400">Adicione pelo menos 2 nós</p>
                )}
              </div>
            )}

            {activeTab === 'suggest' && (
              <div className="space-y-3">
                <p className="text-sm text-gray-400">
                  Analise seu fluxo atual e receba sugestões de próximos passos lógicos.
                </p>
                <Button
                  onClick={handleSuggestNextSteps}
                  disabled={isLoading || nodes.length === 0}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Lightbulb className="w-4 h-4 mr-2" />}
                  Sugerir Próximos Passos
                </Button>
                {nodes.length === 0 && (
                  <p className="text-xs text-amber-400">Adicione nós ao canvas primeiro</p>
                )}
              </div>
            )}

            {activeTab === 'insights' && (
              <div className="space-y-3">
                <p className="text-sm text-gray-400">
                  Obtenha um resumo e análise do seu fluxo atual.
                </p>
                <Button
                  onClick={handleGenerateInsights}
                  disabled={isLoading || nodes.length === 0}
                  className="w-full bg-primary hover:bg-primary/90"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileText className="w-4 h-4 mr-2" />}
                  Analisar Fluxo
                </Button>
              </div>
            )}

            {/* Results */}
            {result && (
              <div className="mt-4 pt-4 border-t border-gray-800">
                {(result.type === 'flow' || result.type === 'template') && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">
                        {result.type === 'template' ? result.templateName : 'Fluxo Gerado'}
                      </span>
                      <span className="text-xs text-gray-500">
                        {result.data.nodes?.length || 0} nós, {result.data.edges?.length || 0} conexões
                      </span>
                    </div>
                    <div className="max-h-32 overflow-y-auto bg-gray-800 rounded-lg p-2">
                      {result.data.nodes?.map((n, i) => (
                        <div key={i} className="flex items-center gap-2 py-1 text-xs">
                          <span className="text-primary">{n.type}</span>
                          <ArrowRight className="w-3 h-3 text-gray-600" />
                          <span className="text-gray-400 truncate">{n.data?.title}</span>
                        </div>
                      ))}
                    </div>
                    <Button onClick={applyGeneratedFlow} className="w-full bg-emerald-600 hover:bg-emerald-700">
                      <Plus className="w-4 h-4 mr-2" />
                      Aplicar ao Canvas
                    </Button>
                  </div>
                )}

                {result.type === 'error_handling' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">Error Handling</span>
                      <span className="text-xs text-gray-500">
                        +{result.data.new_nodes?.length || 0} nós
                      </span>
                    </div>
                    <div className="max-h-32 overflow-y-auto bg-gray-800 rounded-lg p-2">
                      {result.data.new_nodes?.map((n, i) => (
                        <div key={i} className="flex items-center gap-2 py-1 text-xs">
                          <span className={cn(
                            "px-1.5 py-0.5 rounded text-[10px]",
                            n.type === 'condition' && "bg-amber-500/20 text-amber-400",
                            n.type === 'user_notify' && "bg-blue-500/20 text-blue-400",
                            n.type === 'stop' && "bg-red-500/20 text-red-400"
                          )}>
                            {n.type}
                          </span>
                          <span className="text-gray-400 truncate">{n.data?.title}</span>
                        </div>
                      ))}
                    </div>
                    <Button onClick={applyErrorHandling} className="w-full bg-emerald-600 hover:bg-emerald-700">
                      <ShieldAlert className="w-4 h-4 mr-2" />
                      Aplicar Error Handling
                    </Button>
                  </div>
                )}

                {result.type === 'documentation' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">{result.data.title}</span>
                    </div>
                    <p className="text-xs text-gray-400">{result.data.summary}</p>
                    
                    {result.data.key_steps?.length > 0 && (
                      <div className="bg-gray-800 rounded-lg p-3">
                        <span className="text-xs text-gray-500 uppercase">Passos Principais</span>
                        <ul className="mt-2 space-y-1">
                          {result.data.key_steps.slice(0, 5).map((step, i) => (
                            <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                              <span className="text-primary">{i + 1}.</span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {result.data.potential_issues?.length > 0 && (
                      <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                        <span className="text-xs text-red-400 font-medium">⚠ Problemas Potenciais</span>
                        <ul className="mt-2 space-y-1">
                          {result.data.potential_issues.map((issue, i) => (
                            <li key={i} className="text-xs text-gray-300">• {issue}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1 text-xs"
                        onClick={() => {
                          navigator.clipboard.writeText(result.data.markdown || JSON.stringify(result.data, null, 2));
                          toast.success('Documentação copiada!');
                        }}
                      >
                        <Copy className="w-3 h-3 mr-1" />
                        Copiar
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1 text-xs"
                        onClick={() => {
                          const blob = new Blob([result.data.markdown || JSON.stringify(result.data, null, 2)], { type: 'text/markdown' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${result.data.title || 'runbook'}.md`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                      >
                        <Download className="w-3 h-3 mr-1" />
                        Baixar
                      </Button>
                    </div>
                  </div>
                )}

                {result.type === 'actions' && (
                  <div className="space-y-2">
                    <span className="text-sm font-medium text-white">Ações Geradas</span>
                    {result.data.map((action, i) => (
                      <div key={i} className="bg-gray-800 rounded-lg p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm text-white font-medium">{action.title}</p>
                            <p className="text-xs text-gray-500 mt-1">{action.description}</p>
                          </div>
                          <span className="text-xs px-2 py-0.5 rounded bg-primary/20 text-primary whitespace-nowrap">
                            {action.type}
                          </span>
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="w-full text-xs"
                          onClick={() => {
                            const lastNode = nodes[nodes.length - 1];
                            const newNode = {
                              id: `node-${Date.now()}`,
                              type: action.type,
                              x: lastNode ? lastNode.x + 300 : 200,
                              y: lastNode ? lastNode.y : 100,
                              data: { title: action.title, description: action.description, ...action.data }
                            };
                            const newEdge = lastNode 
                              ? { id: `edge-${Date.now()}`, source: lastNode.id, target: newNode.id }
                              : null;
                            onAddSuggestedNodes([newNode], newEdge ? [newEdge] : []);
                            toast.success('Nó adicionado!');
                          }}
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Adicionar ao Canvas
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {result.type === 'optimizations' && (
                  <div className="space-y-2">
                    <span className="text-sm font-medium text-white">Otimizações Sugeridas</span>
                    {result.data.map((opt, i) => (
                      <div key={i} className="bg-gray-800 rounded-lg p-3 space-y-2">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={cn(
                            "text-[10px] px-1.5 py-0.5 rounded uppercase font-bold",
                            opt.type === 'GROUP' && "bg-blue-500/20 text-blue-400",
                            opt.type === 'CONDITION' && "bg-amber-500/20 text-amber-400",
                            opt.type === 'PARALLEL' && "bg-purple-500/20 text-purple-400",
                            opt.type === 'ERROR_HANDLING' && "bg-red-500/20 text-red-400",
                            opt.type === 'LOOP' && "bg-emerald-500/20 text-emerald-400"
                          )}>
                            {opt.type}
                          </span>
                          <span className="text-sm text-white font-medium">{opt.title}</span>
                        </div>
                        <p className="text-xs text-gray-400">{opt.description}</p>
                        {opt.impact && (
                          <p className="text-[10px] text-emerald-400">⚡ {opt.impact}</p>
                        )}
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="w-full text-xs"
                          onClick={() => applyOptimization(opt)}
                        >
                          <Zap className="w-3 h-3 mr-1" />
                          Aplicar Otimização
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {result.type === 'suggestions' && (
                  <div className="space-y-2">
                    <span className="text-sm font-medium text-white">Sugestões</span>
                    {result.data.map((suggestion, i) => (
                      <div key={i} className="bg-gray-800 rounded-lg p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm text-white">{suggestion.description}</p>
                            <p className="text-xs text-gray-500 mt-1">{suggestion.reason}</p>
                          </div>
                          <span className="text-xs px-2 py-0.5 rounded bg-primary/20 text-primary whitespace-nowrap">
                            {suggestion.node_type}
                          </span>
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="w-full text-xs"
                          onClick={() => addSuggestedNode(suggestion)}
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Adicionar
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {result.type === 'insights' && (
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                    {/* Summary */}
                    <div>
                      <span className="text-xs text-gray-500 uppercase">Resumo</span>
                      <p className="text-sm text-white mt-1">{result.data.summary}</p>
                    </div>
                    
                    {/* Tags */}
                    <div className="flex flex-wrap gap-2">
                      <span className={cn(
                        "text-xs px-2 py-1 rounded-full font-medium",
                        result.data.complexity === 'simple' && "bg-emerald-500/20 text-emerald-400",
                        result.data.complexity === 'moderate' && "bg-amber-500/20 text-amber-400",
                        result.data.complexity === 'complex' && "bg-red-500/20 text-red-400"
                      )}>
                        {result.data.complexity === 'simple' ? '🟢' : result.data.complexity === 'moderate' ? '🟡' : '🔴'} {result.data.complexity}
                      </span>
                      <span className="text-xs px-2 py-1 rounded-full bg-primary/20 text-primary">
                        {result.data.purpose}
                      </span>
                      {result.data.estimated_execution_time && (
                        <span className="text-xs px-2 py-1 rounded-full bg-blue-500/20 text-blue-400">
                          ⏱ {result.data.estimated_execution_time}
                        </span>
                      )}
                    </div>

                    {/* Complexity reason */}
                    {result.data.complexity_reason && (
                      <p className="text-xs text-gray-500 italic">{result.data.complexity_reason}</p>
                    )}

                    {/* Optimization Score */}
                    {result.data.optimization_score && (
                      <div className="bg-gray-800 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs text-gray-400">Otimização</span>
                          <span className={cn(
                            "text-sm font-bold",
                            result.data.optimization_score >= 8 && "text-emerald-400",
                            result.data.optimization_score >= 5 && result.data.optimization_score < 8 && "text-amber-400",
                            result.data.optimization_score < 5 && "text-red-400"
                          )}>
                            {result.data.optimization_score}/10
                          </span>
                        </div>
                        <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                          <div 
                            className={cn(
                              "h-full rounded-full transition-all",
                              result.data.optimization_score >= 8 && "bg-emerald-500",
                              result.data.optimization_score >= 5 && result.data.optimization_score < 8 && "bg-amber-500",
                              result.data.optimization_score < 5 && "bg-red-500"
                            )}
                            style={{ width: `${result.data.optimization_score * 10}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Metrics */}
                    {result.data.metrics && (
                      <div className="grid grid-cols-4 gap-2 bg-gray-800 rounded-lg p-3">
                        <div className="text-center">
                          <p className="text-lg font-bold text-white">{result.data.metrics.nodeCount}</p>
                          <p className="text-[10px] text-gray-500">Nós</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-bold text-white">{result.data.metrics.edgeCount}</p>
                          <p className="text-[10px] text-gray-500">Conexões</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-bold text-white">{result.data.metrics.nodeTypes}</p>
                          <p className="text-[10px] text-gray-500">Tipos</p>
                        </div>
                        <div className="text-center">
                          <div className="flex justify-center gap-1">
                            {result.data.metrics.hasAI && <span title="IA">🤖</span>}
                            {result.data.metrics.hasApiCalls && <span title="API">🔗</span>}
                            {result.data.metrics.hasConditionals && <span title="Condição">🔀</span>}
                            {result.data.metrics.hasLoops && <span title="Loop">🔄</span>}
                          </div>
                          <p className="text-[10px] text-gray-500">Features</p>
                        </div>
                      </div>
                    )}

                    {/* Strengths */}
                    {result.data.strengths?.length > 0 && (
                      <div>
                        <span className="text-xs text-emerald-400 font-medium">✓ Pontos Fortes</span>
                        <ul className="mt-1.5 space-y-1.5">
                          {result.data.strengths.map((s, i) => (
                            <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                              <span className="text-emerald-500 mt-0.5">•</span>
                              <span>{s}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Improvements */}
                    {result.data.improvements?.length > 0 && (
                      <div>
                        <span className="text-xs text-amber-400 font-medium">↑ Sugestões de Melhoria</span>
                        <ul className="mt-1.5 space-y-1.5">
                          {result.data.improvements.map((s, i) => (
                            <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                              <span className="text-amber-500 mt-0.5">•</span>
                              <span>{s}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Risk Areas */}
                    {result.data.risk_areas?.length > 0 && (
                      <div>
                        <span className="text-xs text-red-400 font-medium">⚠ Áreas de Risco</span>
                        <ul className="mt-1.5 space-y-1.5">
                          {result.data.risk_areas.map((s, i) => (
                            <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                              <span className="text-red-500 mt-0.5">•</span>
                              <span>{s}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="w-full text-xs"
                      onClick={() => {
                        navigator.clipboard.writeText(JSON.stringify(result.data, null, 2));
                        toast.success('Copiado!');
                      }}
                    >
                      <Copy className="w-3 h-3 mr-1" />
                      Copiar Análise Completa
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}