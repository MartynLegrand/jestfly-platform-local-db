import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Save, Sparkles, RotateCcw, Wand2, Loader2, Upload } from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import { SlideUp, SlideInRight } from "@/components/ui/FadeIn";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import TokenCard3D from "@/components/ui/TokenCard3D";
import RoleGuard from "@/components/auth/RoleGuard";
import { logAuditEvent, AuditActions } from "@/components/audit/AuditLogger";

const defaultConfig = {
  title: "Cosmic Dreams #001",
  subtitle: "Genesis Collection",
  artistName: "Jestfly",
  badgeLabel: "",
  variant: "collectible",
  mediaUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&h=400&fit=crop",
  accentColor: "indigo",
  utilityText: "",
  isOnChain: false,
  supply: 100,
  editionLabel: "",
  tags: []
};

const variantOptions = [
  { value: "digital_only", label: "Digital Only" },
  { value: "utility_pass", label: "Utility Pass" },
  { value: "ticket", label: "Event Ticket" },
  { value: "collectible", label: "Collectible" }
];

const colorOptions = [
  { value: "indigo", label: "Indigo" },
  { value: "violet", label: "Violet" },
  { value: "fuchsia", label: "Fuchsia" },
  { value: "amber", label: "Amber" },
  { value: "emerald", label: "Emerald" },
  { value: "sky", label: "Sky" }
];

const ArtistNftGenerator = () => {
  const [config, setConfig] = useState(defaultConfig);
  const [tagInput, setTagInput] = useState("");
  const [user, setUser] = useState(null);
  const [generatingImage, setGeneratingImage] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Generate AI image
  const handleGenerateImage = async () => {
    setGeneratingImage(true);
    try {
      const prompt = `Digital art NFT: ${config.title}. Style: futuristic, cyberpunk, neon colors. ${config.variant} themed. High quality, detailed, vibrant.`;
      const { url } = await base44.integrations.Core.GenerateImage({ prompt });
      setConfig(prev => ({ ...prev, mediaUrl: url }));
      toast.success("Image generated!");
    } catch (err) {
      toast.error("Failed to generate image");
    }
    setGeneratingImage(false);
  };

  // Save to JestToken entity
  const saveMutation = useMutation({
    mutationFn: async () => {
      const token = await base44.entities.JestToken.create({
        name: config.title,
        description: config.utilityText || config.subtitle,
        image_url: config.mediaUrl,
        artist_id: user?.email,
        artist_name: config.artistName,
        token_type: config.variant === 'utility_pass' ? 'access_pass' : 
                   config.variant === 'ticket' ? 'access_pass' : 'collectible',
        rarity: config.tags.includes('legendary') ? 'legendary' : 
                config.tags.includes('epic') ? 'epic' : 
                config.tags.includes('rare') ? 'rare' : 'common',
        total_editions: config.supply,
        is_for_sale: false,
        metadata: {
          accentColor: config.accentColor,
          badgeLabel: config.badgeLabel,
          isOnChain: config.isOnChain,
          tags: config.tags
        }
      });
      
      // Audit log
      await logAuditEvent(AuditActions.CREATE_NFT, {
        entityType: 'JestToken',
        entityId: token.id,
        details: {
          name: config.title,
          variant: config.variant,
          supply: config.supply
        },
        persona: 'artist'
      });
      
      return token;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-tokens']);
      toast.success("NFT saved to your collection!");
    },
    onError: () => toast.error("Failed to save NFT")
  });

  const handleChange = (field, value) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !config.tags.includes(tagInput.trim())) {
      setConfig(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput("");
    }
  };

  const handleRemoveTag = (tag) => {
    setConfig(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }));
  };

  const handleCopyJson = () => {
    const json = JSON.stringify(config, null, 2);
    navigator.clipboard.writeText(json);
    toast.success("Configuration copied to clipboard!");
  };

  const handleSave = () => {
    saveMutation.mutate();
  };

  const handleReset = () => {
    setConfig(defaultConfig);
    toast.info("Configuration reset to defaults");
  };

  return (
    <PageShell
      title="NFT Card Lab"
      subtitle="Design and preview JestToken cards"
      maxWidth="7xl"
    >
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Form Section */}
        <div className="space-y-6">
          <SlideUp>
            <JCard>
              <JCardHeader>
                <JCardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  Token Details
                </JCardTitle>
                <JCardDescription>Configure your JestToken card</JCardDescription>
              </JCardHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Token Title</Label>
                    <Input
                      value={config.title}
                      onChange={(e) => handleChange('title', e.target.value)}
                      placeholder="Cosmic Dreams #001"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>Subtitle / Collection</Label>
                    <Input
                      value={config.subtitle}
                      onChange={(e) => handleChange('subtitle', e.target.value)}
                      placeholder="Genesis Collection"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Artist Name</Label>
                    <Input
                      value={config.artistName}
                      onChange={(e) => handleChange('artistName', e.target.value)}
                      placeholder="Jestfly"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>Badge Label (optional)</Label>
                    <Input
                      value={config.badgeLabel}
                      onChange={(e) => handleChange('badgeLabel', e.target.value)}
                      placeholder="Limited Edition"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Variant</Label>
                    <Select
                      value={config.variant}
                      onValueChange={(value) => handleChange('variant', value)}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {variantOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Accent Color</Label>
                    <Select
                      value={config.accentColor}
                      onValueChange={(value) => handleChange('accentColor', value)}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {colorOptions.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Artwork URL</Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      value={config.mediaUrl}
                      onChange={(e) => handleChange('mediaUrl', e.target.value)}
                      placeholder="https://..."
                      className="flex-1"
                    />
                    <JButton 
                      variant="outline" 
                      onClick={handleGenerateImage}
                      disabled={generatingImage}
                    >
                      {generatingImage ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Wand2 className="h-4 w-4" />
                      )}
                    </JButton>
                  </div>
                  <p className="text-xs text-textSecondary mt-1">Or click the wand to generate with AI</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Supply</Label>
                    <Input
                      type="number"
                      value={config.supply}
                      onChange={(e) => handleChange('supply', parseInt(e.target.value) || 0)}
                      placeholder="100"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>Edition Label (optional)</Label>
                    <Input
                      value={config.editionLabel}
                      onChange={(e) => handleChange('editionLabel', e.target.value)}
                      placeholder="1 of 100"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label>Utility Description (optional)</Label>
                  <Textarea
                    value={config.utilityText}
                    onChange={(e) => handleChange('utilityText', e.target.value)}
                    placeholder="Holders get exclusive access to..."
                    className="mt-1"
                    rows={3}
                  />
                </div>

                <div className="flex items-center justify-between p-3 bg-surface rounded-lg">
                  <div>
                    <Label>On-Chain</Label>
                    <p className="text-xs text-textSecondary">Mark as blockchain-verified</p>
                  </div>
                  <Switch
                    checked={config.isOnChain}
                    onCheckedChange={(checked) => handleChange('isOnChain', checked)}
                  />
                </div>

                {/* Tags */}
                <div>
                  <Label>Tags</Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      placeholder="Add tag..."
                      onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                    />
                    <JButton variant="outline" onClick={handleAddTag}>Add</JButton>
                  </div>
                  {config.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {config.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-1 bg-primary/20 text-primary text-xs rounded-full cursor-pointer hover:bg-primary/30"
                          onClick={() => handleRemoveTag(tag)}
                        >
                          {tag} ×
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </JCard>
          </SlideUp>

          {/* Actions */}
          <SlideUp delay={0.1}>
            <div className="flex flex-wrap gap-3">
              <JButton onClick={handleCopyJson} variant="secondary">
                <Copy className="w-4 h-4 mr-2" />
                Copy JSON
              </JButton>
              <JButton onClick={handleSave} glow disabled={saveMutation.isPending}>
                {saveMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save to Collection
              </JButton>
              <JButton onClick={handleReset} variant="ghost">
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset
              </JButton>
            </div>
          </SlideUp>
        </div>

        {/* Preview Section */}
        <div className="lg:sticky lg:top-8">
          <SlideInRight>
            <JCard variant="glass" className="p-8">
              <h3 className="text-lg font-semibold text-textPrimary mb-6 text-center">
                Live Preview
              </h3>
              <div className="flex justify-center">
                <TokenCard3D
                  title={config.title}
                  subtitle={config.subtitle}
                  artistName={config.artistName}
                  badgeLabel={config.badgeLabel}
                  variant={config.variant}
                  mediaUrl={config.mediaUrl}
                  accentColor={config.accentColor}
                  utilityText={config.utilityText}
                  isOnChain={config.isOnChain}
                  supply={config.supply}
                  editionLabel={config.editionLabel}
                  tags={config.tags}
                  size="large"
                />
              </div>
              <p className="text-center text-textSecondary text-sm mt-6">
                Move your mouse over the card to see the 3D effect
              </p>
            </JCard>
          </SlideInRight>
        </div>
      </div>
    </PageShell>
  );
};

// Wrap with role guard - only artists and admins can access
const GuardedArtistNftGenerator = () => (
  <RoleGuard allowedRoles={["artist", "admin"]}>
    <ArtistNftGenerator />
  </RoleGuard>
);

export default GuardedArtistNftGenerator;