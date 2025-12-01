import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Calendar, Clock, Users, CheckCircle, XCircle, 
  Search, Filter, MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { createPageUrl } from '@/utils';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import BookingCard from '@/components/booking/BookingCard';
import { bookingService } from '@/components/services/BookingService';

export default function FanBookings() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);

  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Get user's bookings
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['fan-bookings', user?.email],
    queryFn: () => bookingService.getUserBookings(user.email),
    enabled: !!user?.email,
  });

  // Cancel booking mutation
  const cancelMutation = useMutation({
    mutationFn: (booking) => bookingService.cancelBooking(booking.id, true),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fan-bookings'] });
      setSelectedBooking(null);
    },
  });

  // Filter bookings
  const filteredBookings = bookings.filter(booking => {
    const matchSearch = !search || 
      booking.title?.toLowerCase().includes(search.toLowerCase()) ||
      booking.artist_name?.toLowerCase().includes(search.toLowerCase());
    
    const matchTab = tab === 'all' || booking.status === tab;

    return matchSearch && matchTab;
  });

  // Stats
  const stats = {
    total: bookings.length,
    pending: bookings.filter(b => b.status === 'pending').length,
    accepted: bookings.filter(b => b.status === 'accepted').length,
    completed: bookings.filter(b => b.status === 'completed').length,
  };

  const handleCancel = (booking) => {
    if (confirm('Tem certeza que deseja cancelar esta reserva?')) {
      cancelMutation.mutate(booking);
    }
  };

  const handleMessage = (booking) => {
    // Navigate to messages with this artist
    window.location.href = createPageUrl(`Messages?user=${booking.artist_id}`);
  };

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Calendar}
          title="Minhas Reservas"
          subtitle="Gerencie suas reservas com artistas da plataforma Jestfly"
          gradient="from-blue-500/20 via-purple-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
          action={
            <JButton onClick={() => window.location.href = createPageUrl('PublicBookings')} className="gap-2">
              <Calendar className="h-4 w-4" />
              Agendar Novo
            </JButton>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: stats.total, icon: Calendar, color: 'text-purple-400', bg: 'bg-purple-500/20' },
            { label: 'Pendentes', value: stats.pending, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/20' },
            { label: 'Confirmadas', value: stats.accepted, icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20' },
            { label: 'Concluídas', value: stats.completed, icon: CheckCircle, color: 'text-blue-400', bg: 'bg-blue-500/20' },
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
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="bg-white/5">
                <TabsTrigger value="all">Todas</TabsTrigger>
                <TabsTrigger value="pending">Pendentes</TabsTrigger>
                <TabsTrigger value="accepted">Confirmadas</TabsTrigger>
                <TabsTrigger value="completed">Concluídas</TabsTrigger>
                <TabsTrigger value="cancelled">Canceladas</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Buscar reservas..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 bg-white/5 border-white/10"
              />
            </div>
          </div>
        </GlassCard>

        {/* Bookings List */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-48 bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <GlassCard className="text-center py-16">
            <Calendar className="h-16 w-16 text-gray-700 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-white mb-2">
              {tab === 'all' ? 'Nenhuma reserva encontrada' : `Nenhuma reserva ${tab}`}
            </h4>
            <p className="text-gray-500 mb-6">
              Explore artistas e faça sua primeira reserva
            </p>
            <JButton onClick={() => window.location.href = createPageUrl('PublicBookings')}>
              Explorar Artistas
            </JButton>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AnimatePresence>
              {filteredBookings.map((booking, idx) => (
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <BookingCard
                    booking={booking}
                    isArtistView={false}
                    onCancel={handleCancel}
                    onMessage={handleMessage}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}