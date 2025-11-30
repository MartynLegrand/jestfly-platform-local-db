import React, { useState } from 'react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { 
  FileText, Image, Package, Sparkles, Gift, Users, Calendar,
  Mail, Bell, GitBranch, Clock, Code, Zap, CheckCircle, XCircle,
  Download, Copy, ExternalLink, Eye, Bookmark
} from 'lucide-react';
import { cn } from "@/lib/utils";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { toast } from "sonner";

/**
 * OutputRenderer - Renderiza o output de nodes de forma visual
 * Cada tipo de node tem sua própria visualização
 */
export default function OutputRenderer({ 
  nodeType, 
  output, 
  nodeData,
  showActions = true,
  compact = false 
}) {
  if (!output) return <EmptyOutput />;

  const renderers = {
    // AI/LLM outputs
    llm: TextOutput,
    analyzer: TextOutput,
    summarizer: TextOutput,
    translator: TranslatorOutput,
    image_gen: ImageOutput,
    
    // Entity outputs
    note: NoteOutput,
    store_item: StoreItemOutput,
    nft: NFTOutput,
    airdrop: AirdropOutput,
    community_post: PostOutput,
    booking: BookingOutput,
    
    // Communication outputs
    email: EmailOutput,
    user_notify: NotificationOutput,
    user_reward: RewardOutput,
    
    // Logic outputs
    condition: ConditionOutput,
    delay: DelayOutput,
    transform: DataOutput,
    code: DataOutput,
    log: LogOutput,
    
    // Default
    default: GenericOutput
  };

  const Renderer = renderers[nodeType] || renderers.default;
  return <Renderer output={output} nodeData={nodeData} showActions={showActions} compact={compact} />;
}

// Empty state
function EmptyOutput() {
  return (
    <div className="text-center py-8 text-gray-500">
      <Zap className="w-8 h-8 mx-auto mb-2 opacity-50" />
      <p className="text-sm">Nenhum resultado ainda</p>
      <p className="text-xs mt-1">Execute o fluxo para ver os resultados</p>
    </div>
  );
}

// Text output (LLM, Analyzer, Summarizer)
function TextOutput({ output, showActions, compact }) {
  const text = output?.text || output?.value || (typeof output === 'string' ? output : JSON.stringify(output));
  
  const copyText = () => {
    navigator.clipboard.writeText(text);
    toast.success('Texto copiado!');
  };

  return (
    <div className={cn("space-y-3", compact && "space-y-2")}>
      <div className="flex items-center gap-2 text-emerald-400">
        <FileText className="w-4 h-4" />
        <span className="text-sm font-medium">Texto Gerado</span>
      </div>
      
      <div className={cn(
        "bg-gray-800/50 rounded-xl p-4 border border-gray-700",
        compact && "p-3"
      )}>
        <ReactMarkdown className="prose prose-sm prose-invert max-w-none">
          {text}
        </ReactMarkdown>
      </div>

      {showActions && (
        <div className="flex gap-2">
          <JButton variant="ghost" size="sm" onClick={copyText}>
            <Copy className="w-3.5 h-3.5 mr-1.5" /> Copiar
          </JButton>
        </div>
      )}
    </div>
  );
}

// Translator output
function TranslatorOutput({ output, showActions }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-blue-400">
        <FileText className="w-4 h-4" />
        <span className="text-sm font-medium">Tradução</span>
      </div>
      
      <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
        <p className="text-gray-300">{output?.translated || output?.text}</p>
      </div>
    </div>
  );
}

// Image output
function ImageOutput({ output, showActions }) {
  const imageUrl = output?.url || output?.image_url;
  
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-purple-400">
        <Image className="w-4 h-4" />
        <span className="text-sm font-medium">Imagem Gerada</span>
      </div>
      
      {imageUrl ? (
        <>
          <div className="relative rounded-xl overflow-hidden border border-gray-700">
            <img 
              src={imageUrl} 
              alt="Generated" 
              className="w-full h-auto max-h-96 object-contain bg-gray-900"
            />
          </div>
          
          {showActions && (
            <div className="flex gap-2">
              <JButton variant="ghost" size="sm" onClick={() => window.open(imageUrl, '_blank')}>
                <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Abrir
              </JButton>
              <JButton variant="ghost" size="sm" asChild>
                <a href={imageUrl} download>
                  <Download className="w-3.5 h-3.5 mr-1.5" /> Download
                </a>
              </JButton>
            </div>
          )}
        </>
      ) : (
        <div className="bg-gray-800/50 rounded-xl p-8 border border-gray-700 text-center text-gray-500">
          <Image className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Imagem não disponível</p>
        </div>
      )}
    </div>
  );
}

// Note output
function NoteOutput({ output, showActions }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-amber-400">
        <FileText className="w-4 h-4" />
        <span className="text-sm font-medium">Nota Criada</span>
        <JBadge variant="success" size="sm">Salva</JBadge>
      </div>
      
      <GlassCard padding="default">
        <h4 className="font-medium text-white mb-2">{output?.title || 'Nota'}</h4>
        <p className="text-sm text-gray-400">ID: {output?.note_id}</p>
      </GlassCard>
    </div>
  );
}

// Store Item output
function StoreItemOutput({ output, nodeData }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-pink-400">
        <Package className="w-4 h-4" />
        <span className="text-sm font-medium">Produto Criado</span>
        <JBadge variant="warning" size="sm">Rascunho</JBadge>
      </div>
      
      <GlassCard padding="default">
        <div className="flex gap-4">
          {nodeData?.image_url && (
            <img src={nodeData.image_url} alt="" className="w-20 h-20 rounded-lg object-cover" />
          )}
          <div>
            <h4 className="font-medium text-white">{nodeData?.title || 'Novo Produto'}</h4>
            <p className="text-sm text-gray-400 mt-1">{nodeData?.description?.slice(0, 100)}...</p>
            <p className="text-lg font-bold text-primary mt-2">{nodeData?.price || 0} JC</p>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

// NFT output
function NFTOutput({ output, nodeData }) {
  const rarityColors = {
    common: 'bg-gray-500',
    uncommon: 'bg-green-500',
    rare: 'bg-blue-500',
    epic: 'bg-purple-500',
    legendary: 'bg-amber-500'
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-violet-400">
        <Sparkles className="w-4 h-4" />
        <span className="text-sm font-medium">NFT Criado</span>
      </div>
      
      <GlassCard padding="default" className="relative overflow-hidden">
        <div className={cn(
          "absolute top-0 right-0 px-3 py-1 text-xs font-bold text-white rounded-bl-lg",
          rarityColors[nodeData?.rarity || 'common']
        )}>
          {nodeData?.rarity?.toUpperCase() || 'COMMON'}
        </div>
        
        {nodeData?.image_url && (
          <img src={nodeData.image_url} alt="" className="w-full h-40 object-cover rounded-lg mb-3" />
        )}
        
        <h4 className="font-medium text-white">{nodeData?.title || 'Novo NFT'}</h4>
        <div className="flex items-center gap-2 mt-2 text-sm text-gray-400">
          <span>Edições: {nodeData?.total_editions || 1}</span>
          <span>•</span>
          <span>{nodeData?.price || 0} JC</span>
        </div>
      </GlassCard>
    </div>
  );
}

// Airdrop output
function AirdropOutput({ output, nodeData }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-cyan-400">
        <Gift className="w-4 h-4" />
        <span className="text-sm font-medium">Campanha de Airdrop</span>
        <JBadge variant="info" size="sm">Rascunho</JBadge>
      </div>
      
      <GlassCard padding="default">
        <h4 className="font-medium text-white">{nodeData?.title || 'Nova Campanha'}</h4>
        <div className="grid grid-cols-2 gap-4 mt-3">
          <div className="bg-gray-800/50 rounded-lg p-3 text-center">
            <p className="text-2xl font-bold text-cyan-400">{nodeData?.reward_amount || 0}</p>
            <p className="text-xs text-gray-500">{nodeData?.reward_type || 'JestCoin'}</p>
          </div>
          <div className="bg-gray-800/50 rounded-lg p-3 text-center">
            <p className="text-2xl font-bold text-white">{nodeData?.max_claims || 100}</p>
            <p className="text-xs text-gray-500">Máx. Claims</p>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

// Post output
function PostOutput({ output, nodeData }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-indigo-400">
        <Users className="w-4 h-4" />
        <span className="text-sm font-medium">Post na Comunidade</span>
        <JBadge variant="success" size="sm">Publicado</JBadge>
      </div>
      
      <GlassCard padding="default">
        <p className="text-gray-300 text-sm">{nodeData?.content}</p>
        <div className="flex items-center gap-2 mt-3 text-xs text-gray-500">
          <span>Tipo: {nodeData?.post_type || 'general'}</span>
        </div>
      </GlassCard>
    </div>
  );
}

// Booking output
function BookingOutput({ output, nodeData }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-emerald-400">
        <Calendar className="w-4 h-4" />
        <span className="text-sm font-medium">Reserva Criada</span>
        <JBadge variant="warning" size="sm">Pendente</JBadge>
      </div>
      
      <GlassCard padding="default">
        <h4 className="font-medium text-white">{nodeData?.title || 'Nova Reserva'}</h4>
        <div className="flex items-center gap-4 mt-3 text-sm text-gray-400">
          <span className="flex items-center gap-1">
            <Calendar className="w-4 h-4" />
            {nodeData?.date || 'A definir'}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            {nodeData?.time_slot || '--:--'}
          </span>
        </div>
      </GlassCard>
    </div>
  );
}

// Email output
function EmailOutput({ output }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-blue-400">
        <Mail className="w-4 h-4" />
        <span className="text-sm font-medium">Email Enviado</span>
        {output?.sent && <JBadge variant="success" size="sm">Enviado</JBadge>}
      </div>
      
      <GlassCard padding="default">
        <p className="text-sm text-gray-400">Para: <span className="text-white">{output?.to}</span></p>
      </GlassCard>
    </div>
  );
}

// Notification output
function NotificationOutput({ output }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-amber-400">
        <Bell className="w-4 h-4" />
        <span className="text-sm font-medium">Notificação Enviada</span>
        {output?.notified && <JBadge variant="success" size="sm">Enviada</JBadge>}
      </div>
    </div>
  );
}

// Reward output
function RewardOutput({ output }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-yellow-400">
        <Sparkles className="w-4 h-4" />
        <span className="text-sm font-medium">Recompensa Concedida</span>
        {output?.rewarded && <JBadge variant="success" size="sm">Concedida</JBadge>}
      </div>
      
      <GlassCard padding="default">
        <p className="text-2xl font-bold text-yellow-400 text-center">
          +{output?.amount || 0} JC
        </p>
      </GlassCard>
    </div>
  );
}

// Condition output
function ConditionOutput({ output }) {
  const result = output?.result;
  
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-orange-400">
        <GitBranch className="w-4 h-4" />
        <span className="text-sm font-medium">Resultado da Condição</span>
      </div>
      
      <div className={cn(
        "flex items-center gap-3 p-4 rounded-xl border",
        result ? "bg-emerald-500/10 border-emerald-500/30" : "bg-red-500/10 border-red-500/30"
      )}>
        {result ? (
          <CheckCircle className="w-6 h-6 text-emerald-400" />
        ) : (
          <XCircle className="w-6 h-6 text-red-400" />
        )}
        <div>
          <p className={cn("font-medium", result ? "text-emerald-300" : "text-red-300")}>
            {result ? 'Verdadeiro' : 'Falso'}
          </p>
          <p className="text-xs text-gray-500 mt-0.5 font-mono">{output?.condition}</p>
        </div>
      </div>
    </div>
  );
}

// Delay output
function DelayOutput({ output }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-gray-400">
        <Clock className="w-4 h-4" />
        <span className="text-sm font-medium">Aguardou</span>
      </div>
      
      <GlassCard padding="default">
        <p className="text-center">
          <span className="text-2xl font-bold text-white">{output?.delayed || 0}</span>
          <span className="text-gray-400 ml-2">{output?.unit || 'segundos'}</span>
        </p>
      </GlassCard>
    </div>
  );
}

// Data/Transform output
function DataOutput({ output, compact }) {
  const [expanded, setExpanded] = useState(false);
  const json = JSON.stringify(output, null, 2);
  
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-cyan-400">
          <Code className="w-4 h-4" />
          <span className="text-sm font-medium">Dados</span>
        </div>
        <button 
          onClick={() => setExpanded(!expanded)}
          className="text-xs text-gray-500 hover:text-white"
        >
          {expanded ? 'Minimizar' : 'Expandir'}
        </button>
      </div>
      
      <pre className={cn(
        "bg-gray-900 rounded-xl p-4 border border-gray-800 text-xs font-mono text-gray-300 overflow-auto",
        !expanded && "max-h-32"
      )}>
        {json}
      </pre>
    </div>
  );
}

// Log output
function LogOutput({ output }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-gray-400">
        <FileText className="w-4 h-4" />
        <span className="text-sm font-medium">Log</span>
      </div>
      
      <div className="bg-gray-900 rounded-lg p-3 font-mono text-sm text-gray-300">
        {output?.logged}
      </div>
    </div>
  );
}

// Generic output
function GenericOutput({ output }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-gray-400">
        <Zap className="w-4 h-4" />
        <span className="text-sm font-medium">Resultado</span>
      </div>
      
      <pre className="bg-gray-900 rounded-xl p-4 border border-gray-800 text-xs font-mono text-gray-300 overflow-auto max-h-48">
        {JSON.stringify(output, null, 2)}
      </pre>
    </div>
  );
}