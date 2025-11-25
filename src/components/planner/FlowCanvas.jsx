import React, { useState, useCallback } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Panel
} from 'reactflow';
import 'reactflow/dist/style.css';
import { toast } from "sonner";
import { 
  Play, Save, Plus, Zap, Calendar, Bot, 
  Trash2, Copy, Settings
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";

// Custom Node Components
const ActionNode = ({ data, selected }) => (
  <div className={cn(
    "px-4 py-3 rounded-xl border-2 min-w-[180px]",
    "bg-gradient-to-br from-emerald-900/80 to-emerald-950/80",
    "backdrop-blur-sm",
    selected ? "border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]" : "border-emerald-500/30"
  )}>
    <div className="flex items-center gap-2 mb-2">
      <div className="p-1.5 rounded-lg bg-emerald-500/20">
        <Zap className="w-4 h-4 text-emerald-400" />
      </div>
      <span className="text-xs font-medium text-emerald-400">Action</span>
    </div>
    <p className="font-semibold text-white text-sm">{data.label}</p>
    {data.description && (
      <p className="text-xs text-emerald-200/70 mt-1">{data.description}</p>
    )}
  </div>
);

const LLMNode = ({ data, selected }) => (
  <div className={cn(
    "px-4 py-3 rounded-xl border-2 min-w-[180px]",
    "bg-gradient-to-br from-violet-900/80 to-violet-950/80",
    "backdrop-blur-sm",
    selected ? "border-violet-400 shadow-[0_0_20px_rgba(139,92,246,0.3)]" : "border-violet-500/30"
  )}>
    <div className="flex items-center gap-2 mb-2">
      <div className="p-1.5 rounded-lg bg-violet-500/20">
        <Bot className="w-4 h-4 text-violet-400" />
      </div>
      <span className="text-xs font-medium text-violet-400">LLM</span>
    </div>
    <p className="font-semibold text-white text-sm">{data.label}</p>
    {data.llmPromptTemplate && (
      <p className="text-xs text-violet-200/70 mt-1 line-clamp-2">{data.llmPromptTemplate}</p>
    )}
    {data.llmTargetChannel && (
      <JBadge variant="secondary" size="sm" className="mt-2">
        → {data.llmTargetChannel}
      </JBadge>
    )}
  </div>
);

const EventNode = ({ data, selected }) => (
  <div className={cn(
    "px-4 py-3 rounded-xl border-2 min-w-[180px]",
    "bg-gradient-to-br from-amber-900/80 to-amber-950/80",
    "backdrop-blur-sm",
    selected ? "border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.3)]" : "border-amber-500/30"
  )}>
    <div className="flex items-center gap-2 mb-2">
      <div className="p-1.5 rounded-lg bg-amber-500/20">
        <Calendar className="w-4 h-4 text-amber-400" />
      </div>
      <span className="text-xs font-medium text-amber-400">Event</span>
    </div>
    <p className="font-semibold text-white text-sm">{data.label}</p>
    {data.date && (
      <p className="text-xs text-amber-200/70 mt-1">{data.date}</p>
    )}
  </div>
);

const nodeTypes = {
  action: ActionNode,
  llm: LLMNode,
  event: EventNode
};

const initialNodes = [
  {
    id: '1',
    type: 'event',
    position: { x: 50, y: 100 },
    data: { label: 'Campaign Start', date: 'Jan 15, 2025' }
  },
  {
    id: '2',
    type: 'llm',
    position: { x: 300, y: 50 },
    data: { 
      label: 'Generate Promo Copy', 
      llmPromptTemplate: 'Create promotional text for {{campaign_name}}',
      llmTargetChannel: 'Twitter'
    }
  },
  {
    id: '3',
    type: 'action',
    position: { x: 300, y: 180 },
    data: { label: 'Schedule Posts', description: 'Queue social media posts' }
  },
  {
    id: '4',
    type: 'action',
    position: { x: 550, y: 100 },
    data: { label: 'NFT Drop', description: 'Launch JestToken collection' }
  }
];

const initialEdges = [
  { id: 'e1-2', source: '1', target: '2', animated: true, style: { stroke: '#8B5CF6' } },
  { id: 'e1-3', source: '1', target: '3', style: { stroke: '#10B981' } },
  { id: 'e2-4', source: '2', target: '4', style: { stroke: '#8B5CF6' } },
  { id: 'e3-4', source: '3', target: '4', style: { stroke: '#10B981' } }
];

export default function FlowCanvas({ 
  flow,
  onSave,
  readOnly = false 
}) {
  const [nodes, setNodes, onNodesChange] = useNodesState(flow?.nodes || initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(flow?.edges || initialEdges);
  const [selectedNode, setSelectedNode] = useState(null);

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    [setEdges]
  );

  const addNode = (type) => {
    const newNode = {
      id: `node-${Date.now()}`,
      type,
      position: { x: 250, y: 150 + nodes.length * 50 },
      data: { 
        label: type === 'action' ? 'New Action' : type === 'llm' ? 'AI Task' : 'Milestone',
        ...(type === 'llm' && { llmPromptTemplate: '', llmTargetChannel: '' })
      }
    };
    setNodes((nds) => [...nds, newNode]);
  };

  const handleRunFlow = () => {
    const flowData = {
      nodes: nodes.map(n => ({
        id: n.id,
        type: n.type,
        data: n.data,
        position: n.position
      })),
      edges: edges.map(e => ({
        id: e.id,
        source: e.source,
        target: e.target
      }))
    };
    
    console.log("=== FLOW EXECUTION (STUB) ===");
    console.log(JSON.stringify(flowData, null, 2));
    
    // Show visible feedback
    toast.success(
      <div>
        <p className="font-semibold">Flow Ready for Execution</p>
        <p className="text-sm text-gray-400">
          {nodes.length} nodes, {edges.length} connections
        </p>
        <p className="text-xs text-gray-500 mt-1">
          JSON logged to console - LLM integration pending
        </p>
      </div>,
      { duration: 5000 }
    );
  };

  const handleSave = () => {
    if (onSave) {
      onSave({ nodes, edges });
    } else {
      toast.success("Flow saved (stub)");
    }
  };

  return (
    <div className="h-[600px] rounded-xl overflow-hidden border border-borderSubtle bg-gray-950">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={readOnly ? undefined : onNodesChange}
        onEdgesChange={readOnly ? undefined : onEdgesChange}
        onConnect={readOnly ? undefined : onConnect}
        nodeTypes={nodeTypes}
        fitView
        className="bg-gray-950"
      >
        <Background color="#333" gap={20} size={1} />
        <Controls className="bg-surface border-borderSubtle" />
        <MiniMap 
          nodeColor={(n) => {
            if (n.type === 'action') return '#10B981';
            if (n.type === 'llm') return '#8B5CF6';
            if (n.type === 'event') return '#F59E0B';
            return '#666';
          }}
          className="bg-surface border-borderSubtle"
        />
        
        {!readOnly && (
          <Panel position="top-left" className="flex gap-2">
            <JButton variant="secondary" size="sm" onClick={() => addNode('action')}>
              <Zap className="w-4 h-4 mr-1 text-emerald-400" />
              Action
            </JButton>
            <JButton variant="secondary" size="sm" onClick={() => addNode('llm')}>
              <Bot className="w-4 h-4 mr-1 text-violet-400" />
              LLM
            </JButton>
            <JButton variant="secondary" size="sm" onClick={() => addNode('event')}>
              <Calendar className="w-4 h-4 mr-1 text-amber-400" />
              Event
            </JButton>
          </Panel>
        )}
        
        <Panel position="top-right" className="flex gap-2">
          <JButton variant="outline" size="sm" onClick={handleSave}>
            <Save className="w-4 h-4 mr-1" />
            Save
          </JButton>
          <JButton size="sm" onClick={handleRunFlow} glow>
            <Play className="w-4 h-4 mr-1" />
            Run Flow
          </JButton>
        </Panel>
      </ReactFlow>
    </div>
  );
}