import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Music, Play, Pause, CheckCircle, XCircle, Clock, 
  Mail, ExternalLink, Search, Filter, Headphones,
  User, Calendar, MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const STATUS_CONFIG = {
  pending: { label: 'Pendente', color: 'bg-amber-500/20 text-amber-400', icon: Clock },
  reviewed: { label: 'Analisado', color: 'bg-blue-500/20 text-blue-400', icon: Headphones },
  accepted: { label: 'Aceito', color: 'bg-green-500/20 text-green-400', icon: CheckCircle },
  rejected: { label: 'Recusado', color: 'bg-red-500/20 text-red-400', icon: XCircle },
};

function DemoCard({ demo, onReview, onPlay, isPlaying }) {
  const status = STATUS_CONFIG[demo.status] || STATUS_CONFIG.pending;
  const StatusIcon = status.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
    >
      <GlassCard hover>
        <div className="flex items-start gap-4">
          {/* Play Button / Cover */}
          <button 
            onClick={() => onPlay(demo)}
            className={cn(
              "w-16 h-16 rounded-xl flex items-center justify-center shrink-0 transition-all",
              isPlaying ? "bg-primary" : "bg-purple-500/20 hover:bg-purple-500/30"
            )}
          >
            {isPlaying ? (
              <Pause className="h-6 w-6 text-white" />
            ) : (
              <Play className="h-6 w-6 text-purple-400 ml-1" />
            )}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <div>
                <h4 className="font-semibold text-white line-clamp-1">{demo.track_title}</h4>
                <p className="text-sm text-gray-400">{demo.artist_name}</p>
              </div>
              <JBadge className={status.color}>
                <StatusIcon className="h-3 w-3 mr-1" />
                {status.label}
              </JBadge>
            </div>

            <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
              <JBadge variant="secondary" size="sm">{demo.genre}</JBadge>
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {format(new Date(demo.created_date), "dd/MM/yyyy", { locale: ptBR })}
              </span>
            </div>

            {demo.description && (
              <p className="text-xs text-gray-500 line-clamp-2 mb-3">{demo.description}</p>
            )}

            <div className="flex items-center gap-2 flex-wrap">
              <a 
                href={`mailto:${demo.email}`}
                className="text-xs text-gray-400 hover:text-white flex items-center gap-1"
              >
                <Mail className="h-3 w-3" />
                {demo.email}
              </a>
              {demo.streaming_link && (
                <a 
                  href={demo.streaming_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1"
                >
                  <ExternalLink className="h-3 w-3" />
                  Stream
                </a>
              )}
              {demo.social_link && (
                <a 
                  href={demo.social_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1"
                >
                  <User className="h-3 w-3" />
                  Social
                </a>
              )}
            </div>
          </div>

          {/* Actions */}
          {demo.status === 'pending' && (
            <div className="flex flex-col gap-2">
              <JButton 
                size="sm" 
                className="gap-1"
                onClick={() => onReview(demo, 'accepted')}
              >
                <CheckCircle className="h-4 w-4" />
                Aceitar
              </JButton>
              <JButton 
                variant="secondary" 
                size="sm" 
                className="gap-1"
                onClick={() => onReview(demo, 'rejected')}
              >
                <XCircle className="h-4 w-4" />
                Recusar
              </JButton>
            </div>
          )}
        </div>
      </GlassCard>
    </motion.div>
  );
}

export default function AdminDemos() {
  const [user, setUser] = useState(null);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [playingId, setPlayingId] = useState(null);
  const [audioRef, setAudioRef] = useState(null);
  const [reviewModal, setReviewModal] = useState({ open: false, demo: null, action: null });
  const [notes, setNotes] = useState('');

  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Fetch all demos
  const { data: demos = [], isLoading } = useQuery({
    queryKey: ['admin-demos'],
    queryFn: () => base44.entities.DemoSubmission.list('-created_date'),
  });

  // Review mutation
  const reviewMutation = useMutation({
    mutationFn: async ({ demoId, status, reviewer_notes }) => {
      await base44.entities.DemoSubmission.update(demoId, {
        status,
        reviewer_notes,
      });

      // Get demo details for notification
      const demo = demos.find(d => d.id === demoId);
      if (demo) {
        // Send email notification
        const statusText = status === 'accepted' 
          ? 'Sua demo foi ACEITA! Entraremos em contato em breve.'
          : 'Infelizmente sua demo não foi aprovada desta vez.';

        await base44.integrations.Core.SendEmail({
          to: demo.email,
          subject: `Demo "${demo.track_title}" - ${status === 'accepted' ? 'Aceita!' : 'Atualização'}`,
          body: `
Olá ${demo.artist_name},

${statusText}

${reviewer_notes ? `Feedback: ${reviewer_notes}` : ''}

Track: ${demo.track_title}
Gênero: ${demo.genre}

${status === 'accepted' ? 'Obrigado por compartilhar sua música conosco!' : 'Continue produzindo e tente novamente!'}

Jestfly Team
          `,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-demos'] });
      setReviewModal({ open: false, demo: null, action: null });
      setNotes('');
      toast.success('Demo atualizada!');
    },
  });

  // Filter demos
  const filteredDemos = demos.filter(d => {
    const matchStatus = statusFilter === 'all' || d.status === statusFilter;
    const matchSearch = !search || 
      d.track_title?.toLowerCase().includes(search.toLowerCase()) ||
      d.artist_name?.toLowerCase().includes(search.toLowerCase()) ||
      d.email?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const handlePlay = (demo) => {
    if (playingId === demo.id) {
      audioRef?.pause();
      setPlayingId(null);
    } else if (demo.file_url) {
      if (audioRef) audioRef.pause();
      const audio = new Audio(demo.file_url);
      audio.play();
      audio.onended = () => setPlayingId(null);
      setAudioRef(audio);
      setPlayingId(demo.id);
    } else if (demo.streaming_link) {
      window.open(demo.streaming_link, '_blank');
    }
  };

  const handleReview = (demo, action) => {
    setReviewModal({ open: true, demo, action });
  };

  const confirmReview = () => {
    if (!reviewModal.demo) return;
    reviewMutation.mutate({
      demoId: reviewModal.demo.id,
      status: reviewModal.action,
      reviewer_notes: notes,
    });
  };

  const stats = {
    total: demos.length,
    pending: demos.filter(d => d.status === 'pending').length,
    accepted: demos.filter(d => d.status === 'accepted').length,
    rejected: demos.filter(d => d.status === 'rejected').length,
  };

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Music}
          title="Gerenciar Demos"
          subtitle="Revise, aprove ou recuse demos enviadas por artistas"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: stats.total, icon: Music, color: 'text-purple-400', bg: 'bg-purple-500/20' },
            { label: 'Pendentes', value: stats.pending, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/20' },
            { label: 'Aceitas', value: stats.accepted, icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20' },
            { label: 'Recusadas', value: stats.rejected, icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/20' },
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

        {/* Filters */}
        <GlassCard>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <Tabs value={statusFilter} onValueChange={setStatusFilter}>
              <TabsList className="bg-white/5">
                <TabsTrigger value="pending">Pendentes ({stats.pending})</TabsTrigger>
                <TabsTrigger value="accepted">Aceitas</TabsTrigger>
                <TabsTrigger value="rejected">Recusadas</TabsTrigger>
                <TabsTrigger value="all">Todas</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Buscar demos..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 bg-white/5 border-white/10"
              />
            </div>
          </div>
        </GlassCard>

        {/* Demos List */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredDemos.length === 0 ? (
          <GlassCard className="text-center py-16">
            <Music className="h-16 w-16 text-gray-700 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-white mb-2">Nenhuma demo encontrada</h4>
            <p className="text-gray-500">
              {statusFilter === 'pending' 
                ? 'Não há demos pendentes de revisão' 
                : 'Tente uma busca diferente ou mude os filtros'}
            </p>
          </GlassCard>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {filteredDemos.map((demo, idx) => (
                <motion.div
                  key={demo.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <DemoCard
                    demo={demo}
                    onReview={handleReview}
                    onPlay={handlePlay}
                    isPlaying={playingId === demo.id}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Review Modal */}
      <Dialog open={reviewModal.open} onOpenChange={(open) => setReviewModal({ ...reviewModal, open })}>
        <DialogContent className="bg-surface border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              {reviewModal.action === 'accepted' ? (
                <>
                  <CheckCircle className="h-5 w-5 text-green-400" />
                  Aceitar Demo
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-red-400" />
                  Recusar Demo
                </>
              )}
            </DialogTitle>
          </DialogHeader>

          {reviewModal.demo && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-white/5">
                <p className="font-medium text-white">{reviewModal.demo.track_title}</p>
                <p className="text-sm text-gray-400">{reviewModal.demo.artist_name}</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-400">Feedback (opcional)</label>
                <Textarea
                  placeholder="Escreva um feedback para o artista..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="bg-white/5 border-white/10"
                  rows={3}
                />
              </div>

              <div className="flex gap-3">
                <JButton
                  variant="secondary"
                  onClick={() => setReviewModal({ open: false, demo: null, action: null })}
                  className="flex-1"
                >
                  Cancelar
                </JButton>
                <JButton
                  onClick={confirmReview}
                  disabled={reviewMutation.isPending}
                  className={cn(
                    "flex-1 gap-2",
                    reviewModal.action === 'accepted' 
                      ? "bg-green-600 hover:bg-green-700" 
                      : "bg-red-600 hover:bg-red-700"
                  )}
                >
                  {reviewMutation.isPending ? 'Salvando...' : 'Confirmar'}
                </JButton>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}