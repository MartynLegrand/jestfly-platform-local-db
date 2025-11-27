import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Radio, Video, Play, Pause, Settings, Users, Clock, Calendar,
  Plus, Edit2, Trash2, Eye, EyeOff, MessageSquare, Save, X,
  Wifi, WifiOff, Copy, ExternalLink, RefreshCw, BarChart3
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JInput from "@/components/ui/JInput";
import GlassBanner from "@/components/ui/GlassBanner";
import StatCard from "@/components/ui/StatCard";
import { SlideUp } from "@/components/ui/FadeIn";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import RoleGuard from "@/components/auth/RoleGuard";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import moment from "moment";

const CATEGORIES = [
  { value: 'dj_set', label: 'DJ Set', icon: Radio },
  { value: 'podcast', label: 'Podcast', icon: MessageSquare },
  { value: 'q_and_a', label: 'Q&A', icon: Users },
  { value: 'behind_scenes', label: 'Behind the Scenes', icon: Video },
  { value: 'announcement', label: 'Announcement', icon: Radio },
  { value: 'other', label: 'Other', icon: Video },
];

export default function AdminLive() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingStream, setEditingStream] = useState(null);
  const [activeTab, setActiveTab] = useState('current');
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    stream_url: '',
    stream_key: '',
    embed_url: '',
    thumbnail_url: '',
    status: 'offline',
    scheduled_at: '',
    category: 'dj_set',
    chat_enabled: true,
    is_recording: false,
    tags: []
  });

  // Fetch streams
  const { data: streams = [], isLoading } = useQuery({
    queryKey: ['live-streams'],
    queryFn: () => base44.entities.LiveStream.list('-created_date'),
  });

  const currentLive = streams.find(s => s.status === 'live');
  const scheduledStreams = streams.filter(s => s.status === 'scheduled');
  const pastStreams = streams.filter(s => s.status === 'ended');

  // Mutations
  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (editingStream) {
        return base44.entities.LiveStream.update(editingStream.id, data);
      }
      return base44.entities.LiveStream.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['live-streams']);
      toast.success(editingStream ? 'Stream atualizado!' : 'Stream criado!');
      resetForm();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.LiveStream.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['live-streams']);
      toast.success('Stream removido');
    }
  });

  const goLiveMutation = useMutation({
    mutationFn: async (stream) => {
      return base44.entities.LiveStream.update(stream.id, {
        status: 'live',
        started_at: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['live-streams']);
      toast.success('Você está ao vivo!');
    }
  });

  const endLiveMutation = useMutation({
    mutationFn: async (stream) => {
      const startTime = stream.started_at ? new Date(stream.started_at) : new Date();
      const duration = Math.round((Date.now() - startTime.getTime()) / 60000);
      return base44.entities.LiveStream.update(stream.id, {
        status: 'ended',
        ended_at: new Date().toISOString(),
        duration_minutes: duration
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['live-streams']);
      toast.success('Stream encerrado');
    }
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingStream(null);
    setFormData({
      title: '',
      description: '',
      stream_url: '',
      stream_key: '',
      embed_url: '',
      thumbnail_url: '',
      status: 'offline',
      scheduled_at: '',
      category: 'dj_set',
      chat_enabled: true,
      is_recording: false,
      tags: []
    });
  };

  const handleEdit = (stream) => {
    setEditingStream(stream);
    setFormData({
      title: stream.title || '',
      description: stream.description || '',
      stream_url: stream.stream_url || '',
      stream_key: stream.stream_key || '',
      embed_url: stream.embed_url || '',
      thumbnail_url: stream.thumbnail_url || '',
      status: stream.status || 'offline',
      scheduled_at: stream.scheduled_at || '',
      category: stream.category || 'dj_set',
      chat_enabled: stream.chat_enabled !== false,
      is_recording: stream.is_recording || false,
      tags: stream.tags || []
    });
    setShowForm(true);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado!');
  };

  const totalViewers = streams.reduce((sum, s) => sum + (s.peak_viewers || 0), 0);
  const totalDuration = streams.filter(s => s.duration_minutes).reduce((sum, s) => sum + s.duration_minutes, 0);

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <PageShell
        title="Live Streaming"
        subtitle="Gerencie transmissões ao vivo"
        actions={
          <JButton onClick={() => setShowForm(true)} glow>
            <Plus className="h-4 w-4 mr-2" />
            Nova Live
          </JButton>
        }
      >
        {/* Current Live Banner */}
        {currentLive && (
          <GlassBanner
            icon={Radio}
            title={`🔴 AO VIVO: ${currentLive.title}`}
            subtitle={`${currentLive.viewer_count || 0} espectadores • Iniciou ${moment(currentLive.started_at).fromNow()}`}
            gradient="from-red-500/20 via-orange-500/10 to-transparent"
            iconColor="text-red-400"
            iconBg="bg-red-500/20"
            action={
              <JButton variant="danger" onClick={() => endLiveMutation.mutate(currentLive)}>
                <Pause className="h-4 w-4 mr-2" />
                Encerrar
              </JButton>
            }
            className="mb-6"
          />
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard 
            title="Total de Lives" 
            value={streams.length} 
            icon={Video} 
          />
          <StatCard 
            title="Ao Vivo Agora" 
            value={currentLive ? 1 : 0} 
            icon={Radio}
            change={currentLive ? "LIVE" : "Offline"}
            changeType={currentLive ? "positive" : "neutral"}
          />
          <StatCard 
            title="Pico de Viewers" 
            value={totalViewers.toLocaleString()} 
            icon={Users} 
          />
          <StatCard 
            title="Horas Transmitidas" 
            value={`${Math.round(totalDuration / 60)}h`} 
            icon={Clock} 
          />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-surface border border-borderSubtle mb-6">
            <TabsTrigger value="current">
              <Radio className="h-4 w-4 mr-2" />
              Atual
            </TabsTrigger>
            <TabsTrigger value="scheduled">
              <Calendar className="h-4 w-4 mr-2" />
              Agendadas ({scheduledStreams.length})
            </TabsTrigger>
            <TabsTrigger value="history">
              <BarChart3 className="h-4 w-4 mr-2" />
              Histórico ({pastStreams.length})
            </TabsTrigger>
          </TabsList>

          {/* Current Tab */}
          <TabsContent value="current">
            {currentLive ? (
              <div className="grid lg:grid-cols-3 gap-6">
                {/* Player */}
                <div className="lg:col-span-2">
                  <JCard className="overflow-hidden">
                    <div className="aspect-video bg-black flex items-center justify-center relative">
                      {currentLive.embed_url ? (
                        <iframe
                          src={currentLive.embed_url}
                          className="w-full h-full"
                          allowFullScreen
                        />
                      ) : currentLive.thumbnail_url ? (
                        <img 
                          src={currentLive.thumbnail_url} 
                          alt="" 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center">
                          <Radio className="h-16 w-16 text-red-400 animate-pulse mx-auto mb-4" />
                          <p className="text-white">Transmissão ao vivo</p>
                        </div>
                      )}
                      <div className="absolute top-4 left-4 flex items-center gap-2">
                        <span className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-red-500 text-white text-xs font-bold">
                          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                          LIVE
                        </span>
                        <span className="px-2 py-1 rounded-full bg-black/50 text-white text-xs">
                          <Users className="h-3 w-3 inline mr-1" />
                          {currentLive.viewer_count || 0}
                        </span>
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-textPrimary">{currentLive.title}</h3>
                      <p className="text-sm text-textSecondary mt-1">{currentLive.description}</p>
                    </div>
                  </JCard>
                </div>

                {/* Controls */}
                <div className="space-y-4">
                  <JCard className="p-4">
                    <h4 className="font-medium text-textPrimary mb-4">Controles</h4>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-textSecondary">Chat</span>
                        <Switch checked={currentLive.chat_enabled} />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-textSecondary">Gravando</span>
                        <Switch checked={currentLive.is_recording} />
                      </div>
                      <JButton 
                        variant="danger" 
                        className="w-full"
                        onClick={() => endLiveMutation.mutate(currentLive)}
                      >
                        <Pause className="h-4 w-4 mr-2" />
                        Encerrar Live
                      </JButton>
                    </div>
                  </JCard>

                  <JCard className="p-4">
                    <h4 className="font-medium text-textPrimary mb-4">Stream Info</h4>
                    <div className="space-y-3 text-sm">
                      <div>
                        <p className="text-textSecondary">Duração</p>
                        <p className="text-textPrimary">
                          {moment(currentLive.started_at).fromNow(true)}
                        </p>
                      </div>
                      <div>
                        <p className="text-textSecondary">Categoria</p>
                        <JBadge variant="outline">
                          {CATEGORIES.find(c => c.value === currentLive.category)?.label}
                        </JBadge>
                      </div>
                    </div>
                  </JCard>
                </div>
              </div>
            ) : (
              <JCard className="p-12 text-center">
                <WifiOff className="h-16 w-16 mx-auto mb-4 text-textSecondary/30" />
                <h3 className="text-lg font-medium text-textPrimary mb-2">
                  Nenhuma live ativa
                </h3>
                <p className="text-textSecondary mb-6">
                  Crie uma nova live ou inicie uma agendada
                </p>
                <JButton onClick={() => setShowForm(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Nova Live
                </JButton>
              </JCard>
            )}
          </TabsContent>

          {/* Scheduled Tab */}
          <TabsContent value="scheduled">
            {scheduledStreams.length === 0 ? (
              <JCard className="p-12 text-center">
                <Calendar className="h-16 w-16 mx-auto mb-4 text-textSecondary/30" />
                <h3 className="text-lg font-medium text-textPrimary mb-2">
                  Nenhuma live agendada
                </h3>
                <JButton onClick={() => setShowForm(true)} className="mt-4">
                  <Plus className="h-4 w-4 mr-2" />
                  Agendar Live
                </JButton>
              </JCard>
            ) : (
              <div className="space-y-4">
                {scheduledStreams.map((stream) => (
                  <SlideUp key={stream.id}>
                    <JCard className="p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-24 h-16 rounded-lg bg-surface overflow-hidden flex-shrink-0">
                          {stream.thumbnail_url ? (
                            <img src={stream.thumbnail_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Calendar className="h-6 w-6 text-textSecondary" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-textPrimary truncate">{stream.title}</h4>
                          <div className="flex items-center gap-2 mt-1">
                            <JBadge variant="warning" size="sm">
                              <Calendar className="h-3 w-3 mr-1" />
                              {moment(stream.scheduled_at).format('DD/MM HH:mm')}
                            </JBadge>
                            <JBadge variant="outline" size="sm">
                              {CATEGORIES.find(c => c.value === stream.category)?.label}
                            </JBadge>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <JButton 
                            size="sm" 
                            variant="success"
                            onClick={() => goLiveMutation.mutate(stream)}
                          >
                            <Play className="h-4 w-4 mr-1" />
                            Iniciar
                          </JButton>
                          <JButton 
                            size="sm" 
                            variant="ghost"
                            onClick={() => handleEdit(stream)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </JButton>
                          <JButton 
                            size="sm" 
                            variant="ghost"
                            onClick={() => deleteMutation.mutate(stream.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </JButton>
                        </div>
                      </div>
                    </JCard>
                  </SlideUp>
                ))}
              </div>
            )}
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history">
            {pastStreams.length === 0 ? (
              <JCard className="p-12 text-center">
                <Video className="h-16 w-16 mx-auto mb-4 text-textSecondary/30" />
                <h3 className="text-lg font-medium text-textPrimary">
                  Nenhum histórico ainda
                </h3>
              </JCard>
            ) : (
              <div className="space-y-4">
                {pastStreams.map((stream) => (
                  <SlideUp key={stream.id}>
                    <JCard className="p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-24 h-16 rounded-lg bg-surface overflow-hidden flex-shrink-0">
                          {stream.thumbnail_url ? (
                            <img src={stream.thumbnail_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Video className="h-6 w-6 text-textSecondary" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-textPrimary truncate">{stream.title}</h4>
                          <div className="flex items-center gap-3 mt-1 text-sm text-textSecondary">
                            <span>{moment(stream.started_at).format('DD/MM/YYYY')}</span>
                            <span>•</span>
                            <span>{stream.duration_minutes || 0} min</span>
                            <span>•</span>
                            <span>{stream.peak_viewers || 0} viewers</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {stream.recording_url && (
                            <JButton 
                              size="sm" 
                              variant="outline"
                              onClick={() => window.open(stream.recording_url, '_blank')}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              Ver
                            </JButton>
                          )}
                          <JButton 
                            size="sm" 
                            variant="ghost"
                            onClick={() => deleteMutation.mutate(stream.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </JButton>
                        </div>
                      </div>
                    </JCard>
                  </SlideUp>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Create/Edit Dialog */}
        <Dialog open={showForm} onOpenChange={(open) => !open && resetForm()}>
          <DialogContent className="bg-surface border-borderSubtle max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">
                {editingStream ? 'Editar Live' : 'Nova Live'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              <JInput
                label="Título"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Título da transmissão"
              />

              <div>
                <label className="text-sm text-textSecondary mb-1.5 block">Descrição</label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Descrição da live"
                  className="bg-background border-borderSubtle text-textPrimary"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-textSecondary mb-1.5 block">Categoria</label>
                  <Select
                    value={formData.category}
                    onValueChange={(v) => setFormData(prev => ({ ...prev, category: v }))}
                  >
                    <SelectTrigger className="bg-background border-borderSubtle">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-surface border-borderSubtle">
                      {CATEGORIES.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm text-textSecondary mb-1.5 block">Status</label>
                  <Select
                    value={formData.status}
                    onValueChange={(v) => setFormData(prev => ({ ...prev, status: v }))}
                  >
                    <SelectTrigger className="bg-background border-borderSubtle">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-surface border-borderSubtle">
                      <SelectItem value="offline">Offline</SelectItem>
                      <SelectItem value="scheduled">Agendada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {formData.status === 'scheduled' && (
                <JInput
                  label="Data/Hora Agendada"
                  type="datetime-local"
                  value={formData.scheduled_at?.slice(0, 16) || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, scheduled_at: e.target.value }))}
                />
              )}

              <JInput
                label="URL do Stream (RTMP/HLS)"
                value={formData.stream_url}
                onChange={(e) => setFormData(prev => ({ ...prev, stream_url: e.target.value }))}
                placeholder="rtmp://..."
              />

              <JInput
                label="Stream Key"
                value={formData.stream_key}
                onChange={(e) => setFormData(prev => ({ ...prev, stream_key: e.target.value }))}
                placeholder="Chave do stream"
              />

              <JInput
                label="URL de Embed (para visualização)"
                value={formData.embed_url}
                onChange={(e) => setFormData(prev => ({ ...prev, embed_url: e.target.value }))}
                placeholder="https://..."
              />

              <JInput
                label="Thumbnail URL"
                value={formData.thumbnail_url}
                onChange={(e) => setFormData(prev => ({ ...prev, thumbnail_url: e.target.value }))}
                placeholder="URL da imagem de capa"
              />

              <div className="flex items-center justify-between p-3 rounded-lg bg-background">
                <div>
                  <p className="text-sm font-medium text-textPrimary">Chat habilitado</p>
                  <p className="text-xs text-textSecondary">Permitir chat durante a live</p>
                </div>
                <Switch
                  checked={formData.chat_enabled}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, chat_enabled: checked }))}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-background">
                <div>
                  <p className="text-sm font-medium text-textPrimary">Gravar stream</p>
                  <p className="text-xs text-textSecondary">Salvar gravação após encerrar</p>
                </div>
                <Switch
                  checked={formData.is_recording}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_recording: checked }))}
                />
              </div>

              <DialogFooter>
                <JButton variant="ghost" onClick={resetForm}>
                  Cancelar
                </JButton>
                <JButton
                  onClick={() => saveMutation.mutate(formData)}
                  disabled={!formData.title || saveMutation.isPending}
                  glow
                >
                  <Save className="h-4 w-4 mr-2" />
                  {editingStream ? 'Salvar' : 'Criar'}
                </JButton>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      </PageShell>
    </RoleGuard>
  );
}