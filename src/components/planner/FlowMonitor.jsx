import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Activity, AlertTriangle, CheckCircle, XCircle, Clock, 
  Bell, BellOff, Settings, Loader2, Play, Pause, RefreshCw,
  Mail, Smartphone, Zap, TrendingUp, Filter
} from "lucide-react";
import JCard, { JCardHeader, JCardTitle, JCardContent } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SlideUp } from "@/components/ui/FadeIn";
import { toast } from "sonner";
import moment from 'moment';

const statusConfig = {
  running: { icon: Loader2, color: 'text-blue-400', bg: 'bg-blue-500/10', label: 'Executando' },
  completed: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', label: 'Concluído' },
  failed: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', label: 'Falhou' },
  cancelled: { icon: Pause, color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Cancelado' },
};

export default function FlowMonitor({ flows = [] }) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAlertDialog, setShowAlertDialog] = useState(false);
  const [selectedFlow, setSelectedFlow] = useState(null);
  const queryClient = useQueryClient();

  // Fetch executions
  const { data: executions = [], isLoading } = useQuery({
    queryKey: ['flow-executions'],
    queryFn: () => base44.entities.FlowExecution.list('-created_date', 50),
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  // Fetch alerts
  const { data: alerts = [] } = useQuery({
    queryKey: ['flow-alerts'],
    queryFn: () => base44.entities.FlowAlert.list('-created_date', 100),
  });

  // Create alert mutation
  const createAlertMutation = useMutation({
    mutationFn: (alertData) => base44.entities.FlowAlert.create(alertData),
    onSuccess: () => {
      queryClient.invalidateQueries(['flow-alerts']);
      toast.success('Alerta criado!');
      setShowAlertDialog(false);
    }
  });

  // Toggle alert mutation
  const toggleAlertMutation = useMutation({
    mutationFn: ({ id, is_active }) => base44.entities.FlowAlert.update(id, { is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries(['flow-alerts']);
    }
  });

  const filteredExecutions = executions.filter(e => 
    statusFilter === 'all' || e.status === statusFilter
  );

  const stats = {
    total: executions.length,
    running: executions.filter(e => e.status === 'running').length,
    completed: executions.filter(e => e.status === 'completed').length,
    failed: executions.filter(e => e.status === 'failed').length,
  };

  const successRate = stats.total > 0 
    ? ((stats.completed / (stats.completed + stats.failed)) * 100).toFixed(1)
    : 0;

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <JCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/20">
              <Activity className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-textPrimary">{stats.total}</p>
              <p className="text-xs text-textSecondary">Total</p>
            </div>
          </div>
        </JCard>
        <JCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <Loader2 className="h-5 w-5 text-blue-400 animate-spin" />
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-400">{stats.running}</p>
              <p className="text-xs text-textSecondary">Executando</p>
            </div>
          </div>
        </JCard>
        <JCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/20">
              <CheckCircle className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-400">{stats.completed}</p>
              <p className="text-xs text-textSecondary">Concluídos</p>
            </div>
          </div>
        </JCard>
        <JCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/20">
              <XCircle className="h-5 w-5 text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-red-400">{stats.failed}</p>
              <p className="text-xs text-textSecondary">Falhas</p>
            </div>
          </div>
        </JCard>
        <JCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20">
              <TrendingUp className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-400">{successRate}%</p>
              <p className="text-xs text-textSecondary">Taxa de Sucesso</p>
            </div>
          </div>
        </JCard>
      </div>

      {/* Alerts Section */}
      <JCard>
        <JCardHeader className="flex flex-row items-center justify-between">
          <JCardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            Alertas Configurados
          </JCardTitle>
          <Dialog open={showAlertDialog} onOpenChange={setShowAlertDialog}>
            <DialogTrigger asChild>
              <JButton size="sm">
                <Bell className="h-4 w-4 mr-2" />
                Novo Alerta
              </JButton>
            </DialogTrigger>
            <DialogContent className="bg-background border-borderSubtle">
              <DialogHeader>
                <DialogTitle className="text-textPrimary">Criar Alerta de Fluxo</DialogTitle>
              </DialogHeader>
              <AlertForm 
                flows={flows}
                onSubmit={(data) => createAlertMutation.mutate(data)}
                isLoading={createAlertMutation.isPending}
              />
            </DialogContent>
          </Dialog>
        </JCardHeader>
        <JCardContent>
          {alerts.length === 0 ? (
            <div className="text-center py-8 text-textSecondary">
              <BellOff className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>Nenhum alerta configurado</p>
              <p className="text-xs mt-1">Crie alertas para ser notificado sobre falhas ou timeouts</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map(alert => (
                <div 
                  key={alert.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-surface border border-borderSubtle"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${alert.alert_type === 'failure' ? 'bg-red-500/20' : 'bg-amber-500/20'}`}>
                      {alert.alert_type === 'failure' ? (
                        <XCircle className="h-4 w-4 text-red-400" />
                      ) : (
                        <Clock className="h-4 w-4 text-amber-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-textPrimary text-sm">{alert.flow_title || 'Todos os Fluxos'}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <JBadge size="sm" variant={alert.alert_type === 'failure' ? 'danger' : 'warning'}>
                          {alert.alert_type === 'failure' ? 'Falha' : `Timeout ${alert.timeout_minutes}min`}
                        </JBadge>
                        {alert.notify_via?.map(n => (
                          <span key={n} className="text-[10px] text-textSecondary">
                            {n === 'email' ? '📧' : n === 'in_app' ? '🔔' : '📱'}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <Switch
                    checked={alert.is_active}
                    onCheckedChange={(checked) => toggleAlertMutation.mutate({ id: alert.id, is_active: checked })}
                  />
                </div>
              ))}
            </div>
          )}
        </JCardContent>
      </JCard>

      {/* Executions List */}
      <JCard>
        <JCardHeader className="flex flex-row items-center justify-between">
          <JCardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            Execuções Recentes
          </JCardTitle>
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32 bg-surface border-borderSubtle h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="running">Executando</SelectItem>
                <SelectItem value="completed">Concluídos</SelectItem>
                <SelectItem value="failed">Falhas</SelectItem>
              </SelectContent>
            </Select>
            <JButton 
              variant="ghost" 
              size="sm"
              onClick={() => queryClient.invalidateQueries(['flow-executions'])}
            >
              <RefreshCw className="h-4 w-4" />
            </JButton>
          </div>
        </JCardHeader>
        <JCardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : filteredExecutions.length === 0 ? (
            <div className="text-center py-8 text-textSecondary">
              <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>Nenhuma execução encontrada</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredExecutions.map((exec, idx) => {
                const config = statusConfig[exec.status] || statusConfig.running;
                const Icon = config.icon;
                const duration = exec.completed_at && exec.started_at
                  ? moment(exec.completed_at).diff(moment(exec.started_at), 'seconds')
                  : null;

                return (
                  <SlideUp key={exec.id} delay={idx * 0.02}>
                    <div className={`flex items-center justify-between p-3 rounded-lg ${config.bg} border border-borderSubtle`}>
                      <div className="flex items-center gap-3">
                        <Icon className={`h-5 w-5 ${config.color} ${exec.status === 'running' ? 'animate-spin' : ''}`} />
                        <div>
                          <p className="font-medium text-textPrimary text-sm">{exec.flow_title || 'Fluxo sem nome'}</p>
                          <p className="text-xs text-textSecondary">
                            {moment(exec.created_date).fromNow()}
                            {duration !== null && ` • ${duration}s`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {exec.executed_nodes !== undefined && (
                          <span className="text-xs text-textSecondary">
                            {exec.executed_nodes}/{exec.total_nodes} nós
                          </span>
                        )}
                        <JBadge 
                          size="sm" 
                          variant={exec.status === 'completed' ? 'success' : exec.status === 'failed' ? 'danger' : 'info'}
                        >
                          {config.label}
                        </JBadge>
                      </div>
                    </div>
                  </SlideUp>
                );
              })}
            </div>
          )}
        </JCardContent>
      </JCard>
    </div>
  );
}

// Alert Form Component
function AlertForm({ flows, onSubmit, isLoading }) {
  const [formData, setFormData] = useState({
    flow_id: 'all',
    flow_title: 'Todos os Fluxos',
    alert_type: 'failure',
    timeout_minutes: 5,
    notify_via: ['in_app'],
    is_active: true
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      flow_id: formData.flow_id === 'all' ? null : formData.flow_id,
      flow_title: formData.flow_id === 'all' ? 'Todos os Fluxos' : flows.find(f => f.id === formData.flow_id)?.title
    };
    onSubmit(data);
  };

  const toggleNotify = (channel) => {
    const current = formData.notify_via || [];
    if (current.includes(channel)) {
      setFormData({ ...formData, notify_via: current.filter(c => c !== channel) });
    } else {
      setFormData({ ...formData, notify_via: [...current, channel] });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-sm text-textSecondary mb-2 block">Fluxo</label>
        <Select 
          value={formData.flow_id} 
          onValueChange={(v) => setFormData({ ...formData, flow_id: v })}
        >
          <SelectTrigger className="bg-surface border-borderSubtle">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os Fluxos</SelectItem>
            {flows.map(f => (
              <SelectItem key={f.id} value={f.id}>{f.title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <label className="text-sm text-textSecondary mb-2 block">Tipo de Alerta</label>
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: 'failure', label: 'Falha', icon: XCircle, color: 'text-red-400' },
            { value: 'timeout', label: 'Timeout', icon: Clock, color: 'text-amber-400' },
          ].map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFormData({ ...formData, alert_type: opt.value })}
              className={`p-3 rounded-lg border transition-colors flex items-center gap-2 ${
                formData.alert_type === opt.value
                  ? 'bg-primary/20 border-primary text-primary'
                  : 'bg-surface border-borderSubtle text-textSecondary hover:text-textPrimary'
              }`}
            >
              <opt.icon className={`h-4 w-4 ${formData.alert_type === opt.value ? 'text-primary' : opt.color}`} />
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {formData.alert_type === 'timeout' && (
        <div>
          <label className="text-sm text-textSecondary mb-2 block">Tempo limite (minutos)</label>
          <Input
            type="number"
            value={formData.timeout_minutes}
            onChange={(e) => setFormData({ ...formData, timeout_minutes: Number(e.target.value) })}
            className="bg-surface border-borderSubtle"
            min={1}
          />
        </div>
      )}

      <div>
        <label className="text-sm text-textSecondary mb-2 block">Notificar via</label>
        <div className="flex gap-2">
          {[
            { value: 'email', label: 'Email', icon: Mail },
            { value: 'in_app', label: 'In-App', icon: Bell },
            { value: 'push', label: 'Push', icon: Smartphone },
          ].map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggleNotify(opt.value)}
              className={`flex-1 p-2 rounded-lg border transition-colors flex flex-col items-center gap-1 ${
                formData.notify_via?.includes(opt.value)
                  ? 'bg-primary/20 border-primary text-primary'
                  : 'bg-surface border-borderSubtle text-textSecondary hover:text-textPrimary'
              }`}
            >
              <opt.icon className="h-4 w-4" />
              <span className="text-xs">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      <JButton type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Bell className="h-4 w-4 mr-2" />}
        Criar Alerta
      </JButton>
    </form>
  );
}