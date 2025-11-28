import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

// Previews dos componentes
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import GlassCard from '@/components/ui/GlassCard';
import GlassBanner from '@/components/ui/GlassBanner';
import { Sparkles, Star, User, Package, Zap, Trophy, Coins, MessageCircle, Loader2, AlertCircle, Inbox } from 'lucide-react';

// Preview genérico de componente
export function ComponentPreview({ componentId, config, className }) {
  const PreviewComponent = PREVIEW_COMPONENTS[componentId];
  
  if (!PreviewComponent) {
    return (
      <div className={cn("p-4 bg-gray-800/50 rounded-lg text-center text-gray-500", className)}>
        Preview não disponível
      </div>
    );
  }
  
  return (
    <div className={cn("relative", className)}>
      <PreviewComponent config={config} />
    </div>
  );
}

// Previews específicos por componente
const PREVIEW_COMPONENTS = {
  JButton: ({ config }) => (
    <div className="flex flex-wrap gap-3">
      <JButton glow style={configToStyle(config)}>Primary</JButton>
      <JButton variant="secondary" style={configToStyle(config)}>Secondary</JButton>
      <JButton variant="ghost" style={configToStyle(config)}>Ghost</JButton>
      <JButton variant="outline" style={configToStyle(config)}>Outline</JButton>
    </div>
  ),
  
  JBadge: ({ config }) => (
    <div className="flex flex-wrap gap-2">
      <JBadge style={configToStyle(config)}>Default</JBadge>
      <JBadge variant="success"><Sparkles className="h-3 w-3 mr-1" />Success</JBadge>
      <JBadge variant="warning">Warning</JBadge>
      <JBadge variant="danger">Danger</JBadge>
      <JBadge variant="info">Info</JBadge>
    </div>
  ),
  
  JCard: ({ config }) => (
    <div 
      className="p-4 rounded-lg border backdrop-blur-sm"
      style={{
        background: config?.colors?.background || 'rgba(15,15,25,0.8)',
        borderColor: config?.colors?.border || 'rgba(255,255,255,0.08)',
        borderRadius: config?.borders?.radius || '0.75rem',
      }}
    >
      <h4 className="font-semibold text-white mb-2">Card Title</h4>
      <p className="text-sm text-gray-400">Card content goes here</p>
    </div>
  ),
  
  JInput: ({ config }) => (
    <div className="space-y-3">
      <input 
        type="text" 
        placeholder="Default input..."
        className="w-full px-3 py-2 rounded-lg border text-white"
        style={{
          background: config?.colors?.background || 'rgba(255,255,255,0.05)',
          borderColor: config?.colors?.border || 'rgba(255,255,255,0.08)',
        }}
      />
      <input 
        type="text" 
        placeholder="Focused state..."
        className="w-full px-3 py-2 rounded-lg border text-white ring-2 ring-purple-500/50"
        style={{
          background: config?.colors?.background || 'rgba(255,255,255,0.05)',
          borderColor: 'rgba(139,92,246,0.5)',
        }}
      />
    </div>
  ),
  
  JAvatar: ({ config }) => (
    <div className="flex items-center gap-3">
      {['sm', 'md', 'lg'].map((size, i) => (
        <div
          key={size}
          className={cn(
            "rounded-full flex items-center justify-center text-white font-bold",
            size === 'sm' && 'w-8 h-8 text-xs',
            size === 'md' && 'w-10 h-10 text-sm',
            size === 'lg' && 'w-14 h-14 text-lg',
          )}
          style={{
            background: config?.colors?.background || 'rgba(139,92,246,0.3)',
            border: `2px solid ${config?.colors?.border || 'rgba(139,92,246,0.5)'}`,
          }}
        >
          {['A', 'B', 'C'][i]}
        </div>
      ))}
    </div>
  ),
  
  GlassCard: ({ config }) => (
    <GlassCard 
      hover 
      className="max-w-xs"
      style={{
        background: config?.colors?.background,
        borderColor: config?.colors?.border,
      }}
    >
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-purple-500/20">
          <Sparkles className="h-5 w-5 text-purple-400" />
        </div>
        <div>
          <p className="font-semibold text-white">Glass Card</p>
          <p className="text-xs text-gray-400">With glassmorphism effect</p>
        </div>
      </div>
    </GlassCard>
  ),
  
  GlassBanner: ({ config }) => (
    <GlassBanner
      icon={Star}
      title="Glass Banner"
      subtitle="Banner component with icon and action"
      compact
    />
  ),
  
  PageShell: ({ config }) => (
    <div 
      className="p-4 rounded-lg border border-white/10"
      style={{ background: config?.colors?.background || '#050509' }}
    >
      <div className="text-xs text-gray-500 mb-2">PageShell Container</div>
      <div className="h-20 rounded bg-white/5 flex items-center justify-center text-gray-600">
        Page Content
      </div>
    </div>
  ),
  
  NFTStoreCard: ({ config }) => (
    <div 
      className="relative p-4 rounded-xl bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-white/10"
      style={{ boxShadow: `0 0 30px ${config?.colors?.glow || 'rgba(139,92,246,0.2)'}` }}
    >
      <div className="aspect-square bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg mb-3 flex items-center justify-center">
        <Sparkles className="h-8 w-8 text-white" />
      </div>
      <h4 className="font-bold text-white">NFT Card</h4>
      <p className="text-sm text-gray-400">Store display</p>
      <p className="text-lg font-bold text-purple-400 mt-2">250 JC</p>
    </div>
  ),
  
  BasicCard: ({ config }) => (
    <div 
      className="w-48 aspect-[3/4] rounded-2xl bg-gradient-to-br from-gray-800 to-gray-900 border border-white/10 p-3 flex flex-col"
      style={{ borderRadius: config?.borders?.radius || '20px' }}
    >
      <div className="flex-1 rounded-lg bg-gradient-to-br from-purple-500/30 to-blue-500/30 mb-2" />
      <p className="text-sm font-bold text-white">Basic NFT</p>
      <p className="text-xs text-gray-400">Template</p>
    </div>
  ),
  
  HolographicCard: ({ config }) => (
    <div 
      className="w-48 aspect-[3/4] rounded-2xl p-3 flex flex-col relative overflow-hidden"
      style={{ 
        background: `linear-gradient(135deg, hsl(${config?.colors?.primaryHue || 280}, 70%, 20%), hsl(${parseInt(config?.colors?.primaryHue || 280) + 60}, 70%, 20%))`,
      }}
    >
      <div 
        className="absolute inset-0 opacity-50"
        style={{
          background: `linear-gradient(45deg, transparent 30%, rgba(255,255,255,0.2) 50%, transparent 70%)`,
        }}
      />
      <div className="flex-1 rounded-lg bg-white/10 mb-2 relative z-10" />
      <p className="text-sm font-bold text-white relative z-10">Holographic</p>
      <p className="text-xs text-white/60 relative z-10">Template</p>
    </div>
  ),
  
  PremiumCard: ({ config }) => {
    const metalColors = {
      gold: ['#FFD700', '#B8860B'],
      silver: ['#C0C0C0', '#808080'],
      bronze: ['#CD7F32', '#8B4513'],
      platinum: ['#E5E4E2', '#A9A9A9'],
    };
    const [c1, c2] = metalColors[config?.colors?.metalType] || metalColors.gold;
    return (
      <div 
        className="w-48 aspect-[3/4] rounded-2xl p-1 flex flex-col"
        style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}
      >
        <div className="flex-1 rounded-xl bg-gray-900 p-3 flex flex-col">
          <div className="flex-1 rounded-lg bg-gradient-to-br from-amber-500/20 to-yellow-500/20 mb-2 flex items-center justify-center">
            <span style={{ color: c1 }} className="text-3xl">♛</span>
          </div>
          <p className="text-sm font-bold text-white">Premium</p>
          <p className="text-xs" style={{ color: c1 }}>Template</p>
        </div>
      </div>
    );
  },
  
  BadgeCard: ({ config }) => (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/10">
      <div className="p-2 rounded-full" style={{ background: `${config?.colors?.accent || '#10B981'}30` }}>
        <Trophy className="h-5 w-5" style={{ color: config?.colors?.accent || '#10B981' }} />
      </div>
      <div>
        <p className="font-semibold text-white">First Purchase</p>
        <p className="text-xs text-gray-400">Achievement unlocked</p>
      </div>
    </div>
  ),
  
  ChallengeCard: ({ config }) => (
    <div className="p-3 rounded-lg bg-white/5 border border-white/10">
      <div className="flex items-center justify-between mb-2">
        <p className="font-semibold text-white">Daily Quest</p>
        <span className="text-xs text-purple-400">50 XP</span>
      </div>
      <p className="text-xs text-gray-400 mb-2">Complete 3 purchases</p>
      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
        <div 
          className="h-full rounded-full"
          style={{ 
            width: '66%', 
            background: config?.colors?.progress || '#8B5CF6' 
          }}
        />
      </div>
      <p className="text-xs text-gray-500 mt-1">2/3 completed</p>
    </div>
  ),
  
  LeaderboardWidget: ({ config }) => (
    <div className="space-y-2">
      {[
        { rank: 1, name: 'Player1', score: 1250, color: config?.colors?.first || '#FFD700' },
        { rank: 2, name: 'Player2', score: 980, color: config?.colors?.second || '#C0C0C0' },
        { rank: 3, name: 'Player3', score: 750, color: config?.colors?.third || '#CD7F32' },
      ].map(p => (
        <div key={p.rank} className="flex items-center gap-2 p-2 rounded-lg bg-white/5">
          <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: `${p.color}30`, color: p.color }}>
            {p.rank}
          </span>
          <span className="flex-1 text-sm text-white">{p.name}</span>
          <span className="text-sm font-bold" style={{ color: p.color }}>{p.score}</span>
        </div>
      ))}
    </div>
  ),
  
  UserSeal: ({ config }) => (
    <div className="flex items-center gap-4">
      {[1, 5, 10].map(level => (
        <div 
          key={level}
          className="relative w-12 h-12 rounded-full flex items-center justify-center"
          style={{
            background: `linear-gradient(135deg, rgba(139,92,246,${0.1 * level}), rgba(59,130,246,${0.1 * level}))`,
            boxShadow: `0 0 ${level * 3}px ${config?.colors?.glow || 'rgba(139,92,246,0.4)'}`,
          }}
        >
          <span className="text-white font-bold">{level}</span>
        </div>
      ))}
    </div>
  ),
  
  CoinBalanceCard: ({ config }) => (
    <div 
      className="p-4 rounded-xl border border-white/10"
      style={{ 
        background: `linear-gradient(135deg, ${config?.colors?.accent || '#10B981'}15, transparent)`,
        boxShadow: `0 0 30px ${config?.colors?.glow || 'rgba(16,185,129,0.2)'}`,
      }}
    >
      <div className="flex items-center gap-3">
        <Coins className="h-8 w-8" style={{ color: config?.colors?.accent || '#10B981' }} />
        <div>
          <p className="text-xs text-gray-400">Balance</p>
          <p className="text-2xl font-bold" style={{ color: config?.colors?.accent || '#10B981' }}>1,250 JC</p>
        </div>
      </div>
    </div>
  ),
  
  TransactionList: ({ config }) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between p-2 rounded bg-white/5">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center">
            <span className="text-xs" style={{ color: config?.colors?.earn || '#10B981' }}>+</span>
          </div>
          <span className="text-sm text-white">Airdrop Reward</span>
        </div>
        <span className="font-bold" style={{ color: config?.colors?.earn || '#10B981' }}>+50 JC</span>
      </div>
      <div className="flex items-center justify-between p-2 rounded bg-white/5">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-red-500/20 flex items-center justify-center">
            <span className="text-xs" style={{ color: config?.colors?.spend || '#EF4444' }}>-</span>
          </div>
          <span className="text-sm text-white">NFT Purchase</span>
        </div>
        <span className="font-bold" style={{ color: config?.colors?.spend || '#EF4444' }}>-120 JC</span>
      </div>
    </div>
  ),
  
  PostCard: ({ config }) => (
    <div 
      className="p-3 rounded-lg"
      style={{
        background: config?.colors?.background || 'rgba(15,15,25,0.8)',
        border: `1px solid ${config?.colors?.border || 'rgba(255,255,255,0.08)'}`,
      }}
    >
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 rounded-full bg-purple-500/30" />
        <div>
          <p className="text-sm font-semibold text-white">Username</p>
          <p className="text-xs text-gray-500">2h ago</p>
        </div>
      </div>
      <p className="text-sm text-gray-300">This is a community post example...</p>
    </div>
  ),
  
  ActivityCard: ({ config }) => (
    <div className="flex items-center gap-3 p-2 rounded-lg bg-white/5">
      <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
        <Zap className="h-4 w-4 text-blue-400" />
      </div>
      <div className="flex-1">
        <p className="text-sm text-white"><span className="font-semibold">User</span> completed a challenge</p>
        <p className="text-xs text-gray-500">5 min ago</p>
      </div>
    </div>
  ),
  
  LoadingState: ({ config }) => (
    <div className="flex flex-col items-center gap-3 p-6">
      <Loader2 
        className="h-8 w-8 animate-spin" 
        style={{ color: config?.colors?.spinner || '#8B5CF6' }} 
      />
      <p className="text-sm text-gray-400">Loading...</p>
    </div>
  ),
  
  EmptyState: ({ config }) => (
    <div className="flex flex-col items-center gap-3 p-6 text-center">
      <Inbox 
        className="h-10 w-10" 
        style={{ color: config?.colors?.icon || '#52525b' }} 
      />
      <p className="text-sm text-gray-400">No items found</p>
    </div>
  ),
  
  ErrorState: ({ config }) => (
    <div className="flex flex-col items-center gap-3 p-6 text-center">
      <AlertCircle 
        className="h-10 w-10" 
        style={{ color: config?.colors?.icon || '#EF4444' }} 
      />
      <p className="text-sm text-gray-400">Something went wrong</p>
    </div>
  ),
};

// Helper para converter config em style object
function configToStyle(config) {
  if (!config) return {};
  const style = {};
  
  if (config.colors?.primary) style['--primary'] = config.colors.primary;
  if (config.colors?.background) style.background = config.colors.background;
  if (config.colors?.text) style.color = config.colors.text;
  if (config.borders?.radius) style.borderRadius = config.borders.radius;
  
  return style;
}

export default ComponentPreview;