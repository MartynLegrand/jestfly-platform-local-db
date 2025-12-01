import React from 'react';
import { motion } from "framer-motion";
import { 
  Activity, CheckCircle2, AlertTriangle, XCircle, Settings,
  Zap, Server, Database, Shield, Layers, TrendingUp, RefreshCw
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAllModulesHealth } from "./useModuleStatus";
import GlassCard from "@/components/ui/GlassCard";
import JBadge from "@/components/ui/JBadge";

/**
 * HealthDashboard - Dashboard de saúde da plataforma
 * Mostra status em tempo real de todos os módulos
 */
export default function HealthDashboard({ compact = false }) {
  const { stats, nodes, overallHealth, isLoading } = useAllModulesHealth();

  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="h-24 bg-gray-800 rounded-xl" />
      </div>
    );
  }

  const healthConfig = {
    healthy: { 
      label: 'Sistema Operacional', 
      color: 'text-emerald-500', 
      bgColor: 'bg-emerald-500',
      icon: CheckCircle2 
    },
    warning: { 
      label: 'Degradação Parcial', 
      color: 'text-amber-500', 
      bgColor: 'bg-amber-500',
      icon: AlertTriangle 
    },
    degraded: { 
      label: 'Módulos Offline', 
      color: 'text-red-500', 
      bgColor: 'bg-red-500',
      icon: XCircle 
    },
    critical: { 
      label: 'Falha Crítica', 
      color: 'text-red-500', 
      bgColor: 'bg-red-500',
      icon: Zap 
    }
  };

  const config = healthConfig[overallHealth];
  const Icon = config.icon;

  if (compact) {
    return (
      <div className="flex items-center gap-3 bg-gray-900/50 rounded-lg p-3 border border-gray-800">
        <div className={cn("w-3 h-3 rounded-full", config.bgColor)} />
        <span className="text-sm text-white font-medium">{config.label}</span>
        <div className="flex items-center gap-1.5 ml-auto">
          <div className="flex items-center gap-1 text-xs">
            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
            <span className="text-gray-400">{stats.operational}</span>
          </div>
          {stats.degraded > 0 && (
            <div className="flex items-center gap-1 text-xs">
              <AlertTriangle className="w-3 h-3 text-amber-500" />
              <span className="text-gray-400">{stats.degraded}</span>
            </div>
          )}
          {stats.down > 0 && (
            <div className="flex items-center gap-1 text-xs">
              <XCircle className="w-3 h-3 text-red-500" />
              <span className="text-gray-400">{stats.down}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Agrupar nodes por tipo
  const nodesByType = nodes.reduce((acc, node) => {
    const type = node.type || 'other';
    if (!acc[type]) acc[type] = [];
    acc[type].push(node);
    return acc;
  }, {});

  const typeLabels = {
    product: 'Produtos',
    domain: 'Domínios',
    module: 'Módulos',
    service: 'Serviços',
    entity: 'Entidades',
    ui_screen: 'Telas',
    ui_component: 'Componentes'
  };

  return (
    <div className="space-y-6">
      {/* Overall Status */}
      <GlassCard padding="default">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={cn(
              "w-14 h-14 rounded-2xl flex items-center justify-center",
              `${config.bgColor}/20`
            )}>
              <Icon className={cn("w-7 h-7", config.color)} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{config.label}</h2>
              <p className="text-sm text-gray-400">
                {stats.operational} de {stats.total} módulos operacionais
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <StatItem 
              icon={CheckCircle2} 
              value={stats.operational} 
              label="Operacionais" 
              color="text-emerald-500" 
            />
            <StatItem 
              icon={AlertTriangle} 
              value={stats.degraded} 
              label="Degradados" 
              color="text-amber-500" 
            />
            <StatItem 
              icon={XCircle} 
              value={stats.down} 
              label="Offline" 
              color="text-red-500" 
            />
            <StatItem 
              icon={Settings} 
              value={stats.maintenance} 
              label="Manutenção" 
              color="text-gray-500" 
            />
          </div>
        </div>

        {/* Health Bar */}
        <div className="mt-4 h-2 bg-gray-800 rounded-full overflow-hidden flex">
          <div 
            className="bg-emerald-500 transition-all"
            style={{ width: `${(stats.operational / stats.total) * 100}%` }}
          />
          <div 
            className="bg-amber-500 transition-all"
            style={{ width: `${(stats.degraded / stats.total) * 100}%` }}
          />
          <div 
            className="bg-red-500 transition-all"
            style={{ width: `${(stats.down / stats.total) * 100}%` }}
          />
          <div 
            className="bg-gray-500 transition-all"
            style={{ width: `${(stats.maintenance / stats.total) * 100}%` }}
          />
        </div>
      </GlassCard>

      {/* Critical Modules */}
      {stats.critical > 0 && (
        <GlassCard padding="default">
          <h3 className="text-sm font-medium text-white mb-3 flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-500" />
            Módulos Críticos ({stats.critical})
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {nodes.filter(n => n.is_critical).map(node => (
              <motion.div
                key={node.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className={cn(
                  "p-3 rounded-lg border transition-all",
                  node.health_status === 'operational' 
                    ? "bg-emerald-500/10 border-emerald-500/20"
                    : node.health_status === 'degraded'
                    ? "bg-amber-500/10 border-amber-500/20"
                    : "bg-red-500/10 border-red-500/20 animate-pulse"
                )}
              >
                <div className="flex items-center gap-2">
                  <div className={cn(
                    "w-2 h-2 rounded-full",
                    node.health_status === 'operational' ? "bg-emerald-500" :
                    node.health_status === 'degraded' ? "bg-amber-500" : "bg-red-500"
                  )} />
                  <span className="text-sm text-white font-medium truncate">
                    {node.short_label || node.name}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Modules by Type */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(nodesByType).map(([type, typeNodes]) => (
          <GlassCard key={type} padding="default" hover>
            <h4 className="text-sm font-medium text-gray-400 mb-3">
              {typeLabels[type] || type}
            </h4>
            <div className="space-y-2">
              {typeNodes.slice(0, 5).map(node => (
                <div key={node.id} className="flex items-center justify-between">
                  <span className="text-sm text-white truncate">{node.short_label || node.name}</span>
                  <JBadge 
                    variant={
                      node.health_status === 'operational' ? 'success' :
                      node.health_status === 'degraded' ? 'warning' : 'danger'
                    }
                    size="sm"
                  >
                    {node.health_status}
                  </JBadge>
                </div>
              ))}
              {typeNodes.length > 5 && (
                <p className="text-xs text-gray-500 pt-1">
                  +{typeNodes.length - 5} mais
                </p>
              )}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

function StatItem({ icon: Icon, value, label, color }) {
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-1 mb-1">
        <Icon className={cn("w-4 h-4", color)} />
        <span className="text-lg font-bold text-white">{value}</span>
      </div>
      <p className="text-xs text-gray-500">{label}</p>
    </div>
  );
}