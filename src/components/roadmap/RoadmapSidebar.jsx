import React from 'react';
import { motion } from "framer-motion";
import { 
  Map, Plus, ChevronRight, ChevronDown, Folder, FolderOpen,
  CheckCircle2, Clock, AlertTriangle, Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";

const statusIcons = {
  draft: Clock,
  active: Sparkles,
  completed: CheckCircle2,
  archived: Folder
};

const statusColors = {
  draft: 'text-gray-400',
  active: 'text-blue-400',
  completed: 'text-emerald-400',
  archived: 'text-gray-600'
};

export default function RoadmapSidebar({ 
  roadmaps = [], 
  selectedRoadmapId, 
  onSelectRoadmap, 
  onCreateRoadmap,
  collapsed = false 
}) {
  const [expandedGroups, setExpandedGroups] = React.useState(['active']);

  const toggleGroup = (group) => {
    setExpandedGroups(prev => 
      prev.includes(group) ? prev.filter(g => g !== group) : [...prev, group]
    );
  };

  const groupedRoadmaps = {
    active: roadmaps.filter(r => r.status === 'active'),
    draft: roadmaps.filter(r => r.status === 'draft'),
    completed: roadmaps.filter(r => r.status === 'completed'),
    archived: roadmaps.filter(r => r.status === 'archived')
  };

  const groupLabels = {
    active: 'Em Progresso',
    draft: 'Rascunhos',
    completed: 'Concluídos',
    archived: 'Arquivados'
  };

  if (collapsed) {
    return (
      <div className="w-16 bg-gray-900/50 border-r border-gray-800 flex flex-col items-center py-4 gap-2">
        <div className="p-2 rounded-lg bg-primary/20">
          <Map className="w-5 h-5 text-primary" />
        </div>
        {roadmaps.slice(0, 5).map(r => (
          <button
            key={r.id}
            onClick={() => onSelectRoadmap(r.id)}
            className={cn(
              "w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold transition-all",
              selectedRoadmapId === r.id 
                ? "bg-primary text-white" 
                : "bg-gray-800 text-gray-400 hover:bg-gray-700"
            )}
            title={r.name}
          >
            {r.name?.charAt(0).toUpperCase()}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="w-64 bg-gray-900/50 border-r border-gray-800 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Map className="w-5 h-5 text-primary" />
            <span className="font-semibold text-white">Roadmaps</span>
          </div>
          <JButton variant="ghost" size="sm" onClick={onCreateRoadmap}>
            <Plus className="w-4 h-4" />
          </JButton>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {Object.entries(groupedRoadmaps).map(([status, items]) => {
          if (items.length === 0) return null;
          const isExpanded = expandedGroups.includes(status);
          const Icon = statusIcons[status];

          return (
            <div key={status}>
              <button
                onClick={() => toggleGroup(status)}
                className="w-full flex items-center gap-2 px-2 py-1.5 text-xs font-medium text-gray-500 hover:text-gray-300 transition-colors"
              >
                {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                <Icon className={cn("w-3 h-3", statusColors[status])} />
                <span>{groupLabels[status]}</span>
                <span className="ml-auto text-gray-600">{items.length}</span>
              </button>

              {isExpanded && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  className="space-y-1 mt-1"
                >
                  {items.map(roadmap => (
                    <button
                      key={roadmap.id}
                      onClick={() => onSelectRoadmap(roadmap.id)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-all",
                        selectedRoadmapId === roadmap.id
                          ? "bg-primary/20 text-white border border-primary/30"
                          : "text-gray-400 hover:bg-gray-800 hover:text-white"
                      )}
                    >
                      <div 
                        className="w-2 h-2 rounded-full shrink-0" 
                        style={{ backgroundColor: roadmap.color_hex || '#8B5CF6' }} 
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{roadmap.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <div className="flex-1 h-1 bg-gray-800 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-primary rounded-full transition-all"
                              style={{ width: `${roadmap.progress_percent || 0}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-gray-600">{roadmap.progress_percent || 0}%</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </motion.div>
              )}
            </div>
          );
        })}

        {roadmaps.length === 0 && (
          <div className="text-center py-8">
            <Map className="w-10 h-10 text-gray-700 mx-auto mb-2" />
            <p className="text-sm text-gray-600">Nenhum roadmap ainda</p>
            <JButton 
              variant="outline" 
              size="sm" 
              onClick={onCreateRoadmap}
              className="mt-3"
            >
              <Plus className="w-4 h-4 mr-1" />
              Criar Primeiro
            </JButton>
          </div>
        )}
      </div>
    </div>
  );
}