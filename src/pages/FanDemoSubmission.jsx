import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Music, Upload, Send, CheckCircle, Clock, XCircle,
  Headphones, Link as LinkIcon, Mail, User, FileAudio
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const STATUS_CONFIG = {
  pending: { label: 'Em Análise', color: 'bg-amber-500/20 text-amber-400', icon: Clock },
  reviewed: { label: 'Analisado', color: 'bg-blue-500/20 text-blue-400', icon: Headphones },
  accepted: { label: 'Aceito', color: 'bg-green-500/20 text-green-400', icon: CheckCircle },
  rejected: { label: 'Não Aprovado', color: 'bg-red-500/20 text-red-400', icon: XCircle },
};

const GENRES = [
  'Electronic', 'House', 'Techno', 'Ambient', 'Bass', 'Drum & Bass',
  'Hip Hop', 'R&B', 'Pop', 'Rock', 'Experimental', 'Other'
];

export default function FanDemoSubmission() {
  const [user, setUser] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    artist_name: '',
    track_title: '',
    genre: '',
    description: '',
    file_url: '',
    streaming_link: '',
    social_link: '',
    email: '',
  });
  const [uploading, setUploading] = useState(false);

  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(u => {
      setUser(u);
      setFormData(prev => ({
        ...prev,
        email: u.email,
        artist_name: u.full_name || ''
      }));
    }).catch(() => {});
  }, []);

  // Get user's submissions
  const { data: submissions = [], isLoading } = useQuery({
    queryKey: ['demo-submissions', user?.email],
    queryFn: () => base44.entities.DemoSubmission.filter({ email: user.email }, '-created_date'),
    enabled: !!user?.email,
  });

  // Submit demo mutation
  const submitMutation = useMutation({
    mutationFn: (data) => base44.entities.DemoSubmission.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['demo-submissions'] });
      setShowForm(false);
      setFormData({
        artist_name: user?.full_name || '',
        track_title: '',
        genre: '',
        description: '',
        file_url: '',
        streaming_link: '',
        social_link: '',
        email: user?.email || '',
      });
    },
  });

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData(prev => ({ ...prev, file_url }));
    } catch (error) {
      console.error('Upload failed:', error);
    }
    setUploading(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitMutation.mutate(formData);
  };

  const stats = {
    total: submissions.length,
    pending: submissions.filter(s => s.status === 'pending').length,
    accepted: submissions.filter(s => s.status === 'accepted').length,
  };

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Music}
          title="Enviar Demo"
          subtitle="Envie sua música para avaliação do time A&R da Jestfly. Demos aceitas podem ser incluídas na rádio, playlists e eventos"
          gradient="from-green-500/20 via-blue-500/10 to-transparent"
          iconColor="text-green-400"
          iconBg="bg-green-500/20"
          action={
            !showForm && (
              <JButton onClick={() => setShowForm(true)} className="gap-2">
                <Upload className="h-4 w-4" />
                Nova Demo
              </JButton>
            )
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Enviadas', value: stats.total, icon: Music, color: 'text-purple-400', bg: 'bg-purple-500/20' },
            { label: 'Em Análise', value: stats.pending, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/20' },
            { label: 'Aceitas', value: stats.accepted, icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20' },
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

        {/* Submission Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <GlassCard>
                <h3 className="font-semibold text-white mb-6 flex items-center gap-2">
                  <Upload className="h-5 w-5 text-green-400" />
                  Enviar Nova Demo
                </h3>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="artist_name">Nome Artístico *</Label>
                      <Input
                        id="artist_name"
                        value={formData.artist_name}
                        onChange={(e) => setFormData({ ...formData, artist_name: e.target.value })}
                        className="bg-white/5 border-white/10"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="track_title">Título da Faixa *</Label>
                      <Input
                        id="track_title"
                        value={formData.track_title}
                        onChange={(e) => setFormData({ ...formData, track_title: e.target.value })}
                        className="bg-white/5 border-white/10"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Gênero *</Label>
                      <Select
                        value={formData.genre}
                        onValueChange={(v) => setFormData({ ...formData, genre: v })}
                      >
                        <SelectTrigger className="bg-white/5 border-white/10">
                          <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                        <SelectContent>
                          {GENRES.map(g => (
                            <SelectItem key={g} value={g}>{g}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Email de Contato *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="bg-white/5 border-white/10"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Sobre a Faixa</Label>
                    <Textarea
                      id="description"
                      placeholder="Conte um pouco sobre a produção, inspirações, etc..."
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="bg-white/5 border-white/10"
                      rows={3}
                    />
                  </div>

                  {/* File Upload */}
                  <div className="space-y-2">
                    <Label>Arquivo de Áudio</Label>
                    <div className="flex items-center gap-4">
                      <label className="flex-1">
                        <div className={cn(
                          "border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors",
                          formData.file_url 
                            ? "border-green-500/30 bg-green-500/10" 
                            : "border-white/10 hover:border-white/20"
                        )}>
                          {uploading ? (
                            <div className="flex items-center justify-center gap-2">
                              <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                              />
                              <span className="text-sm text-gray-400">Enviando...</span>
                            </div>
                          ) : formData.file_url ? (
                            <div className="flex items-center justify-center gap-2 text-green-400">
                              <CheckCircle className="h-5 w-5" />
                              <span className="text-sm">Arquivo enviado</span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-2 text-gray-400">
                              <FileAudio className="h-5 w-5" />
                              <span className="text-sm">Clique para enviar (MP3, WAV, FLAC)</span>
                            </div>
                          )}
                        </div>
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="streaming_link">Link de Streaming</Label>
                      <Input
                        id="streaming_link"
                        placeholder="SoundCloud, Spotify, etc..."
                        value={formData.streaming_link}
                        onChange={(e) => setFormData({ ...formData, streaming_link: e.target.value })}
                        className="bg-white/5 border-white/10"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="social_link">Link Social</Label>
                      <Input
                        id="social_link"
                        placeholder="Instagram, Twitter, etc..."
                        value={formData.social_link}
                        onChange={(e) => setFormData({ ...formData, social_link: e.target.value })}
                        className="bg-white/5 border-white/10"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <JButton
                      type="button"
                      variant="secondary"
                      onClick={() => setShowForm(false)}
                    >
                      Cancelar
                    </JButton>
                    <JButton
                      type="submit"
                      className="flex-1 gap-2"
                      disabled={submitMutation.isPending || !formData.artist_name || !formData.track_title || !formData.email}
                    >
                      <Send className="h-4 w-4" />
                      {submitMutation.isPending ? 'Enviando...' : 'Enviar Demo'}
                    </JButton>
                  </div>
                </form>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Submissions History */}
        <div>
          <h3 className="font-semibold text-white mb-4">Minhas Demos</h3>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <div key={i} className="h-24 bg-white/5 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : submissions.length === 0 ? (
            <GlassCard className="text-center py-12">
              <Music className="h-12 w-12 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500">Você ainda não enviou nenhuma demo</p>
            </GlassCard>
          ) : (
            <div className="space-y-4">
              {submissions.map((demo, idx) => {
                const status = STATUS_CONFIG[demo.status] || STATUS_CONFIG.pending;
                const StatusIcon = status.icon;

                return (
                  <motion.div
                    key={demo.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <GlassCard>
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                            <Music className="h-6 w-6 text-purple-400" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-white">{demo.track_title}</h4>
                            <p className="text-sm text-gray-400">{demo.artist_name}</p>
                            <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                              <JBadge variant="secondary" size="sm">{demo.genre}</JBadge>
                              <span>{format(new Date(demo.created_date), "dd/MM/yyyy", { locale: ptBR })}</span>
                            </div>
                          </div>
                        </div>

                        <JBadge className={status.color}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {status.label}
                        </JBadge>
                      </div>

                      {demo.reviewer_notes && demo.status !== 'pending' && (
                        <div className="mt-4 p-3 rounded-lg bg-white/5 text-sm text-gray-400">
                          <span className="text-gray-500">Feedback:</span> {demo.reviewer_notes}
                        </div>
                      )}
                    </GlassCard>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}