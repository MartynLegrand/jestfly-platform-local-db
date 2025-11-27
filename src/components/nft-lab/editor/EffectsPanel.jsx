import React from 'react';
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Sparkles, Sun, Moon, Droplets, Zap, 
  Flame, Wind, Eye, Maximize2 
} from 'lucide-react';
import JCard, { JCardContent, JCardHeader, JCardTitle } from "@/components/ui/JCard";
import ColorPicker from './ColorPicker';

const EffectsPanel = ({ config, onChange }) => {
  const handleChange = (key, value) => {
    onChange?.({ ...config, [key]: value });
  };

  return (
    <div className="space-y-4">
      {/* Holografia */}
      <JCard className="p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-purple-400" />
          </div>
          <div>
            <h4 className="font-semibold text-textPrimary text-sm">Holografia</h4>
            <p className="text-textSecondary text-xs">Efeito arco-íris dinâmico</p>
          </div>
          <Switch
            checked={config?.holographyEnabled !== false}
            onCheckedChange={(v) => handleChange('holographyEnabled', v)}
            className="ml-auto"
          />
        </div>
        
        {config?.holographyEnabled !== false && (
          <div className="space-y-4 pl-11">
            <div>
              <div className="flex justify-between mb-2">
                <Label className="text-xs">Intensidade</Label>
                <span className="text-xs text-textSecondary">
                  {Math.round((config?.holographyIntensity || 0.8) * 100)}%
                </span>
              </div>
              <Slider
                value={[(config?.holographyIntensity || 0.8) * 100]}
                onValueChange={([v]) => handleChange('holographyIntensity', v / 100)}
                max={100}
                step={5}
              />
            </div>
            
            <Select
              value={config?.holographyStyle || "rainbow"}
              onValueChange={(v) => handleChange('holographyStyle', v)}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Estilo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="rainbow">Arco-íris</SelectItem>
                <SelectItem value="purple-blue">Roxo/Azul</SelectItem>
                <SelectItem value="gold">Dourado</SelectItem>
                <SelectItem value="chrome">Chrome</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </JCard>

      {/* Brilho/Glow */}
      <JCard className="p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
            <Sun className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <h4 className="font-semibold text-textPrimary text-sm">Glow & Brilho</h4>
            <p className="text-textSecondary text-xs">Efeitos de luz</p>
          </div>
          <Switch
            checked={config?.glowEnabled !== false}
            onCheckedChange={(v) => handleChange('glowEnabled', v)}
            className="ml-auto"
          />
        </div>

        {config?.glowEnabled !== false && (
          <div className="space-y-4 pl-11">
            <div>
              <div className="flex justify-between mb-2">
                <Label className="text-xs">Intensidade do Glow</Label>
                <span className="text-xs text-textSecondary">
                  {Math.round((config?.glowIntensity || 0.5) * 100)}%
                </span>
              </div>
              <Slider
                value={[(config?.glowIntensity || 0.5) * 100]}
                onValueChange={([v]) => handleChange('glowIntensity', v / 100)}
                max={100}
                step={5}
              />
            </div>

            <ColorPicker
              label="Cor do Glow"
              value={config?.glowColor || "#9333EA"}
              onChange={(v) => handleChange('glowColor', v)}
            />

            <div>
              <div className="flex justify-between mb-2">
                <Label className="text-xs">Brilho (Exposure)</Label>
                <span className="text-xs text-textSecondary">
                  {config?.brightness || 100}%
                </span>
              </div>
              <Slider
                value={[config?.brightness || 100]}
                onValueChange={([v]) => handleChange('brightness', v)}
                min={50}
                max={150}
                step={5}
              />
            </div>
          </div>
        )}
      </JCard>

      {/* Glassmorphism */}
      <JCard className="p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center">
            <Droplets className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <h4 className="font-semibold text-textPrimary text-sm">Glassmorphism</h4>
            <p className="text-textSecondary text-xs">Efeito vidro fosco</p>
          </div>
          <Switch
            checked={config?.glassEnabled || false}
            onCheckedChange={(v) => handleChange('glassEnabled', v)}
            className="ml-auto"
          />
        </div>

        {config?.glassEnabled && (
          <div className="space-y-4 pl-11">
            <div>
              <div className="flex justify-between mb-2">
                <Label className="text-xs">Blur</Label>
                <span className="text-xs text-textSecondary">
                  {config?.glassBlur || 10}px
                </span>
              </div>
              <Slider
                value={[config?.glassBlur || 10]}
                onValueChange={([v]) => handleChange('glassBlur', v)}
                max={30}
                step={2}
              />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <Label className="text-xs">Transparência</Label>
                <span className="text-xs text-textSecondary">
                  {config?.glassOpacity || 20}%
                </span>
              </div>
              <Slider
                value={[config?.glassOpacity || 20]}
                onValueChange={([v]) => handleChange('glassOpacity', v)}
                max={80}
                step={5}
              />
            </div>
          </div>
        )}
      </JCard>

      {/* Neon */}
      <JCard className="p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-pink-500/20 flex items-center justify-center">
            <Zap className="w-4 h-4 text-pink-400" />
          </div>
          <div>
            <h4 className="font-semibold text-textPrimary text-sm">Neon</h4>
            <p className="text-textSecondary text-xs">Bordas luminosas</p>
          </div>
          <Switch
            checked={config?.neonEnabled || false}
            onCheckedChange={(v) => handleChange('neonEnabled', v)}
            className="ml-auto"
          />
        </div>

        {config?.neonEnabled && (
          <div className="space-y-4 pl-11">
            <ColorPicker
              label="Cor do Neon"
              value={config?.neonColor || "#EC4899"}
              onChange={(v) => handleChange('neonColor', v)}
            />

            <div>
              <div className="flex justify-between mb-2">
                <Label className="text-xs">Intensidade</Label>
                <span className="text-xs text-textSecondary">
                  {Math.round((config?.neonIntensity || 0.7) * 100)}%
                </span>
              </div>
              <Slider
                value={[(config?.neonIntensity || 0.7) * 100]}
                onValueChange={([v]) => handleChange('neonIntensity', v / 100)}
                max={100}
                step={5}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-xs">Animação Pulsante</Label>
              <Switch
                checked={config?.neonPulse || false}
                onCheckedChange={(v) => handleChange('neonPulse', v)}
              />
            </div>
          </div>
        )}
      </JCard>

      {/* Parallax Config */}
      <JCard className="p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center">
            <Maximize2 className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <h4 className="font-semibold text-textPrimary text-sm">Parallax 3D</h4>
            <p className="text-textSecondary text-xs">Profundidade e perspectiva</p>
          </div>
          <Switch
            checked={config?.parallaxEnabled !== false}
            onCheckedChange={(v) => handleChange('parallaxEnabled', v)}
            className="ml-auto"
          />
        </div>

        {config?.parallaxEnabled !== false && (
          <div className="space-y-4 pl-11">
            <div>
              <div className="flex justify-between mb-2">
                <Label className="text-xs">Intensidade do Tilt</Label>
                <span className="text-xs text-textSecondary">
                  {config?.tiltIntensity || 15}°
                </span>
              </div>
              <Slider
                value={[config?.tiltIntensity || 15]}
                onValueChange={([v]) => handleChange('tiltIntensity', v)}
                max={30}
                step={1}
              />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <Label className="text-xs">Profundidade</Label>
                <span className="text-xs text-textSecondary">
                  {config?.parallaxDepth || 50}px
                </span>
              </div>
              <Slider
                value={[config?.parallaxDepth || 50]}
                onValueChange={([v]) => handleChange('parallaxDepth', v)}
                max={100}
                step={5}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-xs">Glare ao mover</Label>
              <Switch
                checked={config?.glareEnabled !== false}
                onCheckedChange={(v) => handleChange('glareEnabled', v)}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-xs">Flip ao clicar</Label>
              <Switch
                checked={config?.flipEnabled !== false}
                onCheckedChange={(v) => handleChange('flipEnabled', v)}
              />
            </div>
          </div>
        )}
      </JCard>
    </div>
  );
};

export default EffectsPanel;