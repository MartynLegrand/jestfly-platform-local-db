import React, { useState } from 'react';
import { cn } from "@/lib/utils";
import { Pipette, Check } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PRESET_COLORS = [
  "#9333EA", "#7C3AED", "#6366F1", "#3B82F6", "#0EA5E9",
  "#14B8A6", "#22C55E", "#84CC16", "#EAB308", "#F59E0B",
  "#F97316", "#EF4444", "#EC4899", "#D946EF", "#8B5CF6",
  "#FFFFFF", "#F5F5F5", "#A3A3A3", "#525252", "#171717",
];

const GRADIENT_PRESETS = [
  { name: "Purple Dream", value: "from-purple-500 via-violet-500 to-indigo-500" },
  { name: "Ocean Blue", value: "from-blue-500 via-cyan-500 to-teal-500" },
  { name: "Sunset", value: "from-orange-500 via-red-500 to-pink-500" },
  { name: "Gold", value: "from-amber-400 via-yellow-500 to-amber-600" },
  { name: "Emerald", value: "from-emerald-400 via-green-500 to-teal-500" },
  { name: "Neon", value: "from-pink-500 via-purple-500 to-indigo-500" },
  { name: "Holographic", value: "from-pink-400 via-purple-400 to-cyan-400" },
  { name: "Dark Mode", value: "from-slate-700 via-zinc-800 to-slate-900" },
];

const ColorPicker = ({
  value = "#9333EA",
  onChange,
  label,
  showGradients = false,
  showOpacity = false,
  className,
}) => {
  const [isGradient, setIsGradient] = useState(value?.includes?.("from-"));
  const [opacity, setOpacity] = useState(100);
  const [customColor, setCustomColor] = useState(value?.startsWith?.("#") ? value : "#9333EA");

  const handleColorSelect = (color) => {
    setCustomColor(color);
    onChange?.(color);
  };

  const handleGradientSelect = (gradient) => {
    onChange?.(gradient.value);
  };

  return (
    <div className={cn("space-y-2", className)}>
      {label && <Label className="text-xs text-textSecondary">{label}</Label>}
      
      <Popover>
        <PopoverTrigger asChild>
          <button className="w-full h-10 rounded-lg border border-borderSubtle flex items-center gap-2 px-3 hover:border-primary/50 transition-colors">
            <div 
              className={cn(
                "w-6 h-6 rounded-md border border-white/20",
                isGradient ? `bg-gradient-to-r ${value}` : ""
              )}
              style={!isGradient ? { backgroundColor: customColor } : {}}
            />
            <span className="text-sm text-textSecondary flex-1 text-left truncate">
              {isGradient ? "Gradiente" : customColor}
            </span>
            <Pipette className="w-4 h-4 text-textSecondary" />
          </button>
        </PopoverTrigger>
        
        <PopoverContent className="w-72 p-4 bg-surface border-borderSubtle" align="start">
          {showGradients && (
            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setIsGradient(false)}
                className={cn(
                  "flex-1 py-1.5 text-xs rounded-md transition-colors",
                  !isGradient ? "bg-primary text-white" : "bg-surfaceAlt text-textSecondary"
                )}
              >
                Sólido
              </button>
              <button
                onClick={() => setIsGradient(true)}
                className={cn(
                  "flex-1 py-1.5 text-xs rounded-md transition-colors",
                  isGradient ? "bg-primary text-white" : "bg-surfaceAlt text-textSecondary"
                )}
              >
                Gradiente
              </button>
            </div>
          )}

          {!isGradient ? (
            <>
              {/* Solid Colors */}
              <div className="grid grid-cols-5 gap-2 mb-4">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => handleColorSelect(color)}
                    className={cn(
                      "w-8 h-8 rounded-lg border-2 transition-transform hover:scale-110",
                      customColor === color ? "border-white ring-2 ring-primary" : "border-white/20"
                    )}
                    style={{ backgroundColor: color }}
                  >
                    {customColor === color && (
                      <Check className="w-4 h-4 text-white mx-auto drop-shadow-lg" />
                    )}
                  </button>
                ))}
              </div>

              {/* Custom Color Input */}
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={customColor}
                  onChange={(e) => handleColorSelect(e.target.value)}
                  className="w-10 h-10 p-1 rounded-lg cursor-pointer"
                />
                <Input
                  type="text"
                  value={customColor}
                  onChange={(e) => handleColorSelect(e.target.value)}
                  placeholder="#9333EA"
                  className="flex-1 uppercase"
                />
              </div>
            </>
          ) : (
            <>
              {/* Gradient Presets */}
              <div className="grid grid-cols-2 gap-2">
                {GRADIENT_PRESETS.map((gradient) => (
                  <button
                    key={gradient.name}
                    onClick={() => handleGradientSelect(gradient)}
                    className={cn(
                      "h-12 rounded-lg border-2 transition-all hover:scale-[1.02]",
                      `bg-gradient-to-r ${gradient.value}`,
                      value === gradient.value ? "border-white ring-2 ring-primary" : "border-white/10"
                    )}
                  >
                    <span className="text-[10px] font-medium text-white drop-shadow-lg">
                      {gradient.name}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {showOpacity && (
            <div className="mt-4 pt-4 border-t border-borderSubtle">
              <div className="flex justify-between mb-2">
                <Label className="text-xs">Opacidade</Label>
                <span className="text-xs text-textSecondary">{opacity}%</span>
              </div>
              <Slider
                value={[opacity]}
                onValueChange={([v]) => setOpacity(v)}
                max={100}
                step={5}
              />
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default ColorPicker;