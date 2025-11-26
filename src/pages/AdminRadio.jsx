import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Radio, Plus, Upload, Trash2, Edit2, GripVertical, Play, Pause,
  Music, Disc3, Mic, Save, X, ExternalLink
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const TRACK_TYPES = [
  { value: 'set', label: 'DJ Set', icon: Disc3 },
  { value: 'podcast', label: 'Podcast', icon: Mic },
  { value: 'mix', label: 'Mix', icon: Music },
  { value: 'live', label: 'Live Recording', icon: Radio },
  { value: 'interview', label: 'Entrevista', icon: Mic },
];

export default function AdminRadio() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingTrack, setEditingTrack] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    artist: '',
    description: '',
    audio_url: '',
    cover_url: '',
    type: 'set',
    genre: '',
    order: 0,
    is_active: true
  });
  const [uploading, setUploading] = useState(false);

  const { data: tracks = [], isLoading } = useQuery({
    queryKey: ['radio-tracks'],
    queryFn: () => base44.entities.RadioTrack.list('order'),
  });

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (editingTrack) {
        return base44.entities.RadioTrack.update(editingTrack.id, data);
      }
      return base44.entities.RadioTrack.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['radio-tracks']);
      toast.success(editingTrack ? 'Faixa atualizada!' : 'Faixa adicionada!');
      resetForm();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.RadioTrack.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['radio-tracks']);
      toast.success('Faixa removida');
    }
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, is_active }) => base44.entities.RadioTrack.update(id, { is_active }),
    onSuccess: () => queryClient.invalidateQueries(['radio-tracks'])
  });

  const resetForm = () => {
    setShowForm(false);
    setEditingTrack(null);
    setFormData({
      title: '',
      artist: '',
      description: '',
      audio_url: '',
      cover_url: '',
      type: 'set',
      genre: '',
      order: 0,
      is_active: true
    });
  };

  const handleEdit = (track) => {
    setEditingTrack(track);
    setFormData({
      title: track.title || '',
      artist: track.artist || '',
      description: track.description || '',
      audio_url: track.audio_url || '',
      cover_url: track.cover_url || '',
      type: track.type || 'set',
      genre: track.genre || '',
      order: track.order || 0,
      is_active: track.is_active !== false
    });
    setShowForm(true);
  };

  const handleUpload = async (file, type) => {
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      if (type === 'audio') {
        setFormData(prev => ({ ...prev, audio_url: file_url }));
      } else {
        setFormData(prev => ({ ...prev, cover_url: file_url }));
      }
      toast.success('Upload concluído!');
    } catch (err) {
      toast.error('Erro no upload');
    }
    setUploading(false);
  };

  const activeTracks = tracks.filter(t => t.is_active);
  const inactiveTracks = tracks.filter(t => !t.is_active);

  return (
    <PageShell
      title="Jestfly Radio"
      subtitle="Gerencie a playlist da rádio ao vivo"
      actions={
        <JButton onClick={() => setShowForm(true)} glow>
          <Plus className="h-4 w-4 mr-2" />
          Adicionar Faixa
        </JButton>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <JCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Radio className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-textPrimary">{tracks.length}</p>
              <p className="text-xs text-textSecondary">Total de Faixas</p>
            </div>
          </div>
        </JCard>
        <JCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10">
              <Play className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-textPrimary">{activeTracks.length}</p>
              <p className="text-xs text-textSecondary">Ativas</p>
            </div>
          </div>
        </JCard>
        <JCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10">
              <Disc3 className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-textPrimary">
                {tracks.filter(t => t.type === 'set').length}
              </p>
              <p className="text-xs text-textSecondary">Sets</p>
            </div>
          </div>
        </JCard>
        <JCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/10">
              <Mic className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-textPrimary">
                {tracks.filter(t => t.type === 'podcast').length}
              </p>
              <p className="text-xs text-textSecondary">Podcasts</p>
            </div>
          </div>
        </JCard>
      </div>

      {/* Active Tracks */}
      <SectionBlock title="Playlist Ativa" description="Faixas que estão tocando na rádio">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 bg-surface animate-pulse rounded-xl" />
            ))}
          </div>
        ) : activeTracks.length === 0 ? (
          <JCard className="p-8 text-center">
            <Radio className="h-12 w-12 mx-auto mb-3 text-textSecondary/30" />
            <p className="text-textSecondary">Nenhuma faixa ativa</p>
            <JButton variant="outline" className="mt-4" onClick={() => setShowForm(true)}>
              Adicionar primeira faixa
            </JButton>
          </JCard>
        ) : (
          <div className="space-y-3">
            {activeTracks.map((track, idx) => (
              <TrackCard
                key={track.id}
                track={track}
                index={idx}
                onEdit={() => handleEdit(track)}
                onDelete={() => deleteMutation.mutate(track.id)}
                onToggleActive={() => toggleActiveMutation.mutate({ id: track.id, is_active: false })}
              />
            ))}
          </div>
        )}
      </SectionBlock>

      {/* Inactive Tracks */}
      {inactiveTracks.length > 0 && (
        <SectionBlock title="Faixas Inativas" description="Faixas pausadas ou arquivadas">
          <div className="space-y-3 opacity-60">
            {inactiveTracks.map((track, idx) => (
              <TrackCard
                key={track.id}
                track={track}
                index={idx}
                onEdit={() => handleEdit(track)}
                onDelete={() => deleteMutation.mutate(track.id)}
                onToggleActive={() => toggleActiveMutation.mutate({ id: track.id, is_active: true })}
              />
            ))}
          </div>
        </SectionBlock>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={(open) => !open && resetForm()}>
        <DialogContent className="bg-surface border-borderSubtle max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-textPrimary">
              {editingTrack ? 'Editar Faixa' : 'Nova Faixa'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            {/* Title */}
            <div>
              <label className="text-sm text-textSecondary mb-1.5 block">Título *</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Nome do set, podcast ou mix"
                className="bg-background border-borderSubtle"
              />
            </div>

            {/* Artist */}
            <div>
              <label className="text-sm text-textSecondary mb-1.5 block">Artista / DJ</label>
              <Input
                value={formData.artist}
                onChange={(e) => setFormData(prev => ({ ...prev, artist: e.target.value }))}
                placeholder="Nome do artista"
                className="bg-background border-borderSubtle"
              />
            </div>

            {/* Type & Genre */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-textSecondary mb-1.5 block">Tipo</label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, type: value }))}
                >
                  <SelectTrigger className="bg-background border-borderSubtle">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-surface border-borderSubtle">
                    {TRACK_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>
                        <div className="flex items-center gap-2">
                          <type.icon className="h-4 w-4" />
                          {type.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm text-textSecondary mb-1.5 block">Gênero</label>
                <Input
                  value={formData.genre}
                  onChange={(e) => setFormData(prev => ({ ...prev, genre: e.target.value }))}
                  placeholder="House, Techno..."
                  className="bg-background border-borderSubtle"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="text-sm text-textSecondary mb-1.5 block">Descrição</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Descrição opcional"
                className="bg-background border-borderSubtle"
                rows={2}
              />
            </div>

            {/* Audio URL */}
            <div>
              <label className="text-sm text-textSecondary mb-1.5 block">Áudio *</label>
              <div className="flex gap-2">
                <Input
                  value={formData.audio_url}
                  onChange={(e) => setFormData(prev => ({ ...prev, audio_url: e.target.value }))}
                  placeholder="URL do arquivo de áudio ou faça upload"
                  className="bg-background border-borderSubtle flex-1"
                />
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'audio')}
                  />
                  <JButton variant="secondary" type="button" disabled={uploading}>
                    <Upload className="h-4 w-4" />
                  </JButton>
                </label>
              </div>
              {formData.audio_url && (
                <audio controls src={formData.audio_url} className="w-full mt-2 h-10" />
              )}
            </div>

            {/* Cover URL */}
            <div>
              <label className="text-sm text-textSecondary mb-1.5 block">Capa</label>
              <div className="flex gap-2">
                <Input
                  value={formData.cover_url}
                  onChange={(e) => setFormData(prev => ({ ...prev, cover_url: e.target.value }))}
                  placeholder="URL da imagem de capa"
                  className="bg-background border-borderSubtle flex-1"
                />
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], 'cover')}
                  />
                  <JButton variant="secondary" type="button" disabled={uploading}>
                    <Upload className="h-4 w-4" />
                  </JButton>
                </label>
              </div>
              {formData.cover_url && (
                <img src={formData.cover_url} alt="" className="w-20 h-20 rounded-lg object-cover mt-2" />
              )}
            </div>

            {/* Order */}
            <div>
              <label className="text-sm text-textSecondary mb-1.5 block">Ordem na Playlist</label>
              <Input
                type="number"
                value={formData.order}
                onChange={(e) => setFormData(prev => ({ ...prev, order: parseInt(e.target.value) || 0 }))}
                className="bg-background border-borderSubtle w-24"
              />
            </div>

            {/* Active Toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg bg-background">
              <div>
                <p className="text-sm font-medium text-textPrimary">Ativa na playlist</p>
                <p className="text-xs text-textSecondary">Faixa será tocada na rádio</p>
              </div>
              <Switch
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_active: checked }))}
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t border-borderSubtle">
              <JButton variant="ghost" onClick={resetForm}>
                Cancelar
              </JButton>
              <JButton
                onClick={() => saveMutation.mutate(formData)}
                disabled={!formData.title || !formData.audio_url || saveMutation.isPending}
                glow
              >
                <Save className="h-4 w-4 mr-2" />
                {editingTrack ? 'Salvar' : 'Adicionar'}
              </JButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}

function TrackCard({ track, index, onEdit, onDelete, onToggleActive }) {
  const typeConfig = TRACK_TYPES.find(t => t.value === track.type) || TRACK_TYPES[0];
  const TypeIcon = typeConfig.icon;

  return (
    <JCard className="p-4">
      <div className="flex items-center gap-4">
        {/* Drag Handle */}
        <div className="text-textSecondary/30 cursor-grab">
          <GripVertical className="h-5 w-5" />
        </div>

        {/* Index */}
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
          {index + 1}
        </div>

        {/* Cover */}
        <div className="w-14 h-14 rounded-lg overflow-hidden bg-surface flex-shrink-0">
          {track.cover_url ? (
            <img src={track.cover_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-purple-500/20">
              <TypeIcon className="h-6 w-6 text-primary" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-textPrimary truncate">{track.title}</h4>
          <p className="text-sm text-textSecondary truncate">{track.artist || 'Jestfly Records'}</p>
          <div className="flex items-center gap-2 mt-1">
            <JBadge variant="outline" size="sm">
              <TypeIcon className="h-3 w-3 mr-1" />
              {typeConfig.label}
            </JBadge>
            {track.genre && (
              <JBadge variant="secondary" size="sm">{track.genre}</JBadge>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleActive}
            className={cn(
              "p-2 rounded-lg transition-colors",
              track.is_active 
                ? "text-emerald-400 hover:bg-emerald-500/10" 
                : "text-textSecondary hover:bg-surfaceAlt"
            )}
            title={track.is_active ? 'Desativar' : 'Ativar'}
          >
            {track.is_active ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <button
            onClick={onEdit}
            className="p-2 rounded-lg text-textSecondary hover:text-primary hover:bg-primary/10 transition-colors"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 rounded-lg text-textSecondary hover:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </JCard>
  );
}