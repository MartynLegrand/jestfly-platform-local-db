import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
  Video, Plus, Play, Pause, Eye, Users, Clock, Calendar,
  Settings, Trash2, Edit2, Copy, ExternalLink, Radio,
  Mic, Signal, Star, Lock, Coins, MoreVertical, RefreshCw
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { liveService } from '@/components/live/LiveService';

const CATEGORIES = [
  { value: 'performance', label: 'Performance', icon: Mic },
  { value: 'talk', label: 'Talk Show', icon: Users },
  { value: 'tutorial', label: 'Tutorial', icon: Video },
  { value: 'qa', label: 'Q&A', icon: Users },
  { value: 'listening_party', label: 'Listening Party', icon: Radio },
  { value: 'behind_scenes', label: 'Behind Scenes', icon: Video },
  { value: 'premiere', label: 'Premiere', icon: Star },
  { value: 'other', label: 'Outro', icon: Video },
];

const STATUS_CONFIG = {
  scheduled: { label: 'Agendada', color: 'text-blue-400', bg: 'bg-blue-500/20' },
  live: { label: 'AO VIVO', color: 'text-red-400', bg: 'bg-red-500/20', pulse: true },
  ended: { label: 'Encerrada', color: 'text-gray-400', bg: 'bg-gray-500/20' },
  cancelled: { label: 'Cancelada', color: 'text-orange-400', bg: 'bg-orange-500/20' },
};

export default function AdminLive() {
  const [activeTab, setActiveTab] = useState('streams');
  const [showModal, setShowModal] = useState(false);
  const [editingStream, setEditingStream] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'performance',
    visibility: 'public',
    scheduled_start: '',
    chat_enabled: true,
    chat_mode: 'open',
    ticket_price: 0,
    is_featured: false,
  });

  const queryClient = useQueryClient();

  // Fetch streams
  const { data: streams = [], isLoading } = useQuery({
    queryKey: ['admin-streams'],
    queryFn: () => base44.entities.LiveStream.list('-created_date'),
  });

  // Mutations
  const createStream = useMutation({
    mutationFn: (data) => liveService.createStream(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-streams']);
      setShowModal(false);
      resetForm();
      toast.success('Live criada!');
    },
  });

  const updateStream = useMutation({
    mutationFn: ({ id, data }) => base44.entities.LiveStream.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-streams']);
      setShowModal(false);
      setEditingStream(null);
      toast.success('Live atualizada!');
    },
  });

  const deleteStream = useMutation({
    mutationFn: (id) => base44.entities.LiveStream.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-streams']);
      toast.success('Live excluída');
    },
  });

  const startStream = useMutation({
    mutationFn: (id) => liveService.startStream(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-streams']);
      toast.success('Live iniciada!');
    },
  });

  const endStream = useMutation({
    mutationFn: (id) => liveService.endStream(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-streams']);
      toast.success('Live encerrada');
    },
  });

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      category: 'performance',
      visibility: 'public',
      scheduled_start: '',
      chat_enabled: true,
      chat_mode: 'open',
      ticket_price: 0,
      is_featured: false,
    });
  };

  const handleEdit = (stream) => {
    setEditingStream(stream);
    setFormData({
      title: stream.title,
      description: stream.description || '',
      category: stream.category,
      visibility: stream.visibility,
      scheduled_start: stream.scheduled_start || '',
      chat_enabled: stream.chat_enabled,
      chat_mode: stream.chat_mode,
      ticket_price: stream.ticket_price || 0,
      is_featured: stream.is_featured,
    });
    setShowModal(true);
  };

  const handleSubmit = () => {
    if (editingStream) {
      updateStream.mutate({ id: editingStream.id, data: formData });
    } else {
      createStream.mutate(formData);
    }
  };

  const copyStreamKey = (key) => {
    navigator.clipboard.writeText(key);
    toast.success('Stream key copiada!');
  };

  // Stats
  const stats = {
    total: streams.length,
    live: streams.filter(s => s.status === 'live').length,
    scheduled: streams.filter(s => s.status === 'scheduled').length,
    totalViews: streams.reduce((sum, s) => sum + (s.total_views || 0), 0),
  };

  // Grouped streams
  const liveStreams = streams.filter(s => s.status === 'live');
  const scheduledStreams = streams.filter(s => s.status === 'scheduled');
  const pastStreams = streams.filter(s => s.status === 'ended' || s.status === 'cancelled');

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Video}
          title="Live Streaming"
          subtitle="Gerencie transmissões ao vivo e grave conteúdo"
          gradient="from-red-500/20 via-pink-500/10 to-transparent"
          iconColor="text-red-400"
          iconBg="bg-red-500/20"
          action={
            <JButton glow onClick={() => { resetForm(); setEditingStream(null); setShowModal(true); }}>
              <Plus className="h-4 w-4 mr-2" />
              Nova Live
            </JButton>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <GlassCard padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <Video className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.total}</p>
                <p className="text-xs text-gray-500">Total Lives</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-500/20 animate-pulse">
                <Signal className="h-5 w-5 text-red-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.live}</p>
                <p className="text-xs text-gray-500">Ao Vivo</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <Calendar className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.scheduled}</p>
                <p className="text-xs text-gray-500">Agendadas</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/20">
                <Eye className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.totalViews.toLocaleString()}</p>
                <p className="text-xs text-gray-500">Views Totais</p>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Live Now */}
        {liveStreams.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Signal className="h-5 w-5 text-red-400 animate-pulse" />
              Ao Vivo Agora
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              {liveStreams.map(stream => (
                <StreamCard 
                  key={stream.id} 
                  stream={stream}
                  onEdit={() => handleEdit(stream)}
                  onEnd={() => endStream.mutate(stream.id)}
                  onCopyKey={() => copyStreamKey(stream.stream_key)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white/5 border border-white/10 p-1">
            <TabsTrigger value="streams" className="data-[state=active]:bg-purple-500 rounded-lg">
              <Video className="h-4 w-4 mr-2" />
              Todas Lives
            </TabsTrigger>
            <TabsTrigger value="scheduled" className="data-[state=active]:bg-purple-500 rounded-lg">
              <Calendar className="h-4 w-4 mr-2" />
              Agendadas ({scheduledStreams.length})
            </TabsTrigger>
            <TabsTrigger value="past" className="data-[state=active]:bg-purple-500 rounded-lg">
              <Clock className="h-4 w-4 mr-2" />
              Anteriores ({pastStreams.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="streams" className="space-y-4 mt-4">
            {isLoading ? (
              <LoadingState />
            ) : streams.length === 0 ? (
              <EmptyState onAction={() => setShowModal(true)} />
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {streams.map(stream => (
                  <StreamCard 
                    key={stream.id} 
                    stream={stream}
                    onEdit={() => handleEdit(stream)}
                    onStart={() => startStream.mutate(stream.id)}
                    onEnd={() => endStream.mutate(stream.id)}
                    onDelete={() => deleteStream.mutate(stream.id)}
                    onCopyKey={() => copyStreamKey(stream.stream_key)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="scheduled" className="mt-4">
            {scheduledStreams.length === 0 ? (
              <EmptyState message="Nenhuma live agendada" onAction={() => setShowModal(true)} />
            ) : (
              <div className="space-y-3">
                {scheduledStreams.map(stream => (
                  <ScheduledStreamRow 
                    key={stream.id} 
                    stream={stream}
                    onEdit={() => handleEdit(stream)}
                    onStart={() => startStream.mutate(stream.id)}
                    onDelete={() => deleteStream.mutate(stream.id)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="past" className="mt-4">
            {pastStreams.length === 0 ? (
              <EmptyState message="Nenhuma live anterior" />
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pastStreams.map(stream => (
                  <StreamCard 
                    key={stream.id} 
                    stream={stream}
                    onDelete={() => deleteStream.mutate(stream.id)}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Create/Edit Modal */}
        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="bg-[#0a0a12] border-white/10 text-white max-w-xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingStream ? 'Editar Live' : 'Nova Live'}
              </DialogTitle>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div>
                <Label>Título</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Nome da live"
                  className="bg-white/5 border-white/10"
                />
              </div>

              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Sobre o que será a live..."
                  className="bg-white/5 border-white/10"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Categoria</Label>
                  <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(c => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Visibilidade</Label>
                  <Select value={formData.visibility} onValueChange={(v) => setFormData({ ...formData, visibility: v })}>
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">Pública</SelectItem>
                      <SelectItem value="followers">Seguidores</SelectItem>
                      <SelectItem value="subscribers">Assinantes</SelectItem>
                      <SelectItem value="private">Privada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Agendar para</Label>
                <Input
                  type="datetime-local"
                  value={formData.scheduled_start}
                  onChange={(e) => setFormData({ ...formData, scheduled_start: e.target.value })}
                  className="bg-white/5 border-white/10"
                />
                <p className="text-xs text-gray-500 mt-1">Deixe vazio para iniciar imediatamente</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Preço (JestCoin)</Label>
                  <Input
                    type="number"
                    value={formData.ticket_price}
                    onChange={(e) => setFormData({ ...formData, ticket_price: parseInt(e.target.value) || 0 })}
                    className="bg-white/5 border-white/10"
                    min={0}
                  />
                  <p className="text-xs text-gray-500 mt-1">0 = Grátis</p>
                </div>
                <div>
                  <Label>Modo do Chat</Label>
                  <Select value={formData.chat_mode} onValueChange={(v) => setFormData({ ...formData, chat_mode: v })}>
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Aberto</SelectItem>
                      <SelectItem value="followers_only">Só Seguidores</SelectItem>
                      <SelectItem value="subscribers_only">Só Assinantes</SelectItem>
                      <SelectItem value="slow_mode">Modo Lento</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.chat_enabled}
                    onCheckedChange={(v) => setFormData({ ...formData, chat_enabled: v })}
                  />
                  <Label>Chat habilitado</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_featured}
                    onCheckedChange={(v) => setFormData({ ...formData, is_featured: v })}
                  />
                  <Label>Destaque</Label>
                </div>
              </div>
            </div>

            <DialogFooter>
              <JButton variant="ghost" onClick={() => setShowModal(false)}>Cancelar</JButton>
              <JButton glow onClick={handleSubmit} disabled={!formData.title}>
                {editingStream ? 'Salvar' : 'Criar Live'}
              </JButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

// Stream Card Component
function StreamCard({ stream, onEdit, onStart, onEnd, onDelete, onCopyKey }) {
  const statusConfig = STATUS_CONFIG[stream.status];
  const category = CATEGORIES.find(c => c.value === stream.category);
  const CategoryIcon = category?.icon || Video;

  return (
    <GlassCard hover className="relative overflow-hidden">
      {/* Thumbnail */}
      <div className="relative aspect-video bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-lg mb-3 overflow-hidden">
        {stream.thumbnail_url ? (
          <img src={stream.thumbnail_url} alt={stream.title} className="w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Video className="h-12 w-12 text-gray-600" />
          </div>
        )}

        {/* Status badge */}
        <div className={cn(
          "absolute top-2 left-2 px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1",
          statusConfig.bg, statusConfig.color
        )}>
          {statusConfig.pulse && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
          {statusConfig.label}
        </div>

        {/* Viewers */}
        {stream.status === 'live' && (
          <div className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/60 text-xs text-white flex items-center gap-1">
            <Eye className="h-3 w-3" />
            {stream.viewer_count || 0}
          </div>
        )}

        {/* Featured */}
        {stream.is_featured && (
          <Star className="absolute top-2 right-2 h-5 w-5 text-amber-400 fill-amber-400" />
        )}
      </div>

      {/* Info */}
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="font-semibold text-white truncate">{stream.title}</h4>
            <p className="text-xs text-gray-500">{stream.artist_name}</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <JButton variant="ghost" size="icon" className="shrink-0">
                <MoreVertical className="h-4 w-4" />
              </JButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onEdit && stream.status !== 'ended' && (
                <DropdownMenuItem onClick={onEdit}>
                  <Edit2 className="h-4 w-4 mr-2" />
                  Editar
                </DropdownMenuItem>
              )}
              {onCopyKey && stream.stream_key && (
                <DropdownMenuItem onClick={onCopyKey}>
                  <Copy className="h-4 w-4 mr-2" />
                  Copiar Stream Key
                </DropdownMenuItem>
              )}
              {onStart && stream.status === 'scheduled' && (
                <DropdownMenuItem onClick={onStart}>
                  <Play className="h-4 w-4 mr-2" />
                  Iniciar Agora
                </DropdownMenuItem>
              )}
              {onEnd && stream.status === 'live' && (
                <DropdownMenuItem onClick={onEnd} className="text-red-400">
                  <Pause className="h-4 w-4 mr-2" />
                  Encerrar
                </DropdownMenuItem>
              )}
              {onDelete && (
                <DropdownMenuItem onClick={onDelete} className="text-red-400">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Excluir
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Meta */}
        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <CategoryIcon className="h-3 w-3" />
            {category?.label}
          </span>
          {stream.ticket_price > 0 && (
            <span className="flex items-center gap-1 text-amber-400">
              <Coins className="h-3 w-3" />
              {stream.ticket_price} JC
            </span>
          )}
          {stream.visibility !== 'public' && (
            <span className="flex items-center gap-1">
              <Lock className="h-3 w-3" />
              {stream.visibility}
            </span>
          )}
        </div>

        {/* Stats for ended streams */}
        {stream.status === 'ended' && (
          <div className="flex items-center gap-4 pt-2 border-t border-white/5 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Eye className="h-3 w-3" />
              {stream.total_views || 0} views
            </span>
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              Pico: {stream.peak_viewers || 0}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {stream.duration_minutes || 0}min
            </span>
          </div>
        )}
      </div>
    </GlassCard>
  );
}

// Scheduled Stream Row
function ScheduledStreamRow({ stream, onEdit, onStart, onDelete }) {
  const scheduledDate = stream.scheduled_start ? new Date(stream.scheduled_start) : null;

  return (
    <GlassCard padding="md">
      <div className="flex items-center gap-4">
        <div className="p-3 rounded-lg bg-blue-500/20 shrink-0">
          <Calendar className="h-5 w-5 text-blue-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-white">{stream.title}</h4>
          <p className="text-sm text-gray-500">
            {scheduledDate 
              ? format(scheduledDate, "EEEE, d 'de' MMMM 'às' HH:mm", { locale: ptBR })
              : 'Sem data'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <JButton variant="ghost" size="sm" onClick={onEdit}>
            <Edit2 className="h-4 w-4" />
          </JButton>
          <JButton size="sm" onClick={onStart}>
            <Play className="h-4 w-4 mr-1" />
            Iniciar
          </JButton>
        </div>
      </div>
    </GlassCard>
  );
}

function LoadingState() {
  return (
    <div className="flex justify-center py-12">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
    </div>
  );
}

function EmptyState({ message = "Nenhuma live encontrada", onAction }) {
  return (
    <GlassCard className="text-center py-12">
      <Video className="h-12 w-12 text-gray-700 mx-auto mb-4" />
      <p className="text-gray-500 mb-4">{message}</p>
      {onAction && (
        <JButton variant="ghost" onClick={onAction}>
          <Plus className="h-4 w-4 mr-2" />
          Criar primeira live
        </JButton>
      )}
    </GlassCard>
  );
}