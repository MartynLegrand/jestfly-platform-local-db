import React from 'react';
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Square, Circle, Hexagon, Ticket, CreditCard, LayoutTemplate } from 'lucide-react';
import JCard from "@/components/ui/JCard";
import ColorPicker from './ColorPicker';

const CARD_SHAPES = [
  { id: "rounded", label: "Rounded", icon: Square, radius: "xl" },
  { id: "square", label: "Square", icon: Square, radius: "none" },
  { id: "pill", label: "Pill", icon: CreditCard, radius: "full" },
  { id: "ticket", label: "Ticket", icon: Ticket, radius: "xl" },
  { id: "classic", label: "Clássico", icon: LayoutTemplate, radius: "lg" },
];

const BorderPanel = ({ config, onChange }) => {
  const handleChange = (key, value) => {
    onChange?.({ ...config, [key]: value });
  };

  return (
    <div className="space-y-4">
      {/* Card Shape */}
      <JCard className="p-4">
        <Label className="text-xs text-textSecondary mb-3 block">Forma do Card</Label>
        <div className="grid grid-cols-5 gap-2">
          {CARD_SHAPES.map((shape) => {
            const Icon = shape.icon;
            return (
              <button
                key={shape.id}
                onClick={() => handleChange('cardShape', shape.id)}
                className={cn(
                  "flex flex-col items-center gap-1 p-3 rounded-lg border transition-all",
                  config?.cardShape === shape.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-borderSubtle bg-surface text-textSecondary hover:border-primary/50"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px]">{shape.label}</span>
              </button>
            );
          })}
        </div>
      </JCard>

      {/* Border Radius */}
      <JCard className="p-4">
        <div className="flex justify-between mb-3">
          <Label className="text-xs">Border Radius</Label>
          <span className="text-xs text-textSecondary">{config?.borderRadius || 16}px</span>
        </div>
        <Slider
          value={[config?.borderRadius || 16]}
          onValueChange={([v]) => handleChange('borderRadius', v)}
          max={40}
          step={2}
        />
      </JCard>

      {/* Border Width & Style */}
      <JCard className="p-4">
        <Label className="text-xs text-textSecondary mb-3 block">Borda</Label>
        
        <div className="space-y-4">
          <div>
            <div className="flex justify-between mb-2">
              <Label className="text-xs">Largura</Label>
              <span className="text-xs text-textSecondary">{config?.borderWidth || 1}px</span>
            </div>
            <Slider
              value={[config?.borderWidth || 1]}
              onValueChange={([v]) => handleChange('borderWidth', v)}
              max={8}
              step={1}
            />
          </div>

          <Select
            value={config?.borderStyle || "solid"}
            onValueChange={(v) => handleChange('borderStyle', v)}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Estilo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="solid">Sólido</SelectItem>
              <SelectItem value="dashed">Tracejado</SelectItem>
              <SelectItem value="double">Duplo</SelectItem>
              <SelectItem value="groove">Groove</SelectItem>
              <SelectItem value="none">Sem borda</SelectItem>
            </SelectContent>
          </Select>

          <ColorPicker
            label="Cor da Borda"
            value={config?.borderColor || "rgba(255,255,255,0.1)"}
            onChange={(v) => handleChange('borderColor', v)}
            showOpacity
          />
        </div>
      </JCard>

      {/* Inner Glow */}
      <JCard className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <Label className="text-xs block">Inner Glow</Label>
            <p className="text-textSecondary text-[10px]">Brilho interno</p>
          </div>
          <Switch
            checked={config?.innerGlowEnabled || false}
            onCheckedChange={(v) => handleChange('innerGlowEnabled', v)}
          />
        </div>

        {config?.innerGlowEnabled && (
          <div className="space-y-4">
            <ColorPicker
              label="Cor"
              value={config?.innerGlowColor || "#9333EA"}
              onChange={(v) => handleChange('innerGlowColor', v)}
            />
            <div>
              <div className="flex justify-between mb-2">
                <Label className="text-xs">Spread</Label>
                <span className="text-xs text-textSecondary">{config?.innerGlowSpread || 10}px</span>
              </div>
              <Slider
                value={[config?.innerGlowSpread || 10]}
                onValueChange={([v]) => handleChange('innerGlowSpread', v)}
                max={50}
                step={2}
              />
            </div>
          </div>
        )}
      </JCard>

      {/* Outer Glow */}
      <JCard className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <Label className="text-xs block">Outer Glow</Label>
            <p className="text-textSecondary text-[10px]">Sombra externa</p>
          </div>
          <Switch
            checked={config?.outerGlowEnabled !== false}
            onCheckedChange={(v) => handleChange('outerGlowEnabled', v)}
          />
        </div>

        {config?.outerGlowEnabled !== false && (
          <div className="space-y-4">
            <ColorPicker
              label="Cor"
              value={config?.outerGlowColor || "#000000"}
              onChange={(v) => handleChange('outerGlowColor', v)}
            />
            <div>
              <div className="flex justify-between mb-2">
                <Label className="text-xs">Blur</Label>
                <span className="text-xs text-textSecondary">{config?.outerGlowBlur || 30}px</span>
              </div>
              <Slider
                value={[config?.outerGlowBlur || 30]}
                onValueChange={([v]) => handleChange('outerGlowBlur', v)}
                max={80}
                step={5}
              />
            </div>
          </div>
        )}
      </JCard>
    </div>
  );
};

export default BorderPanel;