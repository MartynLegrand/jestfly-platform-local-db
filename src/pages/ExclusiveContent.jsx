import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Lock, Play, Eye, Heart, Crown, Sparkles, Shield } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { exclusiveContentService } from "@/components/services/ExclusiveContentService";

const CONTENT_TYPE_ICONS = {
  video: Play,
  music: Play,
  image: Eye,
  document: Eye,
  other: Eye,
};

export default function ExclusiveContent() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: accessibleContent = [], isLoading } = useQuery({
    queryKey: ['accessible-content', user?.email],
    queryFn: () => exclusiveContentService.getUserAccessibleContent(user.email, 50),
    enabled: !!user?.email,
  });

  const videoContent = accessibleContent.filter(c => c.content_type === 'video');
  const musicContent = accessibleContent.filter(c => c.content_type === 'music');
  const imageContent = accessibleContent.filter(c => c.content_type === 'image');

  return (
    <PageShell
      title="Conteúdo Exclusivo"
      subtitle="Acesse conteúdo especial com suas memberships e NFTs"
    >
      <div className="space-y-6">
        <GlassBanner
          icon={Crown}
          title="Área VIP"
          subtitle={`${accessibleContent.length} itens disponíveis para você`}
          gradient="from-amber-500/20 via-purple-500/10 to-transparent"
          iconColor="text-amber-400"
          iconBg="bg-amber-500/20"
        />

        <Tabs defaultValue="all">
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="all">
              <Sparkles className="w-4 h-4 mr-2" />
              Tudo ({accessibleContent.length})
            </TabsTrigger>
            <TabsTrigger value="videos">
              <Play className="w-4 h-4 mr-2" />
              Vídeos ({videoContent.length})
            </TabsTrigger>
            <TabsTrigger value="music">
              <Play className="w-4 h-4 mr-2" />
              Música ({musicContent.length})
            </TabsTrigger>
            <TabsTrigger value="images">
              <Eye className="w-4 h-4 mr-2" />
              Imagens ({imageContent.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-4">
            {isLoading ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1,2,3].map(i => (
                  <div key={i} className="h-64 bg-surface animate-pulse rounded-xl" />
                ))}
              </div>
            ) : accessibleContent.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Lock className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textPrimary font-medium mb-2">Nenhum conteúdo exclusivo disponível</p>
                <p className="text-textSecondary text-sm">
                  Entre em um Fan Club ou adquira NFTs para desbloquear conteúdo especial
                </p>
              </GlassCard>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {accessibleContent.map((content, idx) => (
                  <ContentCard key={content.id} content={content} index={idx} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="videos" className="mt-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {videoContent.map((content, idx) => (
                <ContentCard key={content.id} content={content} index={idx} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="music" className="mt-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {musicContent.map((content, idx) => (
                <ContentCard key={content.id} content={content} index={idx} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="images" className="mt-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {imageContent.map((content, idx) => (
                <ContentCard key={content.id} content={content} index={idx} />
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </PageShell>
  );
}

function ContentCard({ content, index }) {
  const Icon = CONTENT_TYPE_ICONS[content.content_type] || Eye;

  const accessBadges = {
    fanclub_member: { label: 'Fan Club', variant: 'info' },
    nft_holder: { label: 'NFT Holder', variant: 'success' },
    badge_holder: { label: 'Badge', variant: 'warning' },
    owner: { label: 'Criador', variant: 'default' },
  };

  const badge = accessBadges[content.accessReason] || accessBadges.fanclub_member;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard hover className="cursor-pointer group">
        <div className="relative aspect-video rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 overflow-hidden mb-3">
          {content.thumbnail_url ? (
            <img 
              src={content.thumbnail_url} 
              alt={content.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Icon className="w-12 h-12 text-gray-600" />
            </div>
          )}

          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <Play className="w-6 h-6 text-white fill-white" />
            </div>
          </div>

          <div className="absolute top-2 left-2">
            <JBadge variant={badge.variant} size="sm">
              <Crown className="w-3 h-3 mr-1" />
              {badge.label}
            </JBadge>
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-textPrimary truncate group-hover:text-primary transition-colors">
            {content.title}
          </h4>
          <p className="text-sm text-textSecondary">{content.artist_name}</p>

          {content.description && (
            <p className="text-xs text-textSecondary mt-2 line-clamp-2">
              {content.description}
            </p>
          )}

          <div className="flex items-center gap-3 mt-3 text-xs text-textSecondary">
            <span className="flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {content.views_count || 0}
            </span>
            <span className="flex items-center gap-1">
              <Heart className="w-3 h-3" />
              {content.likes_count || 0}
            </span>
            <JBadge variant="outline" size="sm">{content.content_type}</JBadge>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}