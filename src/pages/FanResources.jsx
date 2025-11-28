import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { 
  BookOpen, Download, FileText, Video, Music, 
  Image, Search, Filter, ExternalLink, Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const TYPE_CONFIG = {
  guide: { icon: BookOpen, label: 'Guia', color: 'text-blue-400', bg: 'bg-blue-500/20' },
  video: { icon: Video, label: 'Vídeo', color: 'text-red-400', bg: 'bg-red-500/20' },
  audio: { icon: Music, label: 'Áudio', color: 'text-green-400', bg: 'bg-green-500/20' },
  media: { icon: Image, label: 'Mídia', color: 'text-purple-400', bg: 'bg-purple-500/20' },
  document: { icon: FileText, label: 'Documento', color: 'text-amber-400', bg: 'bg-amber-500/20' },
};

function ResourceCard({ resource, onDownload }) {
  const config = TYPE_CONFIG[resource.type] || TYPE_CONFIG.document;
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
    >
      <GlassCard hover glow glowColor="purple">
        <div className="flex items-start gap-4">
          <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center shrink-0", config.bg)}>
            <Icon className={cn("h-6 w-6", config.color)} />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <h4 className="font-semibold text-white line-clamp-1">{resource.title}</h4>
              {resource.featured && (
                <JBadge className="bg-amber-500/20 text-amber-400 shrink-0">Destaque</JBadge>
              )}
            </div>
            
            {resource.description && (
              <p className="text-sm text-gray-400 line-clamp-2 mb-3">{resource.description}</p>
            )}
            
            <div className="flex items-center gap-4 text-xs text-gray-500 mb-4">
              <span className="flex items-center gap-1">
                <Download className="h-3 w-3" />
                {resource.downloads || 0} downloads
              </span>
              {resource.format && (
                <JBadge variant="secondary" size="sm">{resource.format.toUpperCase()}</JBadge>
              )}
              {resource.size && <span>{resource.size}</span>}
            </div>

            {resource.tags?.length > 0 && (
              <div className="flex gap-1 flex-wrap mb-4">
                {resource.tags.slice(0, 3).map(tag => (
                  <JBadge key={tag} variant="outline" size="sm">{tag}</JBadge>
                ))}
              </div>
            )}
            
            <JButton 
              className="w-full gap-2" 
              onClick={() => onDownload(resource)}
            >
              <Download className="h-4 w-4" />
              Download
            </JButton>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}

export default function FanResources() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');

  const { data: resources = [], isLoading } = useQuery({
    queryKey: ['resources'],
    queryFn: () => base44.entities.Resource.filter({ status: 'active' }, '-created_date'),
  });

  const filteredResources = resources.filter(r => {
    const matchSearch = !search || 
      r.title?.toLowerCase().includes(search.toLowerCase()) ||
      r.description?.toLowerCase().includes(search.toLowerCase());
    const matchType = type === 'all' || r.type === type;
    return matchSearch && matchType;
  });

  const featuredResources = resources.filter(r => r.featured);

  const handleDownload = async (resource) => {
    // Increment download count
    await base44.entities.Resource.update(resource.id, {
      downloads: (resource.downloads || 0) + 1
    });

    // Open download
    if (resource.file_url) {
      window.open(resource.file_url, '_blank');
    }
  };

  const stats = {
    total: resources.length,
    guides: resources.filter(r => r.type === 'guide').length,
    videos: resources.filter(r => r.type === 'video').length,
    downloads: resources.reduce((sum, r) => sum + (r.downloads || 0), 0),
  };

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={BookOpen}
          title="Recursos"
          subtitle="Guias, tutoriais, templates e materiais exclusivos para artistas e fãs"
          gradient="from-blue-500/20 via-purple-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: stats.total, icon: FileText, color: 'text-purple-400', bg: 'bg-purple-500/20' },
            { label: 'Guias', value: stats.guides, icon: BookOpen, color: 'text-blue-400', bg: 'bg-blue-500/20' },
            { label: 'Vídeos', value: stats.videos, icon: Video, color: 'text-red-400', bg: 'bg-red-500/20' },
            { label: 'Downloads', value: stats.downloads, icon: Download, color: 'text-green-400', bg: 'bg-green-500/20' },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <GlassCard className="text-center">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2", stat.bg)}>
                  <stat.icon className={cn("h-5 w-5", stat.color)} />
                </div>
                <p className="text-xs text-gray-500">{stat.label}</p>
                <p className={cn("text-xl font-bold", stat.color)}>{stat.value}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        {/* Featured */}
        {featuredResources.length > 0 && (
          <div>
            <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
              <Eye className="h-5 w-5 text-amber-400" />
              Em Destaque
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {featuredResources.slice(0, 2).map(resource => (
                <ResourceCard 
                  key={resource.id} 
                  resource={resource} 
                  onDownload={handleDownload}
                />
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <GlassCard>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <Tabs value={type} onValueChange={setType}>
              <TabsList className="bg-white/5">
                <TabsTrigger value="all">Todos</TabsTrigger>
                <TabsTrigger value="guide">Guias</TabsTrigger>
                <TabsTrigger value="video">Vídeos</TabsTrigger>
                <TabsTrigger value="audio">Áudios</TabsTrigger>
                <TabsTrigger value="document">Docs</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Buscar recursos..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 bg-white/5 border-white/10"
              />
            </div>
          </div>
        </GlassCard>

        {/* Resources Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-48 bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredResources.length === 0 ? (
          <GlassCard className="text-center py-16">
            <FileText className="h-16 w-16 text-gray-700 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-white mb-2">Nenhum recurso encontrado</h4>
            <p className="text-gray-500">Tente uma busca diferente ou mude os filtros</p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AnimatePresence>
              {filteredResources.map((resource, idx) => (
                <motion.div
                  key={resource.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <ResourceCard resource={resource} onDownload={handleDownload} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}