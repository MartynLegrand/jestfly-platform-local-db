import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Palette, Type, Box, Sparkles, RotateCcw, Save, ChevronDown, ChevronUp,
  Layers, Move, Circle
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import JButton from '@/components/ui/JButton';
import GlassCard from '@/components/ui/GlassCard';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export default function ComponentConfigEditor({ 
  componentId,
  displayName,
  description,
  config,
  onSave,
  onReset,
  isSaving 
}) {
  const [localConfig, setLocalConfig] = useState(config || {});
  const [hasChanges, setHasChanges] = useState(false);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    setLocalConfig(config || {});
    setHasChanges(false);
  }, [config]);

  const updateConfig = (path, value) => {
    const newConfig = { ...localConfig };
    const keys = path.split('.');
    let current = newConfig;
    
    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) current[keys[i]] = {};
      current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = value;
    
    setLocalConfig(newConfig);
    setHasChanges(true);
  };

  const handleSave = async () => {
    await onSave(localConfig);
    setHasChanges(false);
    toast.success(`${displayName} atualizado!`);
  };

  const handleReset = async () => {
    await onReset();
    setHasChanges(false);
    toast.success(`${displayName} resetado para padrão`);
  };

  return (
    <GlassCard padding="none" className="overflow-hidden">
      {/* Header */}
      <div 
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-purple-500/20">
            <Layers className="h-4 w-4 text-purple-400" />
          </div>
          <div>
            <h4 className="font-semibold text-white flex items-center gap-2">
              {displayName}
              {hasChanges && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              )}
            </h4>
            <p className="text-xs text-gray-500">{description}</p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-5 w-5 text-gray-400" />
        ) : (
          <ChevronDown className="h-5 w-5 text-gray-400" />
        )}
      </div>

      {/* Content */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="border-t border-white/5 p-4">
              <Tabs defaultValue="colors" className="w-full">
                <TabsList className="w-full grid grid-cols-4 bg-white/5 p-1 rounded-lg mb-4">
                  <TabsTrigger value="colors" className="data-[state=active]:bg-purple-500 rounded text-xs">
                    <Palette className="h-3 w-3 mr-1" />
                    Cores
                  </TabsTrigger>
                  <TabsTrigger value="spacing" className="data-[state=active]:bg-purple-500 rounded text-xs">
                    <Move className="h-3 w-3 mr-1" />
                    Espaço
                  </TabsTrigger>
                  <TabsTrigger value="borders" className="data-[state=active]:bg-purple-500 rounded text-xs">
                    <Box className="h-3 w-3 mr-1" />
                    Bordas
                  </TabsTrigger>
                  <TabsTrigger value="effects" className="data-[state=active]:bg-purple-500 rounded text-xs">
                    <Sparkles className="h-3 w-3 mr-1" />
                    Efeitos
                  </TabsTrigger>
                </TabsList>

                {/* Colors Tab */}
                <TabsContent value="colors" className="space-y-3">
                  {Object.entries(localConfig.colors || {}).map(([key, value]) => (
                    <ColorInput
                      key={key}
                      label={formatLabel(key)}
                      value={value}
                      onChange={(v) => updateConfig(`colors.${key}`, v)}
                    />
                  ))}
                  {Object.keys(localConfig.colors || {}).length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-4">
                      Nenhuma cor configurável
                    </p>
                  )}
                </TabsContent>

                {/* Spacing Tab */}
                <TabsContent value="spacing" className="space-y-3">
                  {Object.entries(localConfig.spacing || {}).map(([key, value]) => (
                    <SpacingInput
                      key={key}
                      label={formatLabel(key)}
                      value={value}
                      onChange={(v) => updateConfig(`spacing.${key}`, v)}
                    />
                  ))}
                  {Object.keys(localConfig.spacing || {}).length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-4">
                      Nenhum espaçamento configurável
                    </p>
                  )}
                </TabsContent>

                {/* Borders Tab */}
                <TabsContent value="borders" className="space-y-3">
                  {Object.entries(localConfig.borders || {}).map(([key, value]) => (
                    <BorderInput
                      key={key}
                      label={formatLabel(key)}
                      value={value}
                      onChange={(v) => updateConfig(`borders.${key}`, v)}
                    />
                  ))}
                  {Object.keys(localConfig.borders || {}).length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-4">
                      Nenhuma borda configurável
                    </p>
                  )}
                </TabsContent>

                {/* Effects Tab */}
                <TabsContent value="effects" className="space-y-3">
                  {Object.entries(localConfig.effects || {}).map(([key, value]) => (
                    <EffectInput
                      key={key}
                      label={formatLabel(key)}
                      value={value}
                      onChange={(v) => updateConfig(`effects.${key}`, v)}
                    />
                  ))}
                  {Object.keys(localConfig.effects || {}).length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-4">
                      Nenhum efeito configurável
                    </p>
                  )}
                </TabsContent>
              </Tabs>

              {/* Actions */}
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/5">
                <JButton 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleReset}
                  className="text-gray-400"
                >
                  <RotateCcw className="h-4 w-4 mr-1" />
                  Resetar
                </JButton>
                <JButton 
                  size="sm" 
                  onClick={handleSave}
                  disabled={!hasChanges || isSaving}
                  glow={hasChanges}
                >
                  <Save className="h-4 w-4 mr-1" />
                  {isSaving ? 'Salvando...' : 'Salvar'}
                </JButton>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  );
}

// Input components
function ColorInput({ label, value, onChange }) {
  return (
    <div className="flex items-center gap-3">
      <div 
        className="w-8 h-8 rounded-lg border border-white/20 cursor-pointer relative overflow-hidden"
        style={{ background: value }}
      >
        <input
          type="color"
          value={value?.startsWith('#') ? value : '#8B5CF6'}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 opacity-0 cursor-pointer"
        />
      </div>
      <div className="flex-1">
        <Label className="text-xs text-gray-400">{label}</Label>
        <Input
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 text-xs bg-white/5 border-white/10"
          placeholder="#000000 ou rgba(...)"
        />
      </div>
    </div>
  );
}

function SpacingInput({ label, value, onChange }) {
  return (
    <div>
      <Label className="text-xs text-gray-400 mb-1 block">{label}</Label>
      <Input
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 text-xs bg-white/5 border-white/10"
        placeholder="0.5rem, 8px, etc"
      />
    </div>
  );
}

function BorderInput({ label, value, onChange }) {
  const presets = ['0.25rem', '0.5rem', '0.75rem', '1rem', '1.5rem', '9999px'];
  
  return (
    <div>
      <Label className="text-xs text-gray-400 mb-1 block">{label}</Label>
      <div className="flex gap-2 mb-2">
        {presets.slice(0, 4).map(preset => (
          <button
            key={preset}
            onClick={() => onChange(preset)}
            className={cn(
              "w-8 h-8 rounded border transition-colors",
              value === preset 
                ? "border-purple-500 bg-purple-500/20" 
                : "border-white/10 hover:border-white/20"
            )}
            style={{ borderRadius: preset }}
          />
        ))}
      </div>
      <Input
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 text-xs bg-white/5 border-white/10"
        placeholder="0.5rem, 8px, etc"
      />
    </div>
  );
}

function EffectInput({ label, value, onChange }) {
  const isNumeric = typeof value === 'number' || !isNaN(parseFloat(value));
  
  if (isNumeric) {
    const numValue = parseFloat(value) || 0;
    return (
      <div>
        <div className="flex items-center justify-between mb-1">
          <Label className="text-xs text-gray-400">{label}</Label>
          <span className="text-xs text-white">{numValue}</span>
        </div>
        <Slider
          value={[numValue]}
          onValueChange={([v]) => onChange(v)}
          min={0}
          max={100}
          step={1}
          className="w-full"
        />
      </div>
    );
  }
  
  return (
    <div>
      <Label className="text-xs text-gray-400 mb-1 block">{label}</Label>
      <Input
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 text-xs bg-white/5 border-white/10"
        placeholder="150ms ease, etc"
      />
    </div>
  );
}

// Helpers
function formatLabel(key) {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .trim();
}