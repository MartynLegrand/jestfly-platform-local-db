import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Calendar, Clock, User, Check, X, Mail, 
  Video, MessageCircle, Filter, Coins, Plus, Settings
} from "lucide-react";
import { NotificationService } from "@/components/services/NotificationService";
import { AuditService } from "@/components/services/AuditService";
import { bookingService } from "@/components/services/BookingService";
import { toast } from "sonner";
import { format, addDays } from "date-fns";
import StatCard from "@/components/ui/StatCard";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import BookingCard from "@/components/booking/BookingCard";



const bookingTypeConfig = {
  consultation: { label: "Consultation", color: "text-blue-400", bg: "bg-blue-400/10" },
  collaboration: { label: "Collaboration", color: "text-purple-400", bg: "bg-purple-400/10" },
  performance: { label: "Performance", color: "text-emerald-400", bg: "bg-emerald-400/10" },
  interview: { label: "Interview", color: "text-amber-400", bg: "bg-amber-400/10" },
};

const statusConfig = {
  pending: { label: "Pending", variant: "warning" },
  accepted: { label: "Accepted", variant: "success" },
  rejected: { label: "Rejected", variant: "danger" },
  completed: { label: "Completed", variant: "secondary" },
  cancelled: { label: "Cancelled", variant: "secondary" },
};

const ArtistBookings = () => {
  const [filter, setFilter] = useState("pending");
  const [showSlotsModal, setShowSlotsModal] = useState(false);
  const [slotsConfig, setSlotsConfig] = useState({
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(addDays(new Date(), 30), 'yyyy-MM-dd'),
    startTime: '09:00',
    endTime: '18:00',
    slotDuration: 60,
    breakDuration: 15,
    slotType: 'consultation',
    price: 100,
  });
  const queryClient = useQueryClient();

  // Fetch current user
  const { data: currentUser } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ['artist-bookings'],
    queryFn: () => base44.entities.Booking.list('-created_date', 50),
  });

  const updateBooking = useMutation({
    mutationFn: async ({ id, status, booking }) => {
      await base44.entities.Booking.update(id, { status });
      await AuditService.logEntityUpdate('Booking', id, { status });
      
      // Notify requester about status change
      if (booking?.requester_id) {
        if (status === 'accepted') {
          await NotificationService.notifyBookingAccepted(booking.requester_id, booking.title);
        } else if (status === 'rejected') {
          await NotificationService.notifyBookingRejected(booking.requester_id, booking.title);
        }
      }
    },
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries(['artist-bookings']);
      toast.success(status === 'accepted' ? 'Booking aceito!' : 'Booking recusado');
    },
  });

  const displayBookings = bookings.filter(b => filter === "all" || b.status === filter);

  const stats = {
    pending: bookings.filter(b => b.status === 'pending').length,
    accepted: bookings.filter(b => b.status === 'accepted').length,
    completed: bookings.filter(b => b.status === 'completed').length,
    totalEarnings: bookings.filter(b => b.status === 'completed').reduce((sum, b) => sum + (b.price || 0), 0)
  };

  const handleAccept = (booking) => updateBooking.mutate({ id: booking.id, status: 'accepted', booking });
  const handleReject = (booking) => updateBooking.mutate({ id: booking.id, status: 'rejected', booking });

  // Generate slots mutation
  const generateSlots = useMutation({
    mutationFn: async () => {
      if (!currentUser) throw new Error('Usuário não autenticado');
      return bookingService.generateSlots(currentUser.email, {
        startDate: slotsConfig.startDate,
        endDate: slotsConfig.endDate,
        workingHours: { start: slotsConfig.startTime, end: slotsConfig.endTime },
        slotDuration: slotsConfig.slotDuration,
        breakDuration: slotsConfig.breakDuration,
        slotType: slotsConfig.slotType,
        price: slotsConfig.price,
      });
    },
    onSuccess: (slots) => {
      setShowSlotsModal(false);
      toast.success(`${slots.length} horários criados!`);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <GlassBanner
          icon={Calendar}
          title="Bookings"
          subtitle="Gerencie solicitações de agendamento"
          gradient="from-blue-500/20 via-cyan-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
          action={
            <JButton onClick={() => setShowSlotsModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Criar Horários
            </JButton>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-amber-400" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.pending}</p>
                <p className="text-xs text-gray-500">Pendentes</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-blue-400" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.accepted}</p>
                <p className="text-xs text-gray-500">Próximos</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Check className="w-5 h-5 text-emerald-400" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.completed}</p>
                <p className="text-xs text-gray-500">Concluídos</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Coins className="w-5 h-5 text-purple-400" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.totalEarnings} JC</p>
                <p className="text-xs text-gray-500">Receita Total</p>
              </div>
            </div>
          </GlassCard>
        </div>

      {/* Tabs */}
      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList className="bg-surface border border-borderSubtle mb-6">
          <TabsTrigger value="pending" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            Pending ({stats.pending})
          </TabsTrigger>
          <TabsTrigger value="accepted" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            Upcoming
          </TabsTrigger>
          <TabsTrigger value="completed" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            Completed
          </TabsTrigger>
          <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            All
          </TabsTrigger>
        </TabsList>

        <div className="space-y-4 mt-6">
          {displayBookings.map((booking, idx) => {
            const typeConfig = bookingTypeConfig[booking.booking_type] || bookingTypeConfig.consultation;
            const status = statusConfig[booking.status];

            return (
              <SlideUp key={booking.id} delay={idx * 0.05}>
                <GlassCard padding="lg" hover>
                  <div className="flex flex-col md:flex-row md:items-center gap-4">
                    {/* Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <JAvatar fallback={booking.requester_name} size="default" />
                        <div>
                          <h3 className="font-semibold text-white">{booking.title}</h3>
                          <p className="text-sm text-gray-400">{booking.requester_name}</p>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-3 mt-3">
                        <JBadge variant="outline" size="sm" className={typeConfig.bg}>
                          <span className={typeConfig.color}>{typeConfig.label}</span>
                        </JBadge>
                        <JBadge variant={status.variant} size="sm">
                          {status.label}
                        </JBadge>
                        <span className="text-sm text-textSecondary flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {booking.date}
                        </span>
                        <span className="text-sm text-textSecondary flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {booking.time_slot} ({booking.duration_minutes}min)
                        </span>
                        {booking.price && (
                          <span className="text-sm font-medium text-primary">
                            {booking.price} JC
                          </span>
                        )}
                      </div>

                      {booking.notes && (
                        <p className="text-sm text-gray-400 mt-3 italic">"{booking.notes}"</p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      {booking.status === 'pending' && (
                        <>
                          <JButton 
                            variant="success" 
                            size="sm"
                            onClick={() => handleAccept(booking)}
                          >
                            <Check className="h-4 w-4 mr-1" />
                            Accept
                          </JButton>
                          <JButton 
                            variant="danger" 
                            size="sm"
                            onClick={() => handleReject(booking)}
                          >
                            <X className="h-4 w-4 mr-1" />
                            Decline
                          </JButton>
                        </>
                      )}
                      {booking.status === 'accepted' && (
                        <>
                          <JButton variant="outline" size="sm">
                            <Video className="h-4 w-4 mr-1" />
                            Join
                          </JButton>
                          <JButton variant="ghost" size="sm">
                            <MessageCircle className="h-4 w-4" />
                          </JButton>
                        </>
                      )}
                      <JButton variant="ghost" size="sm">
                        <Mail className="h-4 w-4" />
                      </JButton>
                    </div>
                  </div>
                </GlassCard>
              </SlideUp>
            );
          })}

          {displayBookings.length === 0 && (
            <GlassCard padding="lg" className="text-center">
              <Calendar className="h-12 w-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-500">Nenhum booking encontrado</p>
            </GlassCard>
          )}
        </div>
      </Tabs>

      {/* Slots Generation Modal */}
      <Dialog open={showSlotsModal} onOpenChange={setShowSlotsModal}>
        <DialogContent className="bg-[#0a0a12] border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-purple-400" />
              Configurar Disponibilidade
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Data Início</Label>
                <Input
                  type="date"
                  value={slotsConfig.startDate}
                  onChange={(e) => setSlotsConfig({ ...slotsConfig, startDate: e.target.value })}
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div>
                <Label>Data Fim</Label>
                <Input
                  type="date"
                  value={slotsConfig.endDate}
                  onChange={(e) => setSlotsConfig({ ...slotsConfig, endDate: e.target.value })}
                  className="bg-white/5 border-white/10"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Horário Início</Label>
                <Input
                  type="time"
                  value={slotsConfig.startTime}
                  onChange={(e) => setSlotsConfig({ ...slotsConfig, startTime: e.target.value })}
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div>
                <Label>Horário Fim</Label>
                <Input
                  type="time"
                  value={slotsConfig.endTime}
                  onChange={(e) => setSlotsConfig({ ...slotsConfig, endTime: e.target.value })}
                  className="bg-white/5 border-white/10"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Duração (min)</Label>
                <Select 
                  value={String(slotsConfig.slotDuration)} 
                  onValueChange={(v) => setSlotsConfig({ ...slotsConfig, slotDuration: parseInt(v) })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 min</SelectItem>
                    <SelectItem value="45">45 min</SelectItem>
                    <SelectItem value="60">1 hora</SelectItem>
                    <SelectItem value="90">1h30</SelectItem>
                    <SelectItem value="120">2 horas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Intervalo (min)</Label>
                <Select 
                  value={String(slotsConfig.breakDuration)} 
                  onValueChange={(v) => setSlotsConfig({ ...slotsConfig, breakDuration: parseInt(v) })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Sem intervalo</SelectItem>
                    <SelectItem value="10">10 min</SelectItem>
                    <SelectItem value="15">15 min</SelectItem>
                    <SelectItem value="30">30 min</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Tipo de Sessão</Label>
                <Select 
                  value={slotsConfig.slotType} 
                  onValueChange={(v) => setSlotsConfig({ ...slotsConfig, slotType: v })}
                >
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="consultation">Consultoria</SelectItem>
                    <SelectItem value="collaboration">Colaboração</SelectItem>
                    <SelectItem value="performance">Performance</SelectItem>
                    <SelectItem value="interview">Entrevista</SelectItem>
                    <SelectItem value="custom">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Preço (JC)</Label>
                <Input
                  type="number"
                  value={slotsConfig.price}
                  onChange={(e) => setSlotsConfig({ ...slotsConfig, price: parseInt(e.target.value) || 0 })}
                  className="bg-white/5 border-white/10"
                  min={0}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <JButton variant="ghost" onClick={() => setShowSlotsModal(false)}>
              Cancelar
            </JButton>
            <JButton 
              glow 
              onClick={() => generateSlots.mutate()}
              disabled={generateSlots.isPending}
            >
              {generateSlots.isPending ? 'Criando...' : 'Criar Horários'}
            </JButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
};

export default ArtistBookings;