import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
  Radio, Plus, Play, Pause, Music, Clock, Heart,
  Trash2, Edit2, Upload, Star, BarChart2, Search,
  Volume2, SkipForward, Shuffle, ListMusic, MoreVertical
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { liveService } from '@/components/live/LiveService';

const GENRES = [
  { value: 'electronic', label: 'Electronic' },
  { value: 'house', label: 'House' },
  { value: 'techno', label: 'Techno' },
  { value: 'ambient', label: 'Ambient' },
  { value: 'bass', label: 'Bass' },
  { value: 'experimental', label: 'Experimental' },
  { value: 'pop', label: 'Pop' },
  { value: 'hiphop', label: 'Hip-Hop' },
  { value: 'other', label: 'Outro' },
];

const ENERGY_LEVELS = [
  { value: 'low', label: 'Low', color: 'text-blue-400' },
  { value: 'medium', label: 'Medium', color: 'text-green-400' },
  { value: 'high', label: 'High', color: 'text-orange-400' },
  { value: 'peak', label: 'Peak', color: 'text-red-400' },
];

export default function AdminRadio() {
  const [showModal, setShowModal] = useState(false);
  const [editingTrack, setEditingTrack] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGenre, setFilterGenre] = useState('all');
  const [formData, setFormData] = useState({
    title: '',
    artist_name: '',
    album: '',
    audio_url: '',
    cover_url: '',
    genre: 'electronic',
    bpm: 120,
    energy: 'medium',
    duration_seconds: 0,
    rotation_weight: 1,
    is_active: true,
    is_featured: false,
  });

  const queryClient = useQueryClient();

  // Fetch tracks
  const { data: tracks = [], isLoading } = useQuery({
    queryKey: ['admin-radio-tracks'],
    queryFn: () => base44.entities.RadioTrack.list('-created_date'),
  });

  // Fetch stats
  const { data: stats } = useQuery({
    queryKey: ['radio-stats'],
    queryFn: () => liveService.getRadioStats(),
  });

  // Mutations
  const createTrack = useMutation({
    mutationFn: (data) => liveService.addRadioTrack(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-radio-tracks']);
      setShowModal(false);
      resetForm();
      toast.success('Track adicionada!');
    },
  });

  const updateTrack = useMutation({
    mutationFn: ({ id, data }) => base44.entities.RadioTrack.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-radio-tracks']);
      setShowModal(false);
      setEditingTrack(null);
      toast.success('Track atualizada!');
    },
  });

  const deleteTrack = useMutation({
    mutationFn: (id) => base44.entities.RadioTrack.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-radio-tracks']);
      toast.success('Track removida');
    },
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, is_active }) => base44.entities.RadioTrack.update(id, { is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-radio-tracks']);
    },
  });

  const toggleFeatured = useMutation({
    mutationFn: ({ id, is_featured }) => base44.entities.RadioTrack.update(id, { is_featured }),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-radio-tracks']);
    },
  });

  const resetForm = () => {
    setFormData({
      title: '',
      artist_name: '',
      album: '',
      audio_url: '',
      cover_url: '',
      genre: 'electronic',
      bpm: 120,
      energy: 'medium',
      duration_seconds: 0,
      rotation_weight: 1,
      is_active: true,
      is_featured: false,
    });
  };

  const handleEdit = (track) => {
    setEditingTrack(track);
    setFormData({
      title: track.title,
      artist_name: track.artist_name,
      album: track.album || '',
      audio_url: track.audio_url,
      cover_url: track.cover_url || '',
      genre: track.genre,
      bpm: track.bpm || 120,
      energy: track.energy,
      duration_seconds: track.duration_seconds || 0,
      rotation_weight: track.rotation_weight || 1,
      is_active: track.is_active,
      is_featured: track.is_featured,
    });
    setShowModal(true);
  };

  const handleSubmit = () => {
    if (editingTrack) {
      updateTrack.mutate({ id: editingTrack.id, data: formData });
    } else {
      createTrack.mutate(formData);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    toast.loading('Fazendo upload...');
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setFormData({ ...formData, audio_url: file_url });
    toast.success('Upload concluído!');
  };

  // Filter tracks
  const filteredTracks = tracks.filter(track => {
    if (filterGenre !== 'all' && track.genre !== filterGenre) return false;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      if (!track.title.toLowerCase().includes(query) && 
          !track.artist_name.toLowerCase().includes(query)) {
        return false;
      }
    }
    return true;
  });

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Radio}
          title="Jestfly Radio"
          subtitle="Gerencie a playlist e tracks da rádio"
          gradient="from-emerald-500/20 via-teal-500/10 to-transparent"
          iconColor="text-emerald-400"
          iconBg="bg-emerald-500/20"
          action={
            <JButton glow onClick={() => { resetForm(); setEditingTrack(null); setShowModal(true); }}>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Track
            </JButton>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <GlassCard padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <Music className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats?.totalTracks || 0}</p>
                <p className="text-xs text-gray-500">Total Tracks</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/20">
                <Play className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{(stats?.totalPlays || 0).toLocaleString()}</p>
                <p className="text-xs text-gray-500">Total Plays</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-pink-500/20">
                <Heart className="h-5 w-5 text-pink-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{(stats?.totalLikes || 0).toLocaleString()}</p>
                <p className="text-xs text-gray-500">Total Likes</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20">
                <Star className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">
                  {tracks.filter(t => t.is_featured).length}
                </p>
                <p className="text-xs text-gray-500">Featured</p>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Top Tracks */}
        {stats?.topTracks?.length > 0 && (
          <GlassCard>
            <div className="flex items-center gap-2 mb-4">
              <BarChart2 className="h-5 w-5 text-purple-400" />
              <h3 className="font-semibold text-white">Top Tracks</h3>
            </div>
            <div className="space-y-2">
              {stats.topTracks.slice(0, 5).map((track, i) => (
                <div key={track.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5">
                  <span className="w-6 text-center font-bold text-gray-500">{i + 1}</span>
                  <div className="w-10 h-10 rounded bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center">
                    {track.cover_url ? (
                      <img src={track.cover_url} alt="" className="w-full h-full object-cover rounded" />
                    ) : (
                      <Music className="h-5 w-5 text-gray-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate">{track.title}</p>
                    <p className="text-xs text-gray-500">{track.artist_name}</p>
                  </div>
                  <span className="text-sm text-gray-400">{track.play_count || 0} plays</span>
                </div>
              ))}
            </div>
          </GlassCard>
        )}

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar tracks..."
              className="pl-10 bg-white/5 border-white/10 text-white"
            />
          </div>
          <Select value={filterGenre} onValueChange={setFilterGenre}>
            <SelectTrigger className="w-40 bg-white/5 border-white/10 text-white">
              <SelectValue placeholder="Gênero" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {GENRES.map(g => (
                <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Tracks List */}
        <GlassCard padding="none">
          {/* Header */}
          <div className="grid grid-cols-12 gap-4 p-4 border-b border-white/5 text-xs text-gray-500 font-medium">
            <div className="col-span-1">#</div>
            <div className="col-span-4">TÍTULO</div>
            <div className="col-span-2">GÊNERO</div>
            <div className="col-span-1">BPM</div>
            <div className="col-span-1">ENERGY</div>
            <div className="col-span-1">PLAYS</div>
            <div className="col-span-1">PESO</div>
            <div className="col-span-1"></div>
          </div>

          {/* Tracks */}
          <div className="divide-y divide-white/5">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
              </div>
            ) : filteredTracks.length === 0 ? (
              <div className="text-center py-12">
                <Music className="h-12 w-12 text-gray-700 mx-auto mb-4" />
                <p className="text-gray-500">Nenhuma track encontrada</p>
              </div>
            ) : (
              filteredTracks.map((track, index) => {
                const energyConfig = ENERGY_LEVELS.find(e => e.value === track.energy);
                
                return (
                  <motion.div
                    key={track.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={cn(
                      "grid grid-cols-12 gap-4 p-4 items-center hover:bg-white/5 transition-colors",
                      !track.is_active && "opacity-50"
                    )}
                  >
                    {/* Number */}
                    <div className="col-span-1 text-gray-500">{index + 1}</div>

                    {/* Title & Artist */}
                    <div className="col-span-4 flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center shrink-0">
                        {track.cover_url ? (
                          <img src={track.cover_url} alt="" className="w-full h-full object-cover rounded" />
                        ) : (
                          <Music className="h-5 w-5 text-gray-600" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-white truncate">{track.title}</p>
                          {track.is_featured && (
                            <Star className="h-3 w-3 text-amber-400 fill-amber-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-gray-500 truncate">{track.artist_name}</p>
                      </div>
                    </div>

                    {/* Genre */}
                    <div className="col-span-2">
                      <JBadge variant="secondary" size="sm">{track.genre}</JBadge>
                    </div>

                    {/* BPM */}
                    <div className="col-span-1 text-sm text-gray-400">{track.bpm || '-'}</div>

                    {/* Energy */}
                    <div className="col-span-1">
                      <span className={cn("text-sm font-medium", energyConfig?.color)}>
                        {energyConfig?.label}
                      </span>
                    </div>

                    {/* Plays */}
                    <div className="col-span-1 text-sm text-gray-400">{track.play_count || 0}</div>

                    {/* Weight */}
                    <div className="col-span-1 text-sm text-gray-400">x{track.rotation_weight || 1}</div>

                    {/* Actions */}
                    <div className="col-span-1 flex items-center gap-1">
                      <Switch
                        checked={track.is_active}
                        onCheckedChange={(v) => toggleActive.mutate({ id: track.id, is_active: v })}
                      />
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <JButton variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </JButton>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(track)}>
                            <Edit2 className="h-4 w-4 mr-2" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => toggleFeatured.mutate({ id: track.id, is_featured: !track.is_featured })}>
                            <Star className="h-4 w-4 mr-2" />
                            {track.is_featured ? 'Remover destaque' : 'Destacar'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => deleteTrack.mutate(track.id)} className="text-red-400">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Remover
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </GlassCard>

        {/* Add/Edit Modal */}
        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="bg-[#0a0a12] border-white/10 text-white max-w-xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingTrack ? 'Editar Track' : 'Adicionar Track'}
              </DialogTitle>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label>Título</Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Nome da música"
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <Label>Artista</Label>
                  <Input
                    value={formData.artist_name}
                    onChange={(e) => setFormData({ ...formData, artist_name: e.target.value })}
                    placeholder="Nome do artista"
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <Label>Álbum</Label>
                  <Input
                    value={formData.album}
                    onChange={(e) => setFormData({ ...formData, album: e.target.value })}
                    placeholder="Nome do álbum (opcional)"
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>

              {/* Audio Upload */}
              <div>
                <Label>Arquivo de Áudio</Label>
                <div className="flex gap-2">
                  <Input
                    value={formData.audio_url}
                    onChange={(e) => setFormData({ ...formData, audio_url: e.target.value })}
                    placeholder="URL do áudio"
                    className="bg-white/5 border-white/10 flex-1"
                  />
                  <label className="cursor-pointer">
                    <input type="file" accept="audio/*" className="hidden" onChange={handleFileUpload} />
                    <JButton variant="secondary" type="button" asChild>
                      <span><Upload className="h-4 w-4" /></span>
                    </JButton>
                  </label>
                </div>
              </div>

              <div>
                <Label>Cover URL</Label>
                <Input
                  value={formData.cover_url}
                  onChange={(e) => setFormData({ ...formData, cover_url: e.target.value })}
                  placeholder="URL da capa"
                  className="bg-white/5 border-white/10"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Gênero</Label>
                  <Select value={formData.genre} onValueChange={(v) => setFormData({ ...formData, genre: v })}>
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GENRES.map(g => (
                        <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>BPM</Label>
                  <Input
                    type="number"
                    value={formData.bpm}
                    onChange={(e) => setFormData({ ...formData, bpm: parseInt(e.target.value) || 0 })}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <Label>Energy</Label>
                  <Select value={formData.energy} onValueChange={(v) => setFormData({ ...formData, energy: v })}>
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ENERGY_LEVELS.map(e => (
                        <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Duração (segundos)</Label>
                  <Input
                    type="number"
                    value={formData.duration_seconds}
                    onChange={(e) => setFormData({ ...formData, duration_seconds: parseInt(e.target.value) || 0 })}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div>
                  <Label>Peso na Rotação (1-10)</Label>
                  <div className="flex items-center gap-3">
                    <Slider
                      value={[formData.rotation_weight]}
                      onValueChange={([v]) => setFormData({ ...formData, rotation_weight: v })}
                      min={1}
                      max={10}
                      step={1}
                      className="flex-1"
                    />
                    <span className="text-white w-6 text-center">{formData.rotation_weight}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_active}
                    onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
                  />
                  <Label>Ativa</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.is_featured}
                    onCheckedChange={(v) => setFormData({ ...formData, is_featured: v })}
                  />
                  <Label>Featured</Label>
                </div>
              </div>
            </div>

            <DialogFooter>
              <JButton variant="ghost" onClick={() => setShowModal(false)}>Cancelar</JButton>
              <JButton glow onClick={handleSubmit} disabled={!formData.title || !formData.artist_name || !formData.audio_url}>
                {editingTrack ? 'Salvar' : 'Adicionar'}
              </JButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}