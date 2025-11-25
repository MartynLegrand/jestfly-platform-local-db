import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from "sonner";
import { Palette, Save, Sun, Moon, Check, Image, Video } from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import { SlideUp } from "@/components/ui/FadeIn";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const accentColors = [
  { name: "Indigo", value: "#4F46E5", tailwind: "bg-indigo-500" },
  { name: "Violet", value: "#8B5CF6", tailwind: "bg-violet-500" },
  { name: "Fuchsia", value: "#D946EF", tailwind: "bg-fuchsia-500" },
  { name: "Pink", value: "#EC4899", tailwind: "bg-pink-500" },
  { name: "Rose", value: "#F43F5E", tailwind: "bg-rose-500" },
  { name: "Amber", value: "#F59E0B", tailwind: "bg-amber-500" },
  { name: "Emerald", value: "#10B981", tailwind: "bg-emerald-500" },
  { name: "Cyan", value: "#06B6D4", tailwind: "bg-cyan-500" },
  { name: "Sky", value: "#0EA5E9", tailwind: "bg-sky-500" },
];

const AdminTheme = () => {
  const queryClient = useQueryClient();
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

  const { data: configData, isLoading } = useQuery({
    queryKey: ['platformConfig'],
    queryFn: async () => {
      const configs = await base44.entities.PlatformConfig.list();
      return configs.find(c => c.config_key === 'main') || null;
    }
  });

  useEffect(() => {
    if (configData) {
      setConfig(prev => ({
        ...prev,
        ...configData
      }));
    }
  }, [configData]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (configData) {
        return base44.entities.PlatformConfig.update(configData.id, data);
      } else {
        return base44.entities.PlatformConfig.create({ 
          config_key: 'main',
          ...data 
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platformConfig'] });
      setHasChanges(false);
      toast.success("Theme settings saved successfully");
    },
    onError: () => {
      toast.error("Failed to save settings");
    }
  });

  const handleChange = (field, value) => {
    setConfig(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    saveMutation.mutate(config);
  };

  return (
    <PageShell
      title="Theme & Branding"
      subtitle="Customize the look and feel of the platform"
      actions={
        hasChanges && (
          <JButton onClick={handleSave} glow>
            <Save className="w-4 h-4 mr-2" />
            Save Changes
          </JButton>
        )
      }
    >
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Branding Section */}
        <SlideUp>
          <JCard>
            <JCardHeader>
              <JCardTitle>Branding</JCardTitle>
              <JCardDescription>Platform name, tagline, and logo</JCardDescription>
            </JCardHeader>
            
            <div className="space-y-4">
              <div>
                <Label>Platform Name</Label>
                <Input
                  value={config.platform_name}
                  onChange={(e) => handleChange('platform_name', e.target.value)}
                  placeholder="Jestfly"
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label>Tagline</Label>
                <Input
                  value={config.tagline}
                  onChange={(e) => handleChange('tagline', e.target.value)}
                  placeholder="Where Artists and Fans Connect"
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label>Logo URL</Label>
                <Input
                  value={config.logo_url}
                  onChange={(e) => handleChange('logo_url', e.target.value)}
                  placeholder="https://..."
                  className="mt-1"
                />
                {config.logo_url && (
                  <div className="mt-2 p-4 bg-surface rounded-lg">
                    <img src={config.logo_url} alt="Logo" className="h-12 object-contain" />
                  </div>
                )}
              </div>
            </div>
          </JCard>
        </SlideUp>

        {/* Theme Mode */}
        <SlideUp delay={0.05}>
          <JCard>
            <JCardHeader>
              <JCardTitle>Theme Mode</JCardTitle>
              <JCardDescription>Light or dark appearance</JCardDescription>
            </JCardHeader>
            
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => handleChange('theme_mode', 'dark')}
                className={cn(
                  "p-6 rounded-xl border-2 transition-all",
                  config.theme_mode === 'dark'
                    ? "border-primary bg-primary/10"
                    : "border-borderSubtle hover:border-primary/50"
                )}
              >
                <Moon className={cn(
                  "w-8 h-8 mx-auto mb-2",
                  config.theme_mode === 'dark' ? "text-primary" : "text-textSecondary"
                )} />
                <p className="font-medium text-textPrimary">Dark</p>
                <p className="text-sm text-textSecondary">Default nebula theme</p>
              </button>
              
              <button
                onClick={() => handleChange('theme_mode', 'light')}
                className={cn(
                  "p-6 rounded-xl border-2 transition-all",
                  config.theme_mode === 'light'
                    ? "border-primary bg-primary/10"
                    : "border-borderSubtle hover:border-primary/50"
                )}
              >
                <Sun className={cn(
                  "w-8 h-8 mx-auto mb-2",
                  config.theme_mode === 'light' ? "text-primary" : "text-textSecondary"
                )} />
                <p className="font-medium text-textPrimary">Light</p>
                <p className="text-sm text-textSecondary">Bright appearance</p>
              </button>
            </div>
          </JCard>
        </SlideUp>

        {/* Accent Color */}
        <SlideUp delay={0.1}>
          <JCard>
            <JCardHeader>
              <JCardTitle className="flex items-center gap-2">
                <Palette className="w-5 h-5" />
                Accent Color
              </JCardTitle>
              <JCardDescription>Primary brand color</JCardDescription>
            </JCardHeader>
            
            <div className="grid grid-cols-3 gap-3">
              {accentColors.map((color) => (
                <button
                  key={color.value}
                  onClick={() => handleChange('accent_color', color.value)}
                  className={cn(
                    "relative p-4 rounded-xl border-2 transition-all",
                    config.accent_color === color.value
                      ? "border-white"
                      : "border-transparent hover:border-white/30"
                  )}
                >
                  <div 
                    className="w-full h-12 rounded-lg mb-2"
                    style={{ backgroundColor: color.value }}
                  />
                  <p className="text-sm text-textPrimary">{color.name}</p>
                  {config.accent_color === color.value && (
                    <div className="absolute top-2 right-2 p-1 bg-white rounded-full">
                      <Check className="w-3 h-3 text-black" />
                    </div>
                  )}
                </button>
              ))}
            </div>
            
            <div className="mt-4">
              <Label>Custom Color</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  type="color"
                  value={config.accent_color}
                  onChange={(e) => handleChange('accent_color', e.target.value)}
                  className="w-16 h-10 p-1"
                />
                <Input
                  value={config.accent_color}
                  onChange={(e) => handleChange('accent_color', e.target.value)}
                  placeholder="#4F46E5"
                  className="flex-1"
                />
              </div>
            </div>
          </JCard>
        </SlideUp>

        {/* Hero Assets */}
        <SlideUp delay={0.15}>
          <JCard>
            <JCardHeader>
              <JCardTitle>Hero Assets</JCardTitle>
              <JCardDescription>Landing page hero media</JCardDescription>
            </JCardHeader>
            
            <div className="space-y-4">
              <div>
                <Label className="flex items-center gap-2">
                  <Video className="w-4 h-4" />
                  Hero Video URL
                </Label>
                <Input
                  value={config.hero_video_url}
                  onChange={(e) => handleChange('hero_video_url', e.target.value)}
                  placeholder="https://..."
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label className="flex items-center gap-2">
                  <Image className="w-4 h-4" />
                  Hero Image URL (fallback)
                </Label>
                <Input
                  value={config.hero_image_url}
                  onChange={(e) => handleChange('hero_image_url', e.target.value)}
                  placeholder="https://..."
                  className="mt-1"
                />
                {config.hero_image_url && (
                  <div className="mt-2 rounded-lg overflow-hidden">
                    <img 
                      src={config.hero_image_url} 
                      alt="Hero" 
                      className="w-full h-32 object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          </JCard>
        </SlideUp>
      </div>
    </PageShell>
  );
};

export default AdminTheme;