import React from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Palette, Type, Box, Sparkles, MousePointer, 
  Layers, Circle, Square, Zap, Save
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import StatCard from "@/components/ui/StatCard";
import DottedGlowBackground from "@/components/ui/DottedGlowBackground";
import { SlideUp } from "@/components/ui/FadeIn";
import RoleGuard from "@/components/auth/RoleGuard";
import { toast } from "sonner";

const colors = [
  { name: "Primary", var: "--primary", hex: "#4F46E5" },
  { name: "Background", var: "--background", hex: "#050509" },
  { name: "Surface", var: "--surface", hex: "#101018" },
  { name: "Text Primary", var: "--textPrimary", hex: "#F5F5F7" },
  { name: "Text Secondary", var: "--textSecondary", hex: "#A0A0AA" },
  { name: "Success", var: "--accentSuccess", hex: "#22c55e" },
  { name: "Warning", var: "--accentWarning", hex: "#eab308" },
  { name: "Danger", var: "--accentDanger", hex: "#ef4444" },
];

const AdminDesignSystem = () => {
  // Fetch platform config to show current theme
  const { data: configs = [] } = useQuery({
    queryKey: ['platform-config'],
    queryFn: () => base44.entities.PlatformConfig.filter({ config_key: 'main' }),
  });

  const currentConfig = configs[0];

  return (
    <RoleGuard allowedRoles={["admin"]}>
    <PageShell
      title="Design System"
      subtitle="JestUI component library reference"
    >
      {/* Colors */}
      <SectionBlock title="Colors" description="Platform color palette">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {colors.map((color) => (
            <SlideUp key={color.name}>
              <JCard className="p-4">
                <div 
                  className="h-16 rounded-lg mb-3 border border-borderSubtle"
                  style={{ backgroundColor: color.hex }}
                />
                <p className="font-medium text-textPrimary text-sm">{color.name}</p>
                <p className="text-xs text-textSecondary">{color.hex}</p>
              </JCard>
            </SlideUp>
          ))}
        </div>
      </SectionBlock>

      {/* Typography */}
      <SectionBlock title="Typography" description="Font styles and hierarchy">
        <JCard>
          <div className="space-y-6">
            <div>
              <p className="text-xs text-textSecondary mb-1">Display / Hero</p>
              <p className="text-5xl font-bold text-textPrimary">Jestfly Platform</p>
            </div>
            <div>
              <p className="text-xs text-textSecondary mb-1">Heading 1</p>
              <h1 className="text-3xl font-bold text-textPrimary">Page Title</h1>
            </div>
            <div>
              <p className="text-xs text-textSecondary mb-1">Heading 2</p>
              <h2 className="text-2xl font-semibold text-textPrimary">Section Title</h2>
            </div>
            <div>
              <p className="text-xs text-textSecondary mb-1">Heading 3</p>
              <h3 className="text-lg font-semibold text-textPrimary">Card Title</h3>
            </div>
            <div>
              <p className="text-xs text-textSecondary mb-1">Body</p>
              <p className="text-textPrimary">Regular body text for content and descriptions.</p>
            </div>
            <div>
              <p className="text-xs text-textSecondary mb-1">Small / Caption</p>
              <p className="text-sm text-textSecondary">Secondary text, labels, and metadata.</p>
            </div>
          </div>
        </JCard>
      </SectionBlock>

      {/* Buttons */}
      <SectionBlock title="Buttons" description="Interactive button variants">
        <JCard>
          <div className="flex flex-wrap gap-4">
            <JButton>Default</JButton>
            <JButton glow>With Glow</JButton>
            <JButton variant="secondary">Secondary</JButton>
            <JButton variant="outline">Outline</JButton>
            <JButton variant="ghost">Ghost</JButton>
            <JButton variant="success">Success</JButton>
            <JButton variant="danger">Danger</JButton>
          </div>
          <div className="flex flex-wrap gap-4 mt-4">
            <JButton size="sm">Small</JButton>
            <JButton size="default">Default</JButton>
            <JButton size="lg">Large</JButton>
          </div>
        </JCard>
      </SectionBlock>

      {/* Badges */}
      <SectionBlock title="Badges" description="Status and label badges">
        <JCard>
          <div className="flex flex-wrap gap-3">
            <JBadge>Default</JBadge>
            <JBadge variant="secondary">Secondary</JBadge>
            <JBadge variant="success">Success</JBadge>
            <JBadge variant="warning">Warning</JBadge>
            <JBadge variant="danger">Danger</JBadge>
            <JBadge variant="info">Info</JBadge>
            <JBadge variant="outline">Outline</JBadge>
          </div>
          <div className="flex flex-wrap gap-3 mt-4">
            <JBadge size="sm">Small</JBadge>
            <JBadge size="default">Default</JBadge>
            <JBadge size="lg">Large</JBadge>
          </div>
        </JCard>
      </SectionBlock>

      {/* Inputs */}
      <SectionBlock title="Inputs" description="Form input components">
        <JCard>
          <div className="grid md:grid-cols-2 gap-4 max-w-2xl">
            <JInput placeholder="Default input" />
            <JInput label="With Label" placeholder="Enter value" />
            <JInput icon={Sparkles} placeholder="With icon" />
            <JInput error="This field has an error" placeholder="With error" />
          </div>
        </JCard>
      </SectionBlock>

      {/* Cards */}
      <SectionBlock title="Cards" description="Container components">
        <div className="grid md:grid-cols-3 gap-4">
          <JCard>
            <JCardHeader>
              <JCardTitle>Default Card</JCardTitle>
              <JCardDescription>Standard card variant</JCardDescription>
            </JCardHeader>
            <p className="text-sm text-textSecondary">Card content goes here.</p>
          </JCard>
          <JCard variant="elevated">
            <JCardHeader>
              <JCardTitle>Elevated Card</JCardTitle>
              <JCardDescription>With shadow</JCardDescription>
            </JCardHeader>
            <p className="text-sm text-textSecondary">Card content goes here.</p>
          </JCard>
          <JCard variant="glass">
            <JCardHeader>
              <JCardTitle>Glass Card</JCardTitle>
              <JCardDescription>Frosted glass effect</JCardDescription>
            </JCardHeader>
            <p className="text-sm text-textSecondary">Card content goes here.</p>
          </JCard>
        </div>
      </SectionBlock>

      {/* Stat Cards */}
      <SectionBlock title="Stat Cards" description="Metrics display">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="Total Users" value="15,234" icon={Sparkles} change="+12%" changeType="positive" />
          <StatCard title="Revenue" value="$125K" icon={Zap} change="-5%" changeType="negative" />
          <StatCard title="Active" value="2,847" icon={Circle} />
          <StatCard title="Growth" value="18%" icon={Layers} change="+3%" changeType="positive" />
        </div>
      </SectionBlock>

      {/* Avatars */}
      <SectionBlock title="Avatars" description="User profile images">
        <JCard>
          <div className="flex items-center gap-4">
            <JAvatar fallback="John Doe" size="sm" />
            <JAvatar fallback="Jane Smith" size="default" />
            <JAvatar fallback="Alex M" size="lg" />
            <JAvatar fallback="Luna Star" size="xl" status="online" />
            <JAvatar 
              src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80" 
              fallback="User"
              size="lg"
              status="online"
            />
          </div>
        </JCard>
      </SectionBlock>

      {/* Background Effects */}
      <SectionBlock title="Background Effects" description="Decorative backgrounds">
        <div className="grid md:grid-cols-2 gap-4">
          <DottedGlowBackground className="rounded-xl border border-borderSubtle p-8">
            <h3 className="text-lg font-semibold text-textPrimary mb-2">Dotted Glow Background</h3>
            <p className="text-sm text-textSecondary">Used for hero sections and feature highlights.</p>
          </DottedGlowBackground>
          <div className="relative rounded-xl border border-borderSubtle p-8 overflow-hidden bg-surface">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-purple-500/10" />
            <div className="relative">
              <h3 className="text-lg font-semibold text-textPrimary mb-2">Gradient Background</h3>
              <p className="text-sm text-textSecondary">Subtle gradient for depth.</p>
            </div>
          </div>
        </div>
      </SectionBlock>
    </PageShell>
  );
};

      {/* Current Theme Info */}
      {currentConfig && (
        <SectionBlock title="Current Platform Theme">
          <JCard className="p-4">
            <div className="flex items-center gap-4">
              <div 
                className="w-12 h-12 rounded-lg border border-borderSubtle"
                style={{ backgroundColor: currentConfig.accent_color || '#4F46E5' }}
              />
              <div>
                <p className="font-medium text-textPrimary">{currentConfig.platform_name || 'Jestfly'}</p>
                <p className="text-sm text-textSecondary">
                  Theme: {currentConfig.theme_mode || 'dark'} • 
                  Accent: {currentConfig.accent_color || '#4F46E5'}
                </p>
              </div>
            </div>
          </JCard>
        </SectionBlock>
      )}
    </RoleGuard>
  );
};

export default AdminDesignSystem;