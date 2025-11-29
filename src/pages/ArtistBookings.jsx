import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Calendar, Clock, Users, CheckCircle, XCircle, Plus,
  Settings, TrendingUp, Coins, MessageSquare, RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { createPageUrl } from '@/utils';

import GlassBanner from '@/components/ui/GlassBanner';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import BookingCalendar from '@/components/booking/BookingCalendar';
import BookingCard from '@/components/booking/BookingCard';
import { bookingService } from '@/components/services/BookingService';
import { toast } from 'sonner';

export default function ArtistBookings() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('calendar');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generateConfig, setGenerateConfig] = useState({
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(addDays(new Date(), 30), 'yyyy-MM-dd'),
    slotDuration: 60,
    breakDuration: 15,
    startTime: '09:00',
    endTime: '18:00',
    slotType: 'consultation',
    price: 100,
  });

  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Get artist's slots
  const { data: slots = [] } = useQuery({
    queryKey: ['artist-slots', user?.email],
    queryFn: () => base44.entities.BookingSlot.filter({ artist_id: user.email }),
    enabled: !!user?.email,
  });

  // Get artist's bookings
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['artist-bookings', user?.email],
    queryFn: () => bookingService.getArtistBookings(user.email),
    enabled: !!user?.email,
  });

  // Get stats
  const { data: stats } = useQuery({
    queryKey: ['artist-booking-stats', user?.email],
    queryFn: () => bookingService.getArtistBookingStats(user.email),
    enabled: !!user?.email,
  });

  // Generate slots mutation
  const generateMutation = useMutation({
    mutationFn: () => bookingService.generateSlots(user.email, {
      startDate: generateConfig.startDate,
      endDate: generateConfig.endDate,
      workingHours: { start: generateConfig.startTime, end: generateConfig.endTime },
      slotDuration: parseInt(generateConfig.slotDuration),
      breakDuration: parseInt(generateConfig.breakDuration),
      slotType: generateConfig.slotType,
      price: parseInt(generateConfig.price),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artist-slots'] });
      setShowGenerateModal(false);
    },
  });

  // Accept booking mutation
  const acceptMutation = useMutation({
    mutationFn: (booking) => bookingService.acceptBooking(booking.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['artist-bookings'] });
      toast.success('Booking aceito! Não esqueça de sincronizar com o calendário.');
    },
  });

  // Reject booking mutation
  const rejectMutation = useMutation({
    mutationFn: (booking) => bookingService.rejectBooking(booking.id, 'Indisponível no momento'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['artist-bookings'] }),
  });

  // Complete booking mutation
  const completeMutation = useMutation({
    mutationFn: (booking) => bookingService.completeBooking(booking.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['artist-bookings'] }),
  });

  // Cancel booking mutation
  const cancelMutation = useMutation({
    mutationFn: (booking) => bookingService.cancelBooking(booking.id, false),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['artist-bookings'] }),
  });

  // Block/Unblock slot
  const blockMutation = useMutation({
    mutationFn: (slot) => bookingService.blockSlot(slot.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['artist-slots'] }),
  });

  const unblockMutation = useMutation({
    mutationFn: (slot) => bookingService.unblockSlot(slot.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['artist-slots'] }),
  });

  // Filter bookings
  const filteredBookings = bookings.filter(b => 
    statusFilter === 'all' || b.status === statusFilter
  );

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Calendar}
          title="Gerenciar Agenda"
          subtitle="Configure seus horários disponíveis e gerencie reservas"
          gradient="from-green-500/20 via-blue-500/10 to-transparent"
          iconColor="text-green-400"
          iconBg="bg-green-500/20"
          action={
            <JButton onClick={() => setShowGenerateModal(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Gerar Horários
            </JButton>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: 'Total', value: stats?.total || 0, icon: Calendar, color: 'text-purple-400', bg: 'bg-purple-500/20' },
            { label: 'Pendentes', value: stats?.pending || 0, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/20' },
            { label: 'Confirmadas', value: stats?.accepted || 0, icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20' },
            { label: 'Concluídas', value: stats?.completed || 0, icon: CheckCircle, color: 'text-blue-400', bg: 'bg-blue-500/20' },
            { label: 'Faturamento', value: `${stats?.totalEarned || 0} JC`, icon: Coins, color: 'text-amber-400', bg: 'bg-amber-500/20' },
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
                <p className={cn("text-lg font-bold", stat.color)}>{stat.value}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-white/5">
            <TabsTrigger value="calendar" className="gap-1.5">
              <Calendar className="h-4 w-4" />
              Calendário
            </TabsTrigger>
            <TabsTrigger value="bookings" className="gap-1.5">
              <Users className="h-4 w-4" />
              Reservas
              {stats?.pending > 0 && (
                <JBadge className="bg-red-500 text-white ml-1">{stats.pending}</JBadge>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Content */}
        {tab === 'calendar' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <BookingCalendar
                slots={slots}
                bookings={bookings}
                selectedDate={selectedDate}
                onDateSelect={setSelectedDate}
                isArtistView
                onBlockSlot={(slot) => blockMutation.mutate(slot)}
                onUnblockSlot={(slot) => unblockMutation.mutate(slot)}
              />
            </div>

            {/* Pending bookings sidebar */}
            <GlassCard>
              <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-400" />
                Aguardando Resposta
              </h4>
              
              {bookings.filter(b => b.status === 'pending').length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  Nenhuma reserva pendente
                </p>
              ) : (
                <div className="space-y-3">
                  {bookings.filter(b => b.status === 'pending').slice(0, 5).map(booking => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      isArtistView
                      compact
                      onAccept={(b) => acceptMutation.mutate(b)}
                      onReject={(b) => rejectMutation.mutate(b)}
                    />
                  ))}
                </div>
              )}
            </GlassCard>
          </div>
        )}

        {tab === 'bookings' && (
          <div className="space-y-4">
            {/* Filter */}
            <div className="flex gap-2 flex-wrap">
              {['all', 'pending', 'accepted', 'completed', 'cancelled'].map(status => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm transition-colors",
                    statusFilter === status
                      ? "bg-purple-500 text-white"
                      : "bg-white/5 text-gray-400 hover:bg-white/10"
                  )}
                >
                  {status === 'all' && 'Todas'}
                  {status === 'pending' && 'Pendentes'}
                  {status === 'accepted' && 'Confirmadas'}
                  {status === 'completed' && 'Concluídas'}
                  {status === 'cancelled' && 'Canceladas'}
                </button>
              ))}
            </div>

            {/* Bookings grid */}
            {filteredBookings.length === 0 ? (
              <GlassCard className="text-center py-16">
                <Calendar className="h-16 w-16 text-gray-700 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-white mb-2">Nenhuma reserva</h4>
                <p className="text-gray-500">As reservas dos fãs aparecerão aqui</p>
              </GlassCard>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredBookings.map((booking, idx) => (
                  <motion.div
                    key={booking.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                  >
                    <BookingCard
                      booking={booking}
                      isArtistView
                      onAccept={(b) => acceptMutation.mutate(b)}
                      onReject={(b) => rejectMutation.mutate(b)}
                      onComplete={(b) => completeMutation.mutate(b)}
                      onCancel={(b) => cancelMutation.mutate(b)}
                    />
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Generate Slots Modal */}
        <Dialog open={showGenerateModal} onOpenChange={setShowGenerateModal}>
          <DialogContent className="bg-[#0a0a12] border-white/10 max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-white">Gerar Horários Disponíveis</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Data Início</Label>
                  <Input
                    type="date"
                    value={generateConfig.startDate}
                    onChange={(e) => setGenerateConfig({ ...generateConfig, startDate: e.target.value })}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Data Fim</Label>
                  <Input
                    type="date"
                    value={generateConfig.endDate}
                    onChange={(e) => setGenerateConfig({ ...generateConfig, endDate: e.target.value })}
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Horário Início</Label>
                  <Input
                    type="time"
                    value={generateConfig.startTime}
                    onChange={(e) => setGenerateConfig({ ...generateConfig, startTime: e.target.value })}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Horário Fim</Label>
                  <Input
                    type="time"
                    value={generateConfig.endTime}
                    onChange={(e) => setGenerateConfig({ ...generateConfig, endTime: e.target.value })}
                    className="bg-white/5 border-white/10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Duração (min)</Label>
                  <Select
                    value={generateConfig.slotDuration.toString()}
                    onValueChange={(v) => setGenerateConfig({ ...generateConfig, slotDuration: v })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 minutos</SelectItem>
                      <SelectItem value="45">45 minutos</SelectItem>
                      <SelectItem value="60">60 minutos</SelectItem>
                      <SelectItem value="90">90 minutos</SelectItem>
                      <SelectItem value="120">120 minutos</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Intervalo (min)</Label>
                  <Select
                    value={generateConfig.breakDuration.toString()}
                    onValueChange={(v) => setGenerateConfig({ ...generateConfig, breakDuration: v })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Sem intervalo</SelectItem>
                      <SelectItem value="10">10 minutos</SelectItem>
                      <SelectItem value="15">15 minutos</SelectItem>
                      <SelectItem value="30">30 minutos</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tipo</Label>
                  <Select
                    value={generateConfig.slotType}
                    onValueChange={(v) => setGenerateConfig({ ...generateConfig, slotType: v })}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="consultation">Consultoria</SelectItem>
                      <SelectItem value="performance">Performance</SelectItem>
                      <SelectItem value="collaboration">Colaboração</SelectItem>
                      <SelectItem value="interview">Entrevista</SelectItem>
                      <SelectItem value="custom">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Preço (JestCoins)</Label>
                  <Input
                    type="number"
                    value={generateConfig.price}
                    onChange={(e) => setGenerateConfig({ ...generateConfig, price: e.target.value })}
                    className="bg-white/5 border-white/10"
                    min="0"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <JButton
                  variant="secondary"
                  className="flex-1"
                  onClick={() => setShowGenerateModal(false)}
                >
                  Cancelar
                </JButton>
                <JButton
                  className="flex-1"
                  onClick={() => generateMutation.mutate()}
                  disabled={generateMutation.isPending}
                >
                  {generateMutation.isPending ? 'Gerando...' : 'Gerar Horários'}
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}