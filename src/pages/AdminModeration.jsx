import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Shield, Flag, Ban, CheckCircle, XCircle, Eye, 
  AlertTriangle, User, MessageCircle, Image as ImageIcon
} from "lucide-react";
import { cn } from "@/lib/utils";
import moment from 'moment';
import { toast } from "sonner";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { contentModerationService } from "@/components/services/ContentModerationService";

const PRIORITY_COLORS = {
  high: 'danger',
  medium: 'warning',
  low: 'info',
};

const CONTENT_TYPE_ICONS = {
  post: MessageCircle,
  comment: MessageCircle,
  user: User,
  nft: ImageIcon,
  message: MessageCircle,
};

export default function AdminModeration() {
  const [selectedReport, setSelectedReport] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [actionNotes, setActionNotes] = useState('');
  const queryClient = useQueryClient();

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ['moderation-reports'],
    queryFn: () => contentModerationService.getReports({ limit: 200 }),
  });

  const { data: stats } = useQuery({
    queryKey: ['moderation-stats'],
    queryFn: () => contentModerationService.getModerationStats(),
  });

  const resolveMutation = useMutation({
    mutationFn: async ({ reportId, action, notes }) => {
      const user = await base44.auth.me();
      return contentModerationService.resolveReport(reportId, user.email, action, notes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['moderation-reports']);
      queryClient.invalidateQueries(['moderation-stats']);
      setSelectedReport(null);
      setActionType(null);
      setActionNotes('');
      toast.success('Report resolvido');
    },
    onError: (err) => toast.error(err.message),
  });

  const dismissMutation = useMutation({
    mutationFn: async ({ reportId, reason }) => {
      const user = await base44.auth.me();
      return contentModerationService.dismissReport(reportId, user.email, reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['moderation-reports']);
      queryClient.invalidateQueries(['moderation-stats']);
      setSelectedReport(null);
      toast.success('Report dispensado');
    },
    onError: (err) => toast.error(err.message),
  });

  const pendingReports = reports.filter(r => r.status === 'pending');
  const resolvedReports = reports.filter(r => r.status === 'resolved');
  const dismissedReports = reports.filter(r => r.status === 'dismissed');

  const handleAction = (action) => {
    setActionType(action);
  };

  const handleConfirmAction = () => {
    if (!selectedReport || !actionType) return;

    resolveMutation.mutate({
      reportId: selectedReport.id,
      action: actionType,
      notes: actionNotes,
    });
  };

  return (
    <PageShell
      title="Moderação"
      subtitle="Gerencie denúncias e mantenha a comunidade segura"
    >
      <div className="space-y-6">
        <GlassBanner
          icon={Shield}
          title="Central de Moderação"
          subtitle={`${pendingReports.length} denúncias pendentes`}
          gradient="from-red-500/20 via-orange-500/10 to-transparent"
          iconColor="text-red-400"
          iconBg="bg-red-500/20"
        />

        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <GlassCard className="text-center">
              <p className="text-2xl font-bold text-textPrimary">{stats.totalReports}</p>
              <p className="text-xs text-textSecondary">Total</p>
            </GlassCard>
            <GlassCard className="text-center border-amber-500/20">
              <p className="text-2xl font-bold text-amber-400">{stats.pendingReports}</p>
              <p className="text-xs text-textSecondary">Pendentes</p>
            </GlassCard>
            <GlassCard className="text-center">
              <p className="text-2xl font-bold text-emerald-400">{stats.resolvedReports}</p>
              <p className="text-xs text-textSecondary">Resolvidos</p>
            </GlassCard>
            <GlassCard className="text-center">
              <p className="text-2xl font-bold text-blue-400">{stats.dismissedReports}</p>
              <p className="text-xs text-textSecondary">Dispensados</p>
            </GlassCard>
            <GlassCard className="text-center">
              <p className="text-2xl font-bold text-textPrimary">{stats.reportsThisWeek}</p>
              <p className="text-xs text-textSecondary">Esta Semana</p>
            </GlassCard>
          </div>
        )}

        <Tabs defaultValue="pending">
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="pending">
              <Flag className="w-4 h-4 mr-2" />
              Pendentes ({pendingReports.length})
            </TabsTrigger>
            <TabsTrigger value="resolved">
              <CheckCircle className="w-4 h-4 mr-2" />
              Resolvidos ({resolvedReports.length})
            </TabsTrigger>
            <TabsTrigger value="dismissed">
              <XCircle className="w-4 h-4 mr-2" />
              Dispensados ({dismissedReports.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-4 space-y-3">
            {pendingReports.length === 0 ? (
              <GlassCard className="text-center py-12">
                <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
                <p className="text-textPrimary font-medium mb-1">Tudo limpo!</p>
                <p className="text-textSecondary text-sm">Nenhuma denúncia pendente</p>
              </GlassCard>
            ) : (
              pendingReports.map(report => (
                <ReportCard
                  key={report.id}
                  report={report}
                  onClick={() => setSelectedReport(report)}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="resolved" className="mt-4 space-y-3">
            {resolvedReports.map(report => (
              <ReportCard key={report.id} report={report} onClick={() => setSelectedReport(report)} />
            ))}
          </TabsContent>

          <TabsContent value="dismissed" className="mt-4 space-y-3">
            {dismissedReports.map(report => (
              <ReportCard key={report.id} report={report} onClick={() => setSelectedReport(report)} />
            ))}
          </TabsContent>
        </Tabs>

        {selectedReport && (
          <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
            <DialogContent className="bg-surface border-borderSubtle max-w-2xl">
              <DialogHeader>
                <DialogTitle className="text-textPrimary">Denúncia #{selectedReport.id.slice(-6)}</DialogTitle>
                <DialogDescription className="text-textSecondary">
                  {moment(selectedReport.created_date).format('DD/MM/YYYY HH:mm')}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-textSecondary mb-1">Denunciante</p>
                    <p className="text-textPrimary font-medium">{selectedReport.reporter_name}</p>
                  </div>
                  <div>
                    <p className="text-textSecondary mb-1">Tipo de Conteúdo</p>
                    <JBadge variant="secondary">{selectedReport.content_type}</JBadge>
                  </div>
                  <div>
                    <p className="text-textSecondary mb-1">Motivo</p>
                    <JBadge variant={PRIORITY_COLORS[selectedReport.priority] || 'secondary'}>
                      {selectedReport.reason}
                    </JBadge>
                  </div>
                  <div>
                    <p className="text-textSecondary mb-1">Prioridade</p>
                    <JBadge variant={PRIORITY_COLORS[selectedReport.priority] || 'secondary'}>
                      {selectedReport.priority}
                    </JBadge>
                  </div>
                </div>

                {selectedReport.details && (
                  <div>
                    <p className="text-textSecondary text-sm mb-1">Detalhes</p>
                    <p className="text-textPrimary text-sm p-3 bg-backgroundAlt rounded-lg">
                      {selectedReport.details}
                    </p>
                  </div>
                )}

                {selectedReport.content_info && (
                  <div>
                    <p className="text-textSecondary text-sm mb-1">Conteúdo Reportado</p>
                    <div className="p-3 bg-backgroundAlt rounded-lg text-sm">
                      <p className="text-textPrimary">{selectedReport.content_info.title}</p>
                      {selectedReport.content_info.author && (
                        <p className="text-textSecondary mt-1">por {selectedReport.content_info.author}</p>
                      )}
                    </div>
                  </div>
                )}

                {selectedReport.status === 'pending' && !actionType && (
                  <div className="flex gap-2 pt-4">
                    <JButton
                      variant="danger"
                      className="flex-1"
                      onClick={() => handleAction('remove')}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Remover Conteúdo
                    </JButton>
                    <JButton
                      variant="warning"
                      className="flex-1"
                      onClick={() => handleAction('warn')}
                    >
                      <AlertTriangle className="w-4 h-4 mr-2" />
                      Avisar Usuário
                    </JButton>
                    <JButton
                      variant="secondary"
                      className="flex-1"
                      onClick={() => dismissMutation.mutate({ reportId: selectedReport.id, reason: 'Sem violação' })}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Dispensar
                    </JButton>
                  </div>
                )}

                {actionType && (
                  <div className="space-y-4 pt-4 border-t border-borderSubtle">
                    <div>
                      <Label>Notas da Ação (opcional)</Label>
                      <Textarea
                        value={actionNotes}
                        onChange={(e) => setActionNotes(e.target.value)}
                        placeholder="Adicione detalhes sobre a decisão..."
                        rows={3}
                        className="mt-1"
                      />
                    </div>
                    <div className="flex gap-2">
                      <JButton
                        variant="secondary"
                        className="flex-1"
                        onClick={() => {
                          setActionType(null);
                          setActionNotes('');
                        }}
                      >
                        Cancelar
                      </JButton>
                      <JButton
                        variant="danger"
                        className="flex-1"
                        onClick={handleConfirmAction}
                        disabled={resolveMutation.isPending}
                      >
                        {resolveMutation.isPending ? 'Processando...' : 'Confirmar Ação'}
                      </JButton>
                    </div>
                  </div>
                )}

                {selectedReport.status !== 'pending' && (
                  <div className="pt-4 border-t border-borderSubtle">
                    <p className="text-textSecondary text-sm mb-2">Resolução</p>
                    <div className="p-3 bg-backgroundAlt rounded-lg text-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <JBadge variant={selectedReport.status === 'resolved' ? 'success' : 'info'}>
                          {selectedReport.resolution_action}
                        </JBadge>
                        <span className="text-textSecondary">
                          por {selectedReport.resolved_by} em {moment(selectedReport.resolved_at).format('DD/MM/YYYY HH:mm')}
                        </span>
                      </div>
                      {selectedReport.resolution_notes && (
                        <p className="text-textPrimary mt-2">{selectedReport.resolution_notes}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </PageShell>
  );
}

function ReportCard({ report, onClick }) {
  const Icon = CONTENT_TYPE_ICONS[report.content_type] || Flag;

  return (
    <GlassCard hover onClick={onClick} className="cursor-pointer">
      <div className="flex items-start gap-4">
        <div className={cn(
          "p-3 rounded-lg shrink-0",
          report.priority === 'high' && "bg-red-500/10",
          report.priority === 'medium' && "bg-amber-500/10",
          report.priority === 'low' && "bg-blue-500/10"
        )}>
          <Icon className={cn(
            "w-5 h-5",
            report.priority === 'high' && "text-red-400",
            report.priority === 'medium' && "text-amber-400",
            report.priority === 'low' && "text-blue-400"
          )} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div>
              <p className="font-medium text-textPrimary">
                {report.content_type.toUpperCase()} - {report.reason}
              </p>
              <p className="text-sm text-textSecondary">
                por {report.reporter_name} • {moment(report.created_date).fromNow()}
              </p>
            </div>
            <JBadge variant={PRIORITY_COLORS[report.priority]}>
              {report.priority}
            </JBadge>
          </div>

          {report.content_info?.title && (
            <p className="text-sm text-textSecondary truncate mb-2">
              "{report.content_info.title}"
            </p>
          )}

          {report.details && (
            <p className="text-sm text-textSecondary line-clamp-2">
              {report.details}
            </p>
          )}
        </div>

        {report.status !== 'pending' && (
          <JBadge variant={report.status === 'resolved' ? 'success' : 'info'} size="sm">
            {report.status}
          </JBadge>
        )}
      </div>
    </GlassCard>
  );
}