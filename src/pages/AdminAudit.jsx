import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  Shield, Filter, Search, Clock, User, Activity,
  ChevronDown, RefreshCw
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";
import { PageLoading } from "@/components/ui/LoadingState";
import { PageError } from "@/components/ui/ErrorState";
import EmptyState from "@/components/ui/EmptyState";
import moment from 'moment';

const ACTION_COLORS = {
  claim_airdrop: 'success',
  create_nft: 'info',
  purchase_item: 'warning',
  create_booking: 'default',
  execute_flow: 'info',
  login: 'secondary',
  logout: 'secondary',
};

const AdminAudit = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [personaFilter, setPersonaFilter] = useState('all');

  const { data: logs = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => base44.entities.AuditLog.list('-created_date', 200),
  });

  const filteredLogs = logs
    .filter(log => actionFilter === 'all' || log.action === actionFilter)
    .filter(log => personaFilter === 'all' || log.persona === personaFilter)
    .filter(log => 
      searchQuery === '' ||
      log.user_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action?.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const uniqueActions = [...new Set(logs.map(l => l.action).filter(Boolean))];
  const uniquePersonas = [...new Set(logs.map(l => l.persona).filter(Boolean))];

  // Stats
  const todayLogs = logs.filter(l => moment(l.created_date).isSame(moment(), 'day'));
  const uniqueUsers = new Set(logs.map(l => l.user_email)).size;

  if (isLoading) {
    return (
      <PageShell title="Audit Log" subtitle="Track critical platform actions">
        <PageLoading message="Loading audit logs..." />
      </PageShell>
    );
  }

  if (isError) {
    return (
      <PageShell title="Audit Log" subtitle="Track critical platform actions">
        <PageError title="Failed to load audit logs" onRetry={refetch} />
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Audit Log"
      subtitle="Track critical platform actions for compliance"
      actions={
        <JButton variant="outline" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </JButton>
      }
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-textPrimary">{logs.length}</p>
            <p className="text-sm text-textSecondary">Total Events</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{todayLogs.length}</p>
            <p className="text-sm text-textSecondary">Today</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{uniqueUsers}</p>
            <p className="text-sm text-textSecondary">Unique Users</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-amber-400">{uniqueActions.length}</p>
            <p className="text-sm text-textSecondary">Action Types</p>
          </JCard>
        </div>
      </SectionBlock>

      {/* Filters */}
      <SectionBlock>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <JInput
              placeholder="Search by user or action..."
              icon={Search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="px-3 py-2 bg-surface border border-borderSubtle rounded-lg text-sm text-textPrimary"
            >
              <option value="all">All Actions</option>
              {uniqueActions.map(action => (
                <option key={action} value={action}>{action.replace(/_/g, ' ')}</option>
              ))}
            </select>
            <select
              value={personaFilter}
              onChange={(e) => setPersonaFilter(e.target.value)}
              className="px-3 py-2 bg-surface border border-borderSubtle rounded-lg text-sm text-textPrimary"
            >
              <option value="all">All Personas</option>
              {uniquePersonas.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>
      </SectionBlock>

      {/* Logs Table */}
      <JCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-borderSubtle bg-surfaceAlt">
                <th className="text-left p-4 text-xs font-medium text-textSecondary uppercase">Time</th>
                <th className="text-left p-4 text-xs font-medium text-textSecondary uppercase">User</th>
                <th className="text-left p-4 text-xs font-medium text-textSecondary uppercase">Action</th>
                <th className="text-left p-4 text-xs font-medium text-textSecondary uppercase">Entity</th>
                <th className="text-left p-4 text-xs font-medium text-textSecondary uppercase">Persona</th>
                <th className="text-left p-4 text-xs font-medium text-textSecondary uppercase">Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8">
                    <EmptyState
                      icon="default"
                      title="No audit logs"
                      message="No events match your filters."
                      compact
                    />
                  </td>
                </tr>
              ) : filteredLogs.map((log, idx) => (
                <tr key={log.id} className="border-b border-borderSubtle hover:bg-surface/50">
                  <td className="p-4">
                    <div className="text-sm text-textPrimary">{moment(log.created_date).format('MMM D, HH:mm')}</div>
                    <div className="text-xs text-textSecondary">{moment(log.created_date).fromNow()}</div>
                  </td>
                  <td className="p-4">
                    <div className="text-sm text-textPrimary">{log.user_email || 'anonymous'}</div>
                  </td>
                  <td className="p-4">
                    <JBadge variant={ACTION_COLORS[log.action] || 'secondary'} size="sm">
                      {log.action?.replace(/_/g, ' ')}
                    </JBadge>
                  </td>
                  <td className="p-4">
                    <span className="text-sm text-textSecondary">
                      {log.entity_type || '-'}
                      {log.entity_id && <span className="text-xs text-textSecondary/60 ml-1">#{log.entity_id.slice(0, 8)}</span>}
                    </span>
                  </td>
                  <td className="p-4">
                    <JBadge variant="outline" size="sm" className="capitalize">
                      {log.persona || 'unknown'}
                    </JBadge>
                  </td>
                  <td className="p-4">
                    {log.details && (
                      <button 
                        className="text-xs text-primary hover:underline"
                        onClick={() => alert(JSON.stringify(log.details, null, 2))}
                      >
                        View Details
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </JCard>
    </PageShell>
  );
};

export default AdminAudit;