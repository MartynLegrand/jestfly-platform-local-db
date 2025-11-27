import React from 'react';
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronDown, ChevronRight, Sparkles, Layers, Palette, Box, Zap, Image } from "lucide-react";
import { cn } from "@/lib/utils";

// All card properties with their config
const CARD_PROPERTIES = {
  // Common properties (all cards)
  common: {
    label: 'Geral',
    icon: Layers,
    color: '#8B5CF6',
    props: {
      glassIntensity: { label: 'Glassmorphism', min: 0, max: 100, default: 60 },
      glassDepth: { label: 'Profundidade Vidro', min: 0, max: 100, default: 50 },
      borderGlow: { label: 'Brilho Borda', min: 0, max: 100, default: 80 },
      parallaxIntensity: { label: 'Efeito Parallax', min: 0, max: 100, default: 30 },
      borderRadius: { label: 'Raio da Borda', min: 8, max: 40, default: 20 },
      shadowIntensity: { label: 'Intensidade Sombra', min: 0, max: 100, default: 70 },
      cardThickness: { label: 'Espessura 3D', min: 0, max: 20, default: 8 },
    }
  },
  // Colors
  colors: {
    label: 'Cores',
    icon: Palette,
    color: '#EC4899',
    props: {
      primaryColor: { label: 'Cor Primária', type: 'color', default: '#8B5CF6' },
      secondaryColor: { label: 'Cor Secundária', type: 'color', default: '#3B82F6' },
      gradientAngle: { label: 'Ângulo Gradiente', min: 0, max: 360, default: 135 },
    }
  },
  // Holographic effects
  holographic: {
    label: 'Holográfico',
    icon: Sparkles,
    color: '#10B981',
    forStyles: ['holographic', 'basic'],
    props: {
      holoIntensity: { label: 'Intensidade Holo', min: 0, max: 100, default: 80 },
      rainbowSpeed: { label: 'Velocidade Arco-íris', min: 1, max: 10, default: 4 },
      sparkleAmount: { label: 'Quantidade Brilhos', min: 0, max: 100, default: 60 },
      glareIntensity: { label: 'Intensidade Glare', min: 0, max: 100, default: 70 },
      primaryHue: { label: 'Matiz Principal', min: 0, max: 360, default: 280 },
      chromeEffect: { label: 'Efeito Chrome', type: 'switch', default: true },
    }
  },
  // Premium/Luxury effects
  premium: {
    label: 'Premium',
    icon: Box,
    color: '#F59E0B',
    forStyles: ['premium'],
    props: {
      metalType: { label: 'Tipo de Metal', type: 'select', options: ['gold', 'silver', 'bronze', 'platinum'], default: 'gold' },
      frameStyle: { label: 'Estilo Moldura', type: 'select', options: ['ornate', 'minimal', 'classic'], default: 'ornate' },
      textureType: { label: 'Textura', type: 'select', options: ['leather', 'velvet', 'carbon', 'marble'], default: 'leather' },
      luxuryLevel: { label: 'Nível de Luxo', min: 0, max: 100, default: 80 },
      innerGlow: { label: 'Brilho Interno', min: 0, max: 100, default: 60 },
      embossDepth: { label: 'Profundidade Relevo', min: 0, max: 100, default: 70 },
    }
  },
  // Traditional card
  traditional: {
    label: 'Baralho',
    icon: Layers,
    color: '#EF4444',
    forStyles: ['traditional'],
    props: {
      suit: { label: 'Naipe', type: 'select', options: ['spades', 'hearts', 'diamonds', 'clubs'], default: 'spades' },
      number: { label: 'Número', type: 'select', options: ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], default: 'A' },
      cardStock: { label: 'Material', type: 'select', options: ['metallic', 'linen', 'plastic', 'vintage'], default: 'metallic' },
      holoLetters: { label: 'Letras Holo', type: 'switch', default: true },
      holoIcons: { label: 'Ícones Holo', type: 'switch', default: true },
    }
  },
  // Pass/Ticket
  pass: {
    label: 'Pass/Ingresso',
    icon: Zap,
    color: '#8B5CF6',
    forStyles: ['pass'],
    props: {
      passType: { label: 'Tipo de Pass', type: 'select', options: ['general', 'vip', 'backstage', 'platinum'], default: 'vip' },
      orientation: { label: 'Orientação', type: 'select', options: ['vertical', 'horizontal'], default: 'vertical' },
      perforationStyle: { label: 'Perfuração', type: 'select', options: ['circles', 'lines', 'zigzag'], default: 'circles' },
      neonIntensity: { label: 'Intensidade Neon', min: 0, max: 100, default: 70 },
      scanlineEffect: { label: 'Efeito Scanline', type: 'switch', default: true },
    }
  },
  // Sticker/Seal
  sticker: {
    label: 'Selo',
    icon: Image,
    color: '#06B6D4',
    props: {
      holoSticker: { label: 'Mostrar Selo', type: 'switch', default: true },
      stickerType: { label: 'Tipo de Selo', type: 'select', options: ['holo', 'gold', 'silver', 'rainbow', 'none'], default: 'holo' },
      stickerAnimation: { label: 'Animação Selo', type: 'select', options: ['spin', 'pulse', 'shimmer'], default: 'spin' },
    }
  },
};

const UnifiedCardControls = ({ 
  cardData, 
  onChange, 
  activeStyle = 'basic',
  expandedSections = ['common', 'colors'],
  onToggleSection,
  compact = false,
}) => {
  const updateField = (key, value) => {
    onChange({ ...cardData, [key]: value });
  };

  const toggleSection = (sectionId) => {
    onToggleSection?.(sectionId);
  };

  const renderControl = (propId, propDef) => {
    const value = cardData[propId] ?? propDef.default;

    if (propDef.type === 'color') {
      return (
        <div className="flex gap-2 items-center">
          <input
            type="color"
            value={value}
            onChange={(e) => updateField(propId, e.target.value)}
            className="w-10 h-8 rounded border border-gray-700 bg-transparent cursor-pointer"
          />
          <Input
            value={value}
            onChange={(e) => updateField(propId, e.target.value)}
            className="flex-1 h-8 bg-gray-900 border-gray-700 font-mono text-xs uppercase"
          />
        </div>
      );
    }

    if (propDef.type === 'switch') {
      return (
        <Switch
          checked={value}
          onCheckedChange={(v) => updateField(propId, v)}
        />
      );
    }

    if (propDef.type === 'select') {
      return (
        <Select value={value} onValueChange={(v) => updateField(propId, v)}>
          <SelectTrigger className="h-8 bg-gray-900 border-gray-700 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {propDef.options.map(opt => (
              <SelectItem key={opt} value={opt} className="capitalize">{opt}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }

    // Default: slider
    return (
      <div className="space-y-1">
        <div className="flex justify-between">
          <span className="text-[10px] text-gray-500">{propDef.min}</span>
          <span className="text-xs font-mono text-gray-400">{value}</span>
          <span className="text-[10px] text-gray-500">{propDef.max}</span>
        </div>
        <Slider
          value={[value]}
          onValueChange={([v]) => updateField(propId, v)}
          min={propDef.min}
          max={propDef.max}
          step={propDef.step || 1}
          className="h-1.5"
        />
      </div>
    );
  };

  return (
    <div className={cn("space-y-2", compact ? "text-sm" : "")}>
      {Object.entries(CARD_PROPERTIES).map(([sectionId, section]) => {
        // Check if section should be shown for current style
        if (section.forStyles && !section.forStyles.includes(activeStyle)) {
          return null;
        }

        const isExpanded = expandedSections.includes(sectionId);
        const Icon = section.icon;

        return (
          <div 
            key={sectionId} 
            className="bg-gray-900/50 rounded-xl border border-gray-800 overflow-hidden"
          >
            <button
              onClick={() => toggleSection(sectionId)}
              className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-gray-800/50 transition-colors"
            >
              <div 
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: section.color + '20' }}
              >
                <Icon className="w-3.5 h-3.5" style={{ color: section.color }} />
              </div>
              <span className="text-sm font-medium text-gray-200 flex-1 text-left">{section.label}</span>
              {isExpanded ? (
                <ChevronDown className="w-4 h-4 text-gray-500" />
              ) : (
                <ChevronRight className="w-4 h-4 text-gray-500" />
              )}
            </button>

            {isExpanded && (
              <div className="px-3 pb-3 space-y-3">
                {Object.entries(section.props).map(([propId, propDef]) => (
                  <div key={propId} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-[11px] text-gray-400">{propDef.label}</Label>
                      {propDef.type === 'switch' && renderControl(propId, propDef)}
                    </div>
                    {propDef.type !== 'switch' && renderControl(propId, propDef)}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export { CARD_PROPERTIES };
export default UnifiedCardControls;