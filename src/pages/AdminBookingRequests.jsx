import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Calendar, Search, Filter, Check, X, Mail, Phone, MapPin,
  Users, DollarSign, Clock, MessageSquare, Send, ExternalLink,
  Building, Eye, ChevronDown, AlertCircle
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const STATUS_CONFIG = {
  pending_review: { label: 'Aguardando', color: 'bg-amber-500/20 text-amber-400', icon: Clock },
  admin_confirmed: { label: 'Admin OK', color: 'bg-blue-500/20 text-blue-400', icon: Check },
  artist_confirmed: { label: 'Artista OK', color: 'bg-purple-500/20 text-purple-400', icon: Check },
  confirmed: { label: 'Confirmado', color: 'bg-green-500/20 text-green-400', icon: Check },
  rejected: { label: 'Rejeitado', color: 'bg-red-500/20 text-red-400', icon: X },
  cancelled: { label: 'Cancelado', color: 'bg-gray-500/20 text-gray-400', icon: X },
  completed: { label: 'Concluído', color: 'bg-emerald-500/20 text-emerald-400', icon: Check },
};

const TYPE_LABELS = {
  show_date: 'Show / Apresentação',
  meeting: 'Reunião',
  collaboration: 'Colaboração',
  interview: 'Entrevista',
  private_event: 'Evento Privado',
  festival: 'Festival',
  brand_partnership: 'Parceria de Marca',
};

const BUDGET_LABELS = {
  under_5k: '< $5K',
  '5k_10k': '$5K - $10K',
  '10k_25k': '$10K - $25K',
  '25k_50k': '$25K - $50K',
  '50k_100k': '$50K - $100K',
  over_100k: '$100K+',
  to_discuss: 'A discutir',
};

export default function AdminBookingRequests() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [showEmailModal, setShowEmailModal] = useState(false);

  const queryClient = useQueryClient();

  // Fetch booking requests
  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['admin-booking-requests'],
    queryFn: () => base44.entities.BookingRequest.list('-created_date'),
  });

  // Update status mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const user = await base44.auth.me();
      return base44.entities.BookingRequest.update(id, {
        ...data,
        ...(data.status === 'admin_confirmed' && {
          admin_confirmed_at: new Date().toISOString(),
          admin_confirmed_by: user?.email,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-booking-requests'] });
      toast.success('Solicitação atualizada!');
    },
  });

  // Send email mutation
  const sendEmailMutation = useMutation({
    mutationFn: async ({ to, subject, body }) => {
      await base44.integrations.Core.SendEmail({
        to,
        subject,
        body,
      });
    },
    onSuccess: () => {
      toast.success('Email enviado!');
      setShowEmailModal(false);
      setEmailSubject('');
      setEmailBody('');
    },
    onError: () => {
      toast.error('Erro ao enviar email');
    },
  });

  // Filter requests
  const filteredRequests = requests.filter(r => {
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchSearch = !search || 
      r.requester_name?.toLowerCase().includes(search.toLowerCase()) ||
      r.requester_email?.toLowerCase().includes(search.toLowerCase()) ||
      r.company_or_project?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  // Stats
  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === 'pending_review').length,
    confirmed: requests.filter(r => r.status === 'confirmed' || r.status === 'completed').length,
    rejected: requests.filter(r => r.status === 'rejected' || r.status === 'cancelled').length,
  };

  const handleApprove = (request) => {
    updateMutation.mutate({
      id: request.id,
      data: { status: 'admin_confirmed', admin_notes: adminNotes },
    });
    setSelectedRequest(null);
    setAdminNotes('');
  };

  const handleReject = (request) => {
    updateMutation.mutate({
      id: request.id,
      data: { status: 'rejected', admin_notes: adminNotes },
    });
    setSelectedRequest(null);
    setAdminNotes('');
  };

  const openEmailModal = (request) => {
    setSelectedRequest(request);
    setEmailSubject(`Re: Solicitação de ${TYPE_LABELS[request.booking_type] || 'Booking'}`);
    setEmailBody(`Olá ${request.requester_name},\n\nObrigado pelo seu interesse!\n\n`);
    setShowEmailModal(true);
  };

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Calendar}
          title="Solicitações de Booking"
          subtitle="Gerencie solicitações públicas de shows, eventos e parcerias"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total', value: stats.total, color: 'text-purple-400' },
            { label: 'Pendentes', value: stats.pending, color: 'text-amber-400' },
            { label: 'Confirmados', value: stats.confirmed, color: 'text-green-400' },
            { label: 'Rejeitados', value: stats.rejected, color: 'text-red-400' },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <GlassCard className="text-center p-4">
                <p className="text-xs text-gray-500">{stat.label}</p>
                <p className={cn("text-2xl font-bold", stat.color)}>{stat.value}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>

        {/* Filters */}
        <GlassCard>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <Tabs value={statusFilter} onValueChange={setStatusFilter}>
              <TabsList className="bg-white/5 flex-wrap">
                <TabsTrigger value="all">Todos</TabsTrigger>
                <TabsTrigger value="pending_review">Pendentes</TabsTrigger>
                <TabsTrigger value="admin_confirmed">Admin OK</TabsTrigger>
                <TabsTrigger value="confirmed">Confirmados</TabsTrigger>
                <TabsTrigger value="rejected">Rejeitados</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Buscar..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 bg-white/5 border-white/10"
              />
            </div>
          </div>
        </GlassCard>

        {/* Requests List */}
        <div className="space-y-4">
          {isLoading ? (
            <GlassCard className="text-center py-12 text-gray-500">
              Carregando...
            </GlassCard>
          ) : filteredRequests.length === 0 ? (
            <GlassCard className="text-center py-12">
              <Calendar className="h-12 w-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-500">Nenhuma solicitação encontrada</p>
            </GlassCard>
          ) : (
            <AnimatePresence>
              {filteredRequests.map((request, idx) => {
                const statusConfig = STATUS_CONFIG[request.status] || STATUS_CONFIG.pending_review;
                const StatusIcon = statusConfig.icon;

                return (
                  <motion.div
                    key={request.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ delay: idx * 0.03 }}
                  >
                    <GlassCard hover className="cursor-pointer" onClick={() => setSelectedRequest(request)}>
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center shrink-0">
                            <Calendar className="h-6 w-6 text-purple-400" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-semibold text-white">{request.requester_name}</h3>
                              <JBadge className={statusConfig.color}>
                                <StatusIcon className="h-3 w-3 mr-1" />
                                {statusConfig.label}
                              </JBadge>
                            </div>
                            <p className="text-sm text-gray-400 mt-1">
                              {TYPE_LABELS[request.booking_type] || request.booking_type}
                              {request.company_or_project && ` • ${request.company_or_project}`}
                            </p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                              <span className="flex items-center gap-1">
                                <Mail className="h-3 w-3" />
                                {request.requester_email}
                              </span>
                              {request.budget_range && (
                                <span className="flex items-center gap-1">
                                  <DollarSign className="h-3 w-3" />
                                  {BUDGET_LABELS[request.budget_range] || request.budget_range}
                                </span>
                              )}
                              {request.event_location && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3" />
                                  {request.event_location}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {request.status === 'pending_review' && (
                            <>
                              <JButton
                                size="sm"
                                variant="success"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleApprove(request);
                                }}
                              >
                                <Check className="h-4 w-4" />
                              </JButton>
                              <JButton
                                size="sm"
                                variant="danger"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleReject(request);
                                }}
                              >
                                <X className="h-4 w-4" />
                              </JButton>
                            </>
                          )}
                          <JButton
                            size="sm"
                            variant="secondary"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEmailModal(request);
                            }}
                          >
                            <Send className="h-4 w-4" />
                          </JButton>
                        </div>
                      </div>
                    </GlassCard>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      <Dialog open={!!selectedRequest && !showEmailModal} onOpenChange={() => setSelectedRequest(null)}>
        <DialogContent className="bg-surface border-white/10 max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedRequest && (
            <>
              <DialogHeader>
                <DialogTitle className="text-white flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
                    <Calendar className="h-5 w-5 text-purple-400" />
                  </div>
                  <div>
                    <p>{selectedRequest.requester_name}</p>
                    <p className="text-sm font-normal text-gray-400">
                      {TYPE_LABELS[selectedRequest.booking_type]}
                    </p>
                  </div>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6 mt-4">
                {/* Status */}
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">Status:</span>
                  <JBadge className={STATUS_CONFIG[selectedRequest.status]?.color}>
                    {STATUS_CONFIG[selectedRequest.status]?.label}
                  </JBadge>
                </div>

                {/* Contact Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-white/5">
                    <div className="flex items-center gap-2 text-gray-400 mb-1">
                      <Mail className="h-4 w-4" />
                      <span className="text-xs">Email</span>
                    </div>
                    <p className="text-white text-sm">{selectedRequest.requester_email}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-white/5">
                    <div className="flex items-center gap-2 text-gray-400 mb-1">
                      <Phone className="h-4 w-4" />
                      <span className="text-xs">Telefone</span>
                    </div>
                    <p className="text-white text-sm">{selectedRequest.requester_phone}</p>
                  </div>
                </div>

                {/* Details */}
                <div className="grid grid-cols-2 gap-4">
                  {selectedRequest.company_or_project && (
                    <div className="p-4 rounded-lg bg-white/5">
                      <div className="flex items-center gap-2 text-gray-400 mb-1">
                        <Building className="h-4 w-4" />
                        <span className="text-xs">Empresa/Projeto</span>
                      </div>
                      <p className="text-white text-sm">{selectedRequest.company_or_project}</p>
                    </div>
                  )}
                  {selectedRequest.event_location && (
                    <div className="p-4 rounded-lg bg-white/5">
                      <div className="flex items-center gap-2 text-gray-400 mb-1">
                        <MapPin className="h-4 w-4" />
                        <span className="text-xs">Local</span>
                      </div>
                      <p className="text-white text-sm">{selectedRequest.event_location}</p>
                    </div>
                  )}
                  {selectedRequest.budget_range && (
                    <div className="p-4 rounded-lg bg-white/5">
                      <div className="flex items-center gap-2 text-gray-400 mb-1">
                        <DollarSign className="h-4 w-4" />
                        <span className="text-xs">Budget</span>
                      </div>
                      <p className="text-white text-sm">{BUDGET_LABELS[selectedRequest.budget_range]}</p>
                    </div>
                  )}
                  {selectedRequest.expected_audience && (
                    <div className="p-4 rounded-lg bg-white/5">
                      <div className="flex items-center gap-2 text-gray-400 mb-1">
                        <Users className="h-4 w-4" />
                        <span className="text-xs">Público Esperado</span>
                      </div>
                      <p className="text-white text-sm">{selectedRequest.expected_audience.toLocaleString()}</p>
                    </div>
                  )}
                </div>

                {/* Preferred Dates */}
                {selectedRequest.preferred_dates?.length > 0 && (
                  <div className="p-4 rounded-lg bg-white/5">
                    <div className="flex items-center gap-2 text-gray-400 mb-2">
                      <Calendar className="h-4 w-4" />
                      <span className="text-xs">Datas Preferidas</span>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      {selectedRequest.preferred_dates.map((date, idx) => (
                        <JBadge key={idx} variant="secondary">
                          {format(new Date(date), 'dd/MM/yyyy')}
                        </JBadge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Message */}
                {selectedRequest.message_details && (
                  <div className="p-4 rounded-lg bg-white/5">
                    <div className="flex items-center gap-2 text-gray-400 mb-2">
                      <MessageSquare className="h-4 w-4" />
                      <span className="text-xs">Mensagem</span>
                    </div>
                    <p className="text-white text-sm whitespace-pre-wrap">{selectedRequest.message_details}</p>
                  </div>
                )}

                {/* Admin Notes */}
                {selectedRequest.status === 'pending_review' && (
                  <div className="space-y-2">
                    <label className="text-sm text-gray-400">Notas do Admin</label>
                    <Textarea
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Adicionar notas internas..."
                      className="bg-white/5 border-white/10"
                      rows={3}
                    />
                  </div>
                )}

                {selectedRequest.admin_notes && (
                  <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <p className="text-xs text-amber-400 mb-1">Notas do Admin:</p>
                    <p className="text-white text-sm">{selectedRequest.admin_notes}</p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  {selectedRequest.status === 'pending_review' && (
                    <>
                      <JButton
                        variant="success"
                        onClick={() => handleApprove(selectedRequest)}
                        className="flex-1 gap-2"
                      >
                        <Check className="h-4 w-4" />
                        Aprovar
                      </JButton>
                      <JButton
                        variant="danger"
                        onClick={() => handleReject(selectedRequest)}
                        className="flex-1 gap-2"
                      >
                        <X className="h-4 w-4" />
                        Rejeitar
                      </JButton>
                    </>
                  )}
                  <JButton
                    variant="secondary"
                    onClick={() => openEmailModal(selectedRequest)}
                    className="flex-1 gap-2"
                  >
                    <Send className="h-4 w-4" />
                    Enviar Email
                  </JButton>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Email Modal */}
      <Dialog open={showEmailModal} onOpenChange={setShowEmailModal}>
        <DialogContent className="bg-surface border-white/10 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white">Enviar Email</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="text-sm text-gray-400">
              Para: {selectedRequest?.requester_email}
            </div>

            <div className="space-y-2">
              <label className="text-sm text-gray-400">Assunto</label>
              <Input
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="bg-white/5 border-white/10"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-gray-400">Mensagem</label>
              <Textarea
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                className="bg-white/5 border-white/10"
                rows={6}
              />
            </div>

            <div className="flex gap-3">
              <JButton
                variant="secondary"
                onClick={() => setShowEmailModal(false)}
                className="flex-1"
              >
                Cancelar
              </JButton>
              <JButton
                onClick={() => sendEmailMutation.mutate({
                  to: selectedRequest?.requester_email,
                  subject: emailSubject,
                  body: emailBody,
                })}
                disabled={sendEmailMutation.isPending}
                className="flex-1 gap-2"
              >
                <Send className="h-4 w-4" />
                Enviar
              </JButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}