import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Radio, Play, Square, Clock, Users, Eye, Settings, 
  Video, Mic, Calendar, Plus, Edit3, Trash2, Copy,
  MessageSquare, AlertCircle, CheckCircle, Loader2,
  ExternalLink, MoreHorizontal, RefreshCw
} from "lucide-react";
import { toast } from "sonner";
import moment from "moment";
import { cn } from "@/lib/utils";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AuditService } from "@/components/services/AuditService";
import RoleGuard from "@/components/auth/RoleGuard";

const CATEGORY_LABELS = {
  dj_set: 'DJ Set',
  podcast: 'Podcast',
  q_and_a: 'Q&A',
  behind_scenes: 'Behind the Scenes',
  announcement: 'Anúncio',
  other: 'Outro'
};

const STATUS_CONFIG = {
  offline: { label: 'Offline', color: 'text-gray-400', bg: 'bg-gray-500/20', icon: Square },
  live: { label: 'AO VIVO', color: 'text-red-400', bg: 'bg-red-500/20', icon: Radio },
  scheduled: { label: 'Agendado', color: 'text-blue-400', bg: 'bg-blue-500/20', icon: Clock },
  ended: { label: 'Finalizado', color: 'text-purple-400', bg: 'bg-purple-500/20', icon: CheckCircle }
};

const AdminLive = () => {
  const queryClient = useQueryClient();
  const [showEditor, setShowEditor] = useState(false);
  const [editingStream, setEditingStream] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  // Fetch streams
  const { data: streams = [], isLoading } = useQuery({
    queryKey: ['admin-livestreams'],
    queryFn: () => base44.entities.LiveStream.list('-created_date', 50),
  });

  // Get current live stream
  const currentLive = streams.find(s => s.status === 'live');
  const scheduledStreams = streams.filter(s => s.status === 'scheduled');
  const pastStreams = streams.filter(s => s.status === 'ended');

  // Create/Update stream
  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (data.id) {
        const result = await base44.entities.LiveStream.update(data.id, data);
        await AuditService.logEntityUpdate('LiveStream', data.id, data);
        return result;
      } else {
        const result = await base44.entities.LiveStream.create(data);
        await AuditService.logEntityCreate('LiveStream', result.id, data);
        return result;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-livestreams']);
      setShowEditor(false);
      setEditingStream(null);
      toast.success('Stream salvo!');
    }
  });

  // Delete stream
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await base44.entities.LiveStream.delete(id);
      await AuditService.logEntityDelete('LiveStream', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-livestreams']);
      toast.success('Stream removido');
    }
  });

  // Go live / End stream
  const toggleLiveMutation = useMutation({
    mutationFn: async ({ id, action }) => {
      const updates = action === 'start' 
        ? { status: 'live', started_at: new Date().toISOString() }
        : { status: 'ended', ended_at: new Date().toISOString() };
      await base44.entities.LiveStream.update(id, updates);
      await AuditService.logEntityUpdate('LiveStream', id, { action, ...updates });
    },
    onSuccess: (_, { action }) => {
      queryClient.invalidateQueries(['admin-livestreams']);
      toast.success(action === 'start' ? 'Você está ao vivo!' : 'Stream finalizado');
    }
  });

  const openEditor = (stream = null) => {
    setEditingStream(stream || {
      title: '',
      description: '',
      stream_url: '',
      stream_key: '',
      embed_url: '',
      thumbnail_url: '',
      status: 'offline',
      category: 'dj_set',
      chat_enabled: true,
      is_recording: false,
      tags: []
    });
    setShowEditor(true);
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado!`);
  };

  // Stats
  const totalViewers = streams.reduce((sum, s) => sum + (s.peak_viewers || 0), 0);
  const totalDuration = streams.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#050509] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <PageShell
        title="Live Streaming"
        subtitle="Gerencie transmissões ao vivo"
        maxWidth="full"
        actions={
          <JButton glow onClick={() => openEditor()}>
            <Plus className="h-4 w-4 mr-2" />
            Nova Transmissão
          </JButton>
        }
      >
        {/* Live Status Banner */}
        {currentLive ? (
          <GlassBanner
            icon={Radio}
            title="🔴 Você está AO VIVO!"
            subtitle={`${currentLive.title} • ${currentLive.viewer_count || 0} espectadores`}
            gradient="from-red-500/30 via-red-500/10 to-transparent"
            iconColor="text-red-400"
            iconBg="bg-red-500/20"
            action={
              <JButton 
                variant="danger" 
                onClick={() => toggleLiveMutation.mutate({ id: currentLive.id, action: 'end' })}
                disabled={toggleLiveMutation.isPending}
              >
                <Square className="h-4 w-4 mr-2" />
                Encerrar Live
              </JButton>
            }
            className="mb-6"
          />
        ) : (
          <GlassBanner
            icon={Video}
            title="Nenhuma transmissão ativa"
            subtitle="Inicie uma live ou agende para depois"
            gradient="from-purple-500/20 via-blue-500/10 to-transparent"
            iconColor="text-purple-400"
            iconBg="bg-purple-500/20"
            className="mb-6"
          />
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Streams', value: streams.length, icon: Video, color: 'text-purple-400' },
            { label: 'Agendados', value: scheduledStreams.length, icon: Calendar, color: 'text-blue-400' },
            { label: 'Pico de Viewers', value: totalViewers.toLocaleString(), icon: Users, color: 'text-emerald-400' },
            { label: 'Horas Transmitidas', value: Math.round(totalDuration / 60), icon: Clock, color: 'text-amber-400' },
          ].map((stat, i) => (
            <SlideUp key={i} delay={i * 0.05}>
              <GlassCard padding="default">
                <div className="flex items-center gap-3">
                  <stat.icon className={cn("w-5 h-5", stat.color)} />
                  <div>
                    <p className="text-2xl font-bold text-white">{stat.value}</p>
                    <p className="text-xs text-gray-500">{stat.label}</p>
                  </div>
                </div>
              </GlassCard>
            </SlideUp>
          ))}
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-surface border border-borderSubtle mb-6">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="scheduled">Agendados ({scheduledStreams.length})</TabsTrigger>
            <TabsTrigger value="history">Histórico ({pastStreams.length})</TabsTrigger>
            <TabsTrigger value="settings">Configurações</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Quick Actions */}
            <div className="grid md:grid-cols-3 gap-4">
              <GlassCard padding="lg" hover className="cursor-pointer" onClick={() => openEditor()}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                    <Plus className="h-6 w-6 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Nova Live</h3>
                    <p className="text-sm text-gray-400">Criar transmissão</p>
                  </div>
                </div>
              </GlassCard>

              <GlassCard padding="lg" hover className="cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                    <Calendar className="h-6 w-6 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Agendar</h3>
                    <p className="text-sm text-gray-400">Programar para depois</p>
                  </div>
                </div>
              </GlassCard>

              <GlassCard padding="lg" hover className="cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                    <Settings className="h-6 w-6 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Configurar OBS</h3>
                    <p className="text-sm text-gray-400">Ver credenciais</p>
                  </div>
                </div>
              </GlassCard>
            </div>

            {/* All Streams */}
            <SectionBlock title="Todas as Transmissões">
              {streams.length === 0 ? (
                <GlassCard padding="lg" className="text-center">
                  <Video className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-white mb-2">Nenhuma transmissão ainda</h3>
                  <p className="text-gray-500 mb-4">Crie sua primeira live para começar</p>
                  <JButton onClick={() => openEditor()}>
                    <Plus className="h-4 w-4 mr-2" />
                    Criar Primeira Live
                  </JButton>
                </GlassCard>
              ) : (
                <div className="grid gap-4">
                  {streams.map((stream, idx) => {
                    const statusConfig = STATUS_CONFIG[stream.status];
                    const StatusIcon = statusConfig.icon;
                    
                    return (
                      <SlideUp key={stream.id} delay={idx * 0.03}>
                        <GlassCard padding="default" hover>
                          <div className="flex items-center gap-4">
                            {/* Thumbnail */}
                            <div className="w-24 h-16 rounded-lg bg-white/5 overflow-hidden shrink-0">
                              {stream.thumbnail_url ? (
                                <img src={stream.thumbnail_url} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Video className="h-6 w-6 text-gray-600" />
                                </div>
                              )}
                              {stream.status === 'live' && (
                                <div className="absolute top-1 left-1 px-1.5 py-0.5 bg-red-500 rounded text-[10px] text-white font-bold">
                                  LIVE
                                </div>
                              )}
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="font-semibold text-white truncate">{stream.title}</h4>
                                <JBadge variant="outline" size="sm" className={statusConfig.color}>
                                  <StatusIcon className="h-3 w-3 mr-1" />
                                  {statusConfig.label}
                                </JBadge>
                              </div>
                              <div className="flex items-center gap-4 text-sm text-gray-400">
                                <span className="flex items-center gap-1">
                                  <Mic className="h-3 w-3" />
                                  {CATEGORY_LABELS[stream.category]}
                                </span>
                                {stream.started_at && (
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {moment(stream.started_at).format('DD/MM HH:mm')}
                                  </span>
                                )}
                                {stream.peak_viewers > 0 && (
                                  <span className="flex items-center gap-1">
                                    <Users className="h-3 w-3" />
                                    {stream.peak_viewers} pico
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2">
                              {stream.status === 'offline' && (
                                <JButton 
                                  size="sm" 
                                  glow
                                  onClick={() => toggleLiveMutation.mutate({ id: stream.id, action: 'start' })}
                                  disabled={toggleLiveMutation.isPending || !!currentLive}
                                >
                                  <Play className="h-4 w-4 mr-1" />
                                  Iniciar
                                </JButton>
                              )}
                              {stream.status === 'live' && (
                                <JButton 
                                  size="sm" 
                                  variant="danger"
                                  onClick={() => toggleLiveMutation.mutate({ id: stream.id, action: 'end' })}
                                  disabled={toggleLiveMutation.isPending}
                                >
                                  <Square className="h-4 w-4 mr-1" />
                                  Encerrar
                                </JButton>
                              )}
                              
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button className="p-2 hover:bg-white/10 rounded-lg">
                                    <MoreHorizontal className="h-4 w-4 text-gray-400" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800">
                                  <DropdownMenuItem onClick={() => openEditor(stream)}>
                                    <Edit3 className="h-4 w-4 mr-2" />Editar
                                  </DropdownMenuItem>
                                  {stream.stream_key && (
                                    <DropdownMenuItem onClick={() => copyToClipboard(stream.stream_key, 'Stream Key')}>
                                      <Copy className="h-4 w-4 mr-2" />Copiar Key
                                    </DropdownMenuItem>
                                  )}
                                  {stream.embed_url && (
                                    <DropdownMenuItem onClick={() => window.open(stream.embed_url, '_blank')}>
                                      <ExternalLink className="h-4 w-4 mr-2" />Abrir Player
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem 
                                    className="text-red-400"
                                    onClick={() => {
                                      if (confirm('Remover esta transmissão?')) {
                                        deleteMutation.mutate(stream.id);
                                      }
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />Excluir
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        </GlassCard>
                      </SlideUp>
                    );
                  })}
                </div>
              )}
            </SectionBlock>
          </TabsContent>

          {/* Scheduled Tab */}
          <TabsContent value="scheduled">
            {scheduledStreams.length === 0 ? (
              <GlassCard padding="lg" className="text-center">
                <Calendar className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">Nenhuma live agendada</h3>
                <p className="text-gray-500">Agende suas próximas transmissões</p>
              </GlassCard>
            ) : (
              <div className="grid gap-4">
                {scheduledStreams.map((stream) => (
                  <GlassCard key={stream.id} padding="default">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-white">{stream.title}</h4>
                        <p className="text-sm text-gray-400">
                          {moment(stream.scheduled_at).format('DD/MM/YYYY HH:mm')}
                        </p>
                      </div>
                      <JButton variant="outline" size="sm" onClick={() => openEditor(stream)}>
                        <Edit3 className="h-4 w-4 mr-1" />Editar
                      </JButton>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history">
            {pastStreams.length === 0 ? (
              <GlassCard padding="lg" className="text-center">
                <Video className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-500">Nenhuma transmissão finalizada</p>
              </GlassCard>
            ) : (
              <div className="grid gap-4">
                {pastStreams.map((stream) => (
                  <GlassCard key={stream.id} padding="default">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-white">{stream.title}</h4>
                        <div className="flex items-center gap-4 text-sm text-gray-400 mt-1">
                          <span>{moment(stream.started_at).format('DD/MM/YYYY')}</span>
                          <span>{stream.duration_minutes || 0} min</span>
                          <span>{stream.peak_viewers || 0} viewers</span>
                        </div>
                      </div>
                      {stream.recording_url && (
                        <JButton variant="outline" size="sm" onClick={() => window.open(stream.recording_url, '_blank')}>
                          <Play className="h-4 w-4 mr-1" />Ver Gravação
                        </JButton>
                      )}
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings">
            <div className="grid md:grid-cols-2 gap-6">
              <GlassCard padding="lg">
                <h3 className="font-semibold text-white mb-4">Configurações de Streaming</h3>
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-backgroundAlt border border-borderSubtle">
                    <Label>RTMP Server URL</Label>
                    <div className="flex gap-2 mt-2">
                      <Input value="rtmp://live.jestfly.com/app" readOnly className="font-mono text-xs" />
                      <JButton variant="outline" size="sm" onClick={() => copyToClipboard('rtmp://live.jestfly.com/app', 'URL')}>
                        <Copy className="h-4 w-4" />
                      </JButton>
                    </div>
                  </div>
                  <p className="text-sm text-gray-500">
                    Use estas configurações no OBS ou software de streaming similar.
                  </p>
                </div>
              </GlassCard>

              <GlassCard padding="lg">
                <h3 className="font-semibold text-white mb-4">Opções Padrão</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Chat habilitado</Label>
                      <p className="text-xs text-gray-500">Permitir chat durante lives</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Gravar automaticamente</Label>
                      <p className="text-xs text-gray-500">Salvar gravação após live</p>
                    </div>
                    <Switch />
                  </div>
                </div>
              </GlassCard>
            </div>
          </TabsContent>
        </Tabs>

        {/* Stream Editor Dialog */}
        <Dialog open={showEditor} onOpenChange={setShowEditor}>
          <DialogContent className="max-w-2xl bg-surface border-borderSubtle max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-white">
                {editingStream?.id ? 'Editar Transmissão' : 'Nova Transmissão'}
              </DialogTitle>
            </DialogHeader>

            {editingStream && (
              <div className="space-y-6 mt-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Label>Título *</Label>
                    <Input
                      value={editingStream.title}
                      onChange={(e) => setEditingStream({...editingStream, title: e.target.value})}
                      placeholder="Nome da transmissão"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label>Categoria</Label>
                    <Select
                      value={editingStream.category}
                      onValueChange={(v) => setEditingStream({...editingStream, category: v})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Status</Label>
                    <Select
                      value={editingStream.status}
                      onValueChange={(v) => setEditingStream({...editingStream, status: v})}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="offline">Offline</SelectItem>
                        <SelectItem value="scheduled">Agendado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Descrição</Label>
                  <Textarea
                    value={editingStream.description || ''}
                    onChange={(e) => setEditingStream({...editingStream, description: e.target.value})}
                    placeholder="Sobre esta transmissão..."
                    className="mt-1"
                    rows={3}
                  />
                </div>

                {editingStream.status === 'scheduled' && (
                  <div>
                    <Label>Data/Hora Agendada</Label>
                    <Input
                      type="datetime-local"
                      value={editingStream.scheduled_at?.slice(0, 16) || ''}
                      onChange={(e) => setEditingStream({...editingStream, scheduled_at: new Date(e.target.value).toISOString()})}
                      className="mt-1"
                    />
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Stream Key</Label>
                    <Input
                      value={editingStream.stream_key || ''}
                      onChange={(e) => setEditingStream({...editingStream, stream_key: e.target.value})}
                      placeholder="Chave de streaming"
                      className="mt-1 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <Label>URL do Embed</Label>
                    <Input
                      value={editingStream.embed_url || ''}
                      onChange={(e) => setEditingStream({...editingStream, embed_url: e.target.value})}
                      placeholder="URL do player"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label>URL da Thumbnail</Label>
                  <Input
                    value={editingStream.thumbnail_url || ''}
                    onChange={(e) => setEditingStream({...editingStream, thumbnail_url: e.target.value})}
                    placeholder="https://..."
                    className="mt-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-backgroundAlt border border-borderSubtle">
                  <div className="flex items-center justify-between">
                    <Label>Chat habilitado</Label>
                    <Switch
                      checked={editingStream.chat_enabled}
                      onCheckedChange={(v) => setEditingStream({...editingStream, chat_enabled: v})}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label>Gravar transmissão</Label>
                    <Switch
                      checked={editingStream.is_recording}
                      onCheckedChange={(v) => setEditingStream({...editingStream, is_recording: v})}
                    />
                  </div>
                </div>
              </div>
            )}

            <DialogFooter className="mt-6">
              <JButton variant="ghost" onClick={() => setShowEditor(false)}>
                Cancelar
              </JButton>
              <JButton 
                glow 
                onClick={() => saveMutation.mutate(editingStream)}
                disabled={saveMutation.isPending || !editingStream?.title}
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Salvar
              </JButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PageShell>
    </RoleGuard>
  );
};

export default AdminLive;