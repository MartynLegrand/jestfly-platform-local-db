import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from "sonner";
import { Palette, Save, Sun, Moon, Check, Image, Video, Upload, Loader2 } from "lucide-react";
import { AuditService } from "@/components/services/AuditService";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import { cn } from "@/lib/utils";

const accentColors = [
  { name: "Indigo", value: "#4F46E5" },
  { name: "Violet", value: "#8B5CF6" },
  { name: "Fuchsia", value: "#D946EF" },
  { name: "Pink", value: "#EC4899" },
  { name: "Rose", value: "#F43F5E" },
  { name: "Amber", value: "#F59E0B" },
  { name: "Emerald", value: "#10B981" },
  { name: "Cyan", value: "#06B6D4" },
  { name: "Sky", value: "#0EA5E9" },
];

const AdminTheme = () => {
  const queryClient = useQueryClient();
  const logoInputRef = useRef(null);
  const heroInputRef = useRef(null);
  const [uploading, setUploading] = useState(null);
  const [config, setConfig] = useState({
    platform_name: "Jestfly",
    tagline: "Where Artists and Fans Connect",
    accent_color: "#4F46E5",
    theme_mode: "dark",
    hero_video_url: "",
    hero_image_url: "",
    logo_url: ""
  });
  const [hasChanges, setHasChanges] = useState(false);

  const { data: configData } = useQuery({
    queryKey: ['platformConfig'],
    queryFn: async () => {
      const configs = await base44.entities.PlatformConfig.list();
      return configs.find(c => c.config_key === 'main') || null;
    }
  });

  useEffect(() => {
    if (configData) {
      setConfig(prev => ({ ...prev, ...configData }));
    }
  }, [configData]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      let result;
      if (configData) {
        result = await base44.entities.PlatformConfig.update(configData.id, data);
        await AuditService.logConfigChange('PlatformConfig.theme', configData, data);
      } else {
        result = await base44.entities.PlatformConfig.create({ config_key: 'main', ...data });
        await AuditService.logEntityCreate('PlatformConfig', result.id, data);
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platformConfig'] });
      setHasChanges(false);
      toast.success("Tema salvo! Recarregue para ver as alterações.");
    },
  });

  const handleChange = (field, value) => {
    setConfig(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleUpload = async (file, field) => {
    setUploading(field);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      handleChange(field, file_url);
    } catch (err) {
      toast.error("Erro no upload");
    }
    setUploading(null);
  };

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Palette}
          title="Tema & Branding"
          subtitle="Personalize a aparência da plataforma"
          gradient="from-pink-500/20 via-purple-500/10 to-transparent"
          iconColor="text-pink-400"
          iconBg="bg-pink-500/20"
          action={
            hasChanges && (
              <JButton size="sm" onClick={() => saveMutation.mutate(config)} glow>
                <Save className="w-4 h-4 mr-1" />
                Salvar
              </JButton>
            )
          }
        />

        <div className="grid md:grid-cols-2 gap-6">
          {/* Branding */}
          <GlassCard padding="lg">
            <h3 className="font-semibold text-white mb-4">Branding</h3>
            
            <div className="space-y-4">
              <div>
                <Label className="text-gray-400 text-sm">Nome da Plataforma</Label>
                <Input
                  value={config.platform_name}
                  onChange={(e) => handleChange('platform_name', e.target.value)}
                  placeholder="Jestfly"
                  className="mt-1 bg-white/5 border-white/10 text-white"
                />
              </div>
              
              <div>
                <Label className="text-gray-400 text-sm">Tagline</Label>
                <Input
                  value={config.tagline}
                  onChange={(e) => handleChange('tagline', e.target.value)}
                  placeholder="Where Artists and Fans Connect"
                  className="mt-1 bg-white/5 border-white/10 text-white"
                />
              </div>
              
              <div>
                <Label className="text-gray-400 text-sm">Logo</Label>
                <div className="mt-1 flex items-center gap-3">
                  {config.logo_url ? (
                    <div className="h-12 px-4 bg-white/5 rounded-lg flex items-center">
                      <img src={config.logo_url} alt="Logo" className="h-8 object-contain" />
                    </div>
                  ) : (
                    <div className="h-12 w-24 bg-white/5 rounded-lg flex items-center justify-center text-gray-500 text-xs">
                      Sem logo
                    </div>
                  )}
                  <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'logo_url')} />
                  <JButton variant="outline" size="sm" onClick={() => logoInputRef.current?.click()} disabled={uploading === 'logo_url'}>
                    {uploading === 'logo_url' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 mr-1" />}
                    Upload
                  </JButton>
                </div>
              </div>
            </div>
          </GlassCard>

          {/* Theme Mode */}
          <GlassCard padding="lg">
            <h3 className="font-semibold text-white mb-4">Modo do Tema</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleChange('theme_mode', 'dark')}
                className={cn(
                  "p-4 rounded-xl border-2 transition-all text-center",
                  config.theme_mode === 'dark'
                    ? "border-purple-500 bg-purple-500/10"
                    : "border-white/10 hover:border-white/20"
                )}
              >
                <Moon className={cn("w-6 h-6 mx-auto mb-2", config.theme_mode === 'dark' ? "text-purple-400" : "text-gray-500")} />
                <p className="font-medium text-white text-sm">Dark</p>
                <p className="text-xs text-gray-500">Tema padrão</p>
              </button>
              
              <button
                onClick={() => handleChange('theme_mode', 'light')}
                className={cn(
                  "p-4 rounded-xl border-2 transition-all text-center",
                  config.theme_mode === 'light'
                    ? "border-purple-500 bg-purple-500/10"
                    : "border-white/10 hover:border-white/20"
                )}
              >
                <Sun className={cn("w-6 h-6 mx-auto mb-2", config.theme_mode === 'light' ? "text-purple-400" : "text-gray-500")} />
                <p className="font-medium text-white text-sm">Light</p>
                <p className="text-xs text-gray-500">Modo claro</p>
              </button>
            </div>
          </GlassCard>

          {/* Accent Color */}
          <GlassCard padding="lg">
            <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
              <Palette className="w-4 h-4 text-pink-400" />
              Cor de Destaque
            </h3>
            
            <div className="grid grid-cols-3 gap-2">
              {accentColors.map((color) => (
                <button
                  key={color.value}
                  onClick={() => handleChange('accent_color', color.value)}
                  className={cn(
                    "relative p-3 rounded-xl border-2 transition-all",
                    config.accent_color === color.value
                      ? "border-white"
                      : "border-transparent hover:border-white/30"
                  )}
                >
                  <div className="w-full h-8 rounded-lg mb-1" style={{ backgroundColor: color.value }} />
                  <p className="text-xs text-gray-400">{color.name}</p>
                  {config.accent_color === color.value && (
                    <div className="absolute top-1 right-1 p-0.5 bg-white rounded-full">
                      <Check className="w-2.5 h-2.5 text-black" />
                    </div>
                  )}
                </button>
              ))}
            </div>
            
            <div className="mt-4 flex gap-2">
              <Input
                type="color"
                value={config.accent_color}
                onChange={(e) => handleChange('accent_color', e.target.value)}
                className="w-12 h-9 p-1 bg-transparent border-white/10"
              />
              <Input
                value={config.accent_color}
                onChange={(e) => handleChange('accent_color', e.target.value)}
                placeholder="#4F46E5"
                className="flex-1 bg-white/5 border-white/10 text-white font-mono text-sm"
              />
            </div>
          </GlassCard>

          {/* Hero Assets */}
          <GlassCard padding="lg">
            <h3 className="font-semibold text-white mb-4">Hero da Landing</h3>
            
            <div className="space-y-4">
              <div>
                <Label className="text-gray-400 text-sm flex items-center gap-2">
                  <Video className="w-4 h-4" />
                  Vídeo Hero
                </Label>
                <Input
                  value={config.hero_video_url}
                  onChange={(e) => handleChange('hero_video_url', e.target.value)}
                  placeholder="https://..."
                  className="mt-1 bg-white/5 border-white/10 text-white text-sm"
                />
              </div>
              
              <div>
                <Label className="text-gray-400 text-sm flex items-center gap-2">
                  <Image className="w-4 h-4" />
                  Imagem Hero (fallback)
                </Label>
                <div className="mt-1 flex gap-2">
                  <Input
                    value={config.hero_image_url}
                    onChange={(e) => handleChange('hero_image_url', e.target.value)}
                    placeholder="https://..."
                    className="flex-1 bg-white/5 border-white/10 text-white text-sm"
                  />
                  <input ref={heroInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'hero_image_url')} />
                  <JButton variant="outline" size="sm" onClick={() => heroInputRef.current?.click()} disabled={uploading === 'hero_image_url'}>
                    {uploading === 'hero_image_url' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  </JButton>
                </div>
                {config.hero_image_url && (
                  <div className="mt-2 rounded-lg overflow-hidden">
                    <img src={config.hero_image_url} alt="Hero" className="w-full h-24 object-cover" />
                  </div>
                )}
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Preview */}
        <GlassCard padding="lg">
          <h3 className="font-semibold text-white mb-4">Preview</h3>
          <div 
            className="p-6 rounded-xl border border-white/10"
            style={{ 
              background: config.theme_mode === 'dark' 
                ? 'linear-gradient(135deg, #050509, #0a0a15)' 
                : 'linear-gradient(135deg, #f5f5f5, #ffffff)'
            }}
          >
            <div className="flex items-center gap-3 mb-4">
              {config.logo_url ? (
                <img src={config.logo_url} alt="Logo" className="h-8" />
              ) : (
                <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: config.accent_color }} />
              )}
              <div>
                <p className={cn("font-bold", config.theme_mode === 'dark' ? 'text-white' : 'text-gray-900')}>
                  {config.platform_name}
                </p>
                <p className={cn("text-xs", config.theme_mode === 'dark' ? 'text-gray-400' : 'text-gray-600')}>
                  {config.tagline}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button className="px-4 py-2 rounded-lg text-white text-sm font-medium" style={{ backgroundColor: config.accent_color }}>
                Primary Button
              </button>
              <button className={cn("px-4 py-2 rounded-lg text-sm font-medium border", 
                config.theme_mode === 'dark' ? 'border-white/20 text-white' : 'border-gray-300 text-gray-700'
              )}>
                Secondary
              </button>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

export default AdminTheme;