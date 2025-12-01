import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
  ChevronDown, ChevronUp, Trash2, Eye, EyeOff, 
  GripVertical, Settings, Image, Type, Grid, 
  BarChart3, Megaphone, Palette, Link as LinkIcon,
  Plus, X, Sparkles
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import NFTPickerModal from './NFTPickerModal';

const SECTION_ICONS = {
  hero: Image,
  card_grid: Grid,
  text_block: Type,
  banner: Image,
  cta: Megaphone,
  stats: BarChart3
};

const SECTION_LABELS = {
  hero: 'Hero Banner',
  card_grid: 'Grid de Cards',
  text_block: 'Bloco de Texto',
  banner: 'Banner Visual',
  cta: 'Call to Action',
  stats: 'Estatísticas'
};

export default function PublicPageSectionEditor({
  section,
  index,
  totalSections,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown
}) {
  const [showNFTPicker, setShowNFTPicker] = useState(false);
  const [nftPickerTarget, setNftPickerTarget] = useState(null);

  const Icon = SECTION_ICONS[section.type] || Settings;

  const handleConfigChange = (key, value) => {
    onUpdate({
      config: { ...section.config, [key]: value }
    });
  };

  const handleNFTSelect = (nft) => {
    if (nftPickerTarget) {
      handleConfigChange(nftPickerTarget, nft.id);
    }
    setShowNFTPicker(false);
    setNftPickerTarget(null);
  };

  const openNFTPicker = (targetField) => {
    setNftPickerTarget(targetField);
    setShowNFTPicker(true);
  };

  return (
    <>
      <GlassCard className={cn(
        "transition-all",
        isSelected && "ring-2 ring-purple-500/50"
      )}>
        {/* Header */}
        <div 
          className="flex items-center gap-3 p-4 cursor-pointer"
          onClick={onSelect}
        >
          <GripVertical className="h-4 w-4 text-gray-600 cursor-grab" />
          
          <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
            <Icon className="h-4 w-4 text-purple-400" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-white">{SECTION_LABELS[section.type]}</span>
              <JBadge variant="secondary" size="sm">#{index + 1}</JBadge>
            </div>
            {section.config?.title && (
              <p className="text-xs text-gray-500 truncate">{section.config.title}</p>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={(e) => { e.stopPropagation(); onUpdate({ is_visible: !section.is_visible }); }}
              className="p-1.5 rounded hover:bg-white/10 transition-colors"
            >
              {section.is_visible ? (
                <Eye className="h-4 w-4 text-gray-400" />
              ) : (
                <EyeOff className="h-4 w-4 text-gray-600" />
              )}
            </button>
            
            <button
              onClick={(e) => { e.stopPropagation(); onMoveUp(); }}
              disabled={index === 0}
              className="p-1.5 rounded hover:bg-white/10 transition-colors disabled:opacity-30"
            >
              <ChevronUp className="h-4 w-4 text-gray-400" />
            </button>
            
            <button
              onClick={(e) => { e.stopPropagation(); onMoveDown(); }}
              disabled={index === totalSections - 1}
              className="p-1.5 rounded hover:bg-white/10 transition-colors disabled:opacity-30"
            >
              <ChevronDown className="h-4 w-4 text-gray-400" />
            </button>
            
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="p-1.5 rounded hover:bg-red-500/20 transition-colors"
            >
              <Trash2 className="h-4 w-4 text-red-400" />
            </button>
          </div>
        </div>

        {/* Expanded Editor */}
        <AnimatePresence>
          {isSelected && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 pt-0 border-t border-white/5 space-y-4">
                {/* Section-specific editors */}
                {section.type === 'hero' && (
                  <HeroEditor 
                    config={section.config} 
                    onChange={handleConfigChange}
                    onOpenNFTPicker={openNFTPicker}
                  />
                )}
                
                {section.type === 'card_grid' && (
                  <CardGridEditor 
                    config={section.config} 
                    onChange={handleConfigChange}
                    onOpenNFTPicker={openNFTPicker}
                  />
                )}
                
                {section.type === 'text_block' && (
                  <TextBlockEditor 
                    config={section.config} 
                    onChange={handleConfigChange}
                  />
                )}
                
                {section.type === 'banner' && (
                  <BannerEditor 
                    config={section.config} 
                    onChange={handleConfigChange}
                    onOpenNFTPicker={openNFTPicker}
                  />
                )}
                
                {section.type === 'cta' && (
                  <CTAEditor 
                    config={section.config} 
                    onChange={handleConfigChange}
                    onOpenNFTPicker={openNFTPicker}
                  />
                )}
                
                {section.type === 'stats' && (
                  <StatsEditor 
                    config={section.config} 
                    onChange={handleConfigChange}
                  />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>

      {/* NFT Picker Modal */}
      {showNFTPicker && (
        <NFTPickerModal
          onSelect={handleNFTSelect}
          onClose={() => setShowNFTPicker(false)}
        />
      )}
    </>
  );
}

// Hero Editor
function HeroEditor({ config, onChange, onOpenNFTPicker }) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Badge</label>
        <Input
          value={config.badge_text || ''}
          onChange={(e) => onChange('badge_text', e.target.value)}
          placeholder="Ex: Novo"
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Título Principal</label>
        <Input
          value={config.headline || ''}
          onChange={(e) => onChange('headline', e.target.value)}
          placeholder="Título do hero"
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Destaque do Título</label>
        <Input
          value={config.headline_highlight || ''}
          onChange={(e) => onChange('headline_highlight', e.target.value)}
          placeholder="Texto em destaque"
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Subtítulo</label>
        <Input
          value={config.subtitle || ''}
          onChange={(e) => onChange('subtitle', e.target.value)}
          placeholder="Descrição"
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Texto do CTA</label>
        <Input
          value={config.cta_text || ''}
          onChange={(e) => onChange('cta_text', e.target.value)}
          placeholder="Botão principal"
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Link do CTA</label>
        <Input
          value={config.cta_link || ''}
          onChange={(e) => onChange('cta_link', e.target.value)}
          placeholder="Nome da página ou URL"
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Tipo de Background</label>
        <Select value={config.background_type || 'gradient'} onValueChange={(v) => onChange('background_type', v)}>
          <SelectTrigger className="bg-white/5 border-white/10 text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="gradient">Gradiente</SelectItem>
            <SelectItem value="image">Imagem</SelectItem>
            <SelectItem value="video">Vídeo</SelectItem>
            <SelectItem value="nft">NFT</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {config.background_type === 'image' && (
        <div>
          <label className="text-xs text-gray-500 mb-1 block">URL da Imagem</label>
          <Input
            value={config.background_url || ''}
            onChange={(e) => onChange('background_url', e.target.value)}
            placeholder="https://..."
            className="bg-white/5 border-white/10 text-white"
          />
        </div>
      )}
      {config.background_type === 'nft' && (
        <div>
          <label className="text-xs text-gray-500 mb-1 block">NFT de Fundo</label>
          <JButton variant="secondary" size="sm" onClick={() => onOpenNFTPicker('background_nft_id')}>
            <Sparkles className="h-4 w-4 mr-1" />
            {config.background_nft_id ? 'Trocar NFT' : 'Selecionar NFT'}
          </JButton>
        </div>
      )}
    </div>
  );
}

// Card Grid Editor
function CardGridEditor({ config, onChange, onOpenNFTPicker }) {
  const addStaticCard = () => {
    const cards = config.static_cards || [];
    onChange('static_cards', [...cards, {
      id: `card-${Date.now()}`,
      title: 'Novo Card',
      description: 'Descrição do card'
    }]);
  };

  const updateCard = (index, field, value) => {
    const cards = [...(config.static_cards || [])];
    cards[index] = { ...cards[index], [field]: value };
    onChange('static_cards', cards);
  };

  const removeCard = (index) => {
    const cards = [...(config.static_cards || [])];
    cards.splice(index, 1);
    onChange('static_cards', cards);
  };

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-3 gap-4">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Título</label>
          <Input
            value={config.title || ''}
            onChange={(e) => onChange('title', e.target.value)}
            className="bg-white/5 border-white/10 text-white"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Colunas</label>
          <Select value={String(config.columns || 3)} onValueChange={(v) => onChange('columns', parseInt(v))}>
            <SelectTrigger className="bg-white/5 border-white/10 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5, 6].map(n => (
                <SelectItem key={n} value={String(n)}>{n} colunas</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Fonte dos Cards</label>
          <Select value={config.source_type || 'static'} onValueChange={(v) => onChange('source_type', v)}>
            <SelectTrigger className="bg-white/5 border-white/10 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="static">Cards Manuais</SelectItem>
              <SelectItem value="nft_collection">Coleção NFT</SelectItem>
              <SelectItem value="store_items">Itens da Loja</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {config.source_type === 'static' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs text-gray-500">Cards</label>
            <JButton variant="ghost" size="sm" onClick={addStaticCard}>
              <Plus className="h-4 w-4 mr-1" /> Adicionar Card
            </JButton>
          </div>
          {(config.static_cards || []).map((card, idx) => (
            <div key={card.id} className="flex gap-2 items-start p-3 rounded-lg bg-white/5">
              <div className="flex-1 grid grid-cols-2 gap-2">
                <Input
                  value={card.title || ''}
                  onChange={(e) => updateCard(idx, 'title', e.target.value)}
                  placeholder="Título"
                  className="bg-white/5 border-white/10 text-white text-sm"
                />
                <Input
                  value={card.image_url || ''}
                  onChange={(e) => updateCard(idx, 'image_url', e.target.value)}
                  placeholder="URL da imagem"
                  className="bg-white/5 border-white/10 text-white text-sm"
                />
              </div>
              <JButton variant="ghost" size="sm" onClick={() => onOpenNFTPicker(`static_cards.${idx}.nft_id`)}>
                <Sparkles className="h-4 w-4" />
              </JButton>
              <button onClick={() => removeCard(idx)} className="p-1.5 hover:bg-red-500/20 rounded">
                <X className="h-4 w-4 text-red-400" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Text Block Editor
function TextBlockEditor({ config, onChange }) {
  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Título</label>
          <Input
            value={config.title || ''}
            onChange={(e) => onChange('title', e.target.value)}
            className="bg-white/5 border-white/10 text-white"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Alinhamento</label>
          <Select value={config.alignment || 'center'} onValueChange={(v) => onChange('alignment', v)}>
            <SelectTrigger className="bg-white/5 border-white/10 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Esquerda</SelectItem>
              <SelectItem value="center">Centro</SelectItem>
              <SelectItem value="right">Direita</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Conteúdo (Markdown)</label>
        <Textarea
          value={config.content || ''}
          onChange={(e) => onChange('content', e.target.value)}
          rows={4}
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
    </div>
  );
}

// Banner Editor
function BannerEditor({ config, onChange, onOpenNFTPicker }) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Tipo</label>
        <Select value={config.type || 'gradient'} onValueChange={(v) => onChange('type', v)}>
          <SelectTrigger className="bg-white/5 border-white/10 text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="gradient">Gradiente</SelectItem>
            <SelectItem value="image">Imagem</SelectItem>
            <SelectItem value="video">Vídeo</SelectItem>
            <SelectItem value="nft">NFT</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Altura</label>
        <Input
          value={config.height || '300px'}
          onChange={(e) => onChange('height', e.target.value)}
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
      {config.type === 'nft' && (
        <div className="col-span-2">
          <JButton variant="secondary" onClick={() => onOpenNFTPicker('nft_id')}>
            <Sparkles className="h-4 w-4 mr-1" />
            {config.nft_id ? 'Trocar NFT' : 'Selecionar NFT'}
          </JButton>
        </div>
      )}
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Texto Sobreposto</label>
        <Input
          value={config.overlay_text || ''}
          onChange={(e) => onChange('overlay_text', e.target.value)}
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">CTA Sobreposto</label>
        <Input
          value={config.overlay_cta || ''}
          onChange={(e) => onChange('overlay_cta', e.target.value)}
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
    </div>
  );
}

// CTA Editor
function CTAEditor({ config, onChange, onOpenNFTPicker }) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Título</label>
        <Input
          value={config.title || ''}
          onChange={(e) => onChange('title', e.target.value)}
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Subtítulo</label>
        <Input
          value={config.subtitle || ''}
          onChange={(e) => onChange('subtitle', e.target.value)}
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Texto Botão Principal</label>
        <Input
          value={config.primary_text || ''}
          onChange={(e) => onChange('primary_text', e.target.value)}
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Link Botão Principal</label>
        <Input
          value={config.primary_link || ''}
          onChange={(e) => onChange('primary_link', e.target.value)}
          className="bg-white/5 border-white/10 text-white"
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">Variante</label>
        <Select value={config.variant || 'gradient'} onValueChange={(v) => onChange('variant', v)}>
          <SelectTrigger className="bg-white/5 border-white/10 text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="gradient">Gradiente</SelectItem>
            <SelectItem value="glass">Glass</SelectItem>
            <SelectItem value="solid">Sólido</SelectItem>
            <SelectItem value="outline">Outline</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">NFT de Fundo</label>
        <JButton variant="secondary" size="sm" onClick={() => onOpenNFTPicker('background_nft_id')}>
          <Sparkles className="h-4 w-4 mr-1" />
          {config.background_nft_id ? 'Trocar' : 'Selecionar'}
        </JButton>
      </div>
    </div>
  );
}

// Stats Editor
function StatsEditor({ config, onChange }) {
  const addStat = () => {
    const stats = config.stats || [];
    onChange('stats', [...stats, {
      icon: 'Users',
      label: 'Novo Stat',
      value: 1000,
      suffix: '+',
      color: 'purple'
    }]);
  };

  const updateStat = (index, field, value) => {
    const stats = [...(config.stats || [])];
    stats[index] = { ...stats[index], [field]: value };
    onChange('stats', stats);
  };

  const removeStat = (index) => {
    const stats = [...(config.stats || [])];
    stats.splice(index, 1);
    onChange('stats', stats);
  };

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Título</label>
          <Input
            value={config.title || ''}
            onChange={(e) => onChange('title', e.target.value)}
            className="bg-white/5 border-white/10 text-white"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Layout</label>
          <Select value={config.layout || 'grid'} onValueChange={(v) => onChange('layout', v)}>
            <SelectTrigger className="bg-white/5 border-white/10 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="grid">Grid</SelectItem>
              <SelectItem value="row">Linha</SelectItem>
              <SelectItem value="cards">Cards</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs text-gray-500">Estatísticas</label>
          <JButton variant="ghost" size="sm" onClick={addStat}>
            <Plus className="h-4 w-4 mr-1" /> Adicionar
          </JButton>
        </div>
        {(config.stats || []).map((stat, idx) => (
          <div key={idx} className="flex gap-2 items-center p-3 rounded-lg bg-white/5">
            <Select value={stat.icon || 'Users'} onValueChange={(v) => updateStat(idx, 'icon', v)}>
              <SelectTrigger className="w-24 bg-white/5 border-white/10 text-white text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['Users', 'Music', 'Sparkles', 'Gift', 'Heart', 'Trophy', 'Star'].map(icon => (
                  <SelectItem key={icon} value={icon}>{icon}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={stat.label || ''}
              onChange={(e) => updateStat(idx, 'label', e.target.value)}
              placeholder="Label"
              className="flex-1 bg-white/5 border-white/10 text-white text-sm"
            />
            <Input
              type="number"
              value={stat.value || 0}
              onChange={(e) => updateStat(idx, 'value', parseInt(e.target.value))}
              className="w-24 bg-white/5 border-white/10 text-white text-sm"
            />
            <button onClick={() => removeStat(idx)} className="p-1.5 hover:bg-red-500/20 rounded">
              <X className="h-4 w-4 text-red-400" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}