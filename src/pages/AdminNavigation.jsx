import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from "sonner";
import { 
  Navigation, GripVertical, Plus, Trash2, Save, 
  Home, Store, Users, Calendar, Gift, LayoutGrid, Radio, Send, 
  FileText, User, Settings, Award, Eye, EyeOff
} from "lucide-react";
import { AuditService } from "@/components/services/AuditService";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";

const iconOptions = { Home, Store, Users, Calendar, Gift, LayoutGrid, Radio, Send, FileText, User, Settings, Award };

const personas = [
  { key: 'fan', label: 'Fan', color: 'text-emerald-400', bg: 'bg-emerald-500/20' },
  { key: 'artist', label: 'Artist', color: 'text-purple-400', bg: 'bg-purple-500/20' },
  { key: 'staff', label: 'Staff', color: 'text-blue-400', bg: 'bg-blue-500/20' },
  { key: 'operator', label: 'Operator', color: 'text-amber-400', bg: 'bg-amber-500/20' },
  { key: 'sysadmin', label: 'SysAdmin', color: 'text-red-400', bg: 'bg-red-500/20' },
];

const defaultNavItems = {
  fan: [
    { label: "Home", icon: "Home", path: "FanDashboard", order: 0, enabled: true },
    { label: "Store", icon: "Store", path: "FanStore", order: 1, enabled: true },
    { label: "Airdrops", icon: "Gift", path: "FanAirdrop", order: 2, enabled: true },
    { label: "Community", icon: "Users", path: "FanCommunity", order: 3, enabled: true },
    { label: "Profile", icon: "User", path: "FanProfile", order: 4, enabled: true }
  ],
  artist: [
    { label: "Dashboard", icon: "Home", path: "ArtistDashboard", order: 0, enabled: true },
    { label: "Store", icon: "Store", path: "ArtistStore", order: 1, enabled: true },
    { label: "Planner", icon: "LayoutGrid", path: "ArtistPlanner", order: 2, enabled: true },
    { label: "NFT Lab", icon: "Award", path: "ArtistNftGenerator", order: 3, enabled: true },
  ]
};

const AdminNavigation = () => {
  const queryClient = useQueryClient();
  const [selectedPersona, setSelectedPersona] = useState("fan");
  const [navItems, setNavItems] = useState([]);
  const [hasChanges, setHasChanges] = useState(false);

  const { data: navConfigs } = useQuery({
    queryKey: ['navigationConfigs'],
    queryFn: () => base44.entities.NavigationConfig.list()
  });

  useEffect(() => {
    if (navConfigs) {
      const config = navConfigs.find(c => c.persona_type === selectedPersona);
      if (config?.items) {
        setNavItems([...config.items].sort((a, b) => a.order - b.order));
      } else {
        setNavItems(defaultNavItems[selectedPersona] || []);
      }
    } else {
      setNavItems(defaultNavItems[selectedPersona] || []);
    }
    setHasChanges(false);
  }, [navConfigs, selectedPersona]);

  const saveMutation = useMutation({
    mutationFn: async (items) => {
      const existingConfig = navConfigs?.find(c => c.persona_type === selectedPersona);
      let result;
      if (existingConfig) {
        result = await base44.entities.NavigationConfig.update(existingConfig.id, { items });
        await AuditService.logConfigChange(`NavigationConfig.${selectedPersona}`, existingConfig.items, items);
      } else {
        result = await base44.entities.NavigationConfig.create({ persona_type: selectedPersona, items });
        await AuditService.logEntityCreate('NavigationConfig', result.id, { persona_type: selectedPersona, items });
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['navigationConfigs'] });
      setHasChanges(false);
      toast.success("Navegação salva!");
    },
  });

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const items = Array.from(navItems);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    setNavItems(items.map((item, idx) => ({ ...item, order: idx })));
    setHasChanges(true);
  };

  const handleToggle = (index) => {
    const updated = [...navItems];
    updated[index].enabled = !updated[index].enabled;
    setNavItems(updated);
    setHasChanges(true);
  };

  const handleUpdate = (index, field, value) => {
    const updated = [...navItems];
    updated[index][field] = value;
    setNavItems(updated);
    setHasChanges(true);
  };

  const handleAdd = () => {
    setNavItems([...navItems, { label: "Novo Item", icon: "Home", path: "", order: navItems.length, enabled: true }]);
    setHasChanges(true);
  };

  const handleRemove = (index) => {
    setNavItems(navItems.filter((_, i) => i !== index).map((item, idx) => ({ ...item, order: idx })));
    setHasChanges(true);
  };

  const currentPersona = personas.find(p => p.key === selectedPersona);

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Navigation}
          title="Navegação"
          subtitle="Configure o menu lateral para cada persona"
          gradient="from-blue-500/20 via-purple-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
          action={
            hasChanges && (
              <JButton size="sm" onClick={() => saveMutation.mutate(navItems)} glow>
                <Save className="w-4 h-4 mr-1" />
                Salvar
              </JButton>
            )
          }
        />

        {/* Persona Selector */}
        <div className="flex gap-2 flex-wrap">
          {personas.map(p => (
            <button
              key={p.key}
              onClick={() => setSelectedPersona(p.key)}
              className={cn(
                "px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2",
                selectedPersona === p.key 
                  ? cn(p.bg, p.color, "border border-white/20")
                  : "bg-white/5 text-gray-400 hover:bg-white/10 border border-transparent"
              )}
            >
              {p.label}
              {selectedPersona === p.key && (
                <span className="w-2 h-2 rounded-full bg-current" />
              )}
            </button>
          ))}
        </div>

        {/* Nav Items */}
        <GlassCard padding="default">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <div className={cn("w-6 h-6 rounded-lg flex items-center justify-center", currentPersona?.bg)}>
                <User className={cn("w-3.5 h-3.5", currentPersona?.color)} />
              </div>
              Navegação {currentPersona?.label}
            </h3>
            <JButton variant="outline" size="sm" onClick={handleAdd}>
              <Plus className="w-4 h-4 mr-1" />
              Adicionar
            </JButton>
          </div>

          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="nav-items">
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                  {navItems.map((item, index) => {
                    const IconComponent = iconOptions[item.icon] || Home;
                    return (
                      <Draggable key={`${item.label}-${index}`} draggableId={`${item.label}-${index}`} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className={cn(
                              "p-3 rounded-xl bg-white/5 border border-white/10 transition-all",
                              snapshot.isDragging && "bg-white/10 shadow-lg",
                              !item.enabled && "opacity-50"
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <div {...provided.dragHandleProps} className="cursor-grab text-gray-500 hover:text-gray-300">
                                <GripVertical className="w-4 h-4" />
                              </div>
                              
                              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                                <IconComponent className="w-4 h-4 text-white" />
                              </div>
                              
                              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <Input
                                  value={item.label}
                                  onChange={(e) => handleUpdate(index, 'label', e.target.value)}
                                  placeholder="Label"
                                  className="bg-white/5 border-white/10 text-white h-8 text-sm"
                                />
                                <Input
                                  value={item.path}
                                  onChange={(e) => handleUpdate(index, 'path', e.target.value)}
                                  placeholder="Página"
                                  className="bg-white/5 border-white/10 text-white h-8 text-sm"
                                />
                                <Select value={item.icon} onValueChange={(v) => handleUpdate(index, 'icon', v)}>
                                  <SelectTrigger className="bg-white/5 border-white/10 text-white h-8 text-sm">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent className="bg-gray-900 border-gray-800">
                                    {Object.keys(iconOptions).map((icon) => (
                                      <SelectItem key={icon} value={icon}>{icon}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              
                              <div className="flex items-center gap-2">
                                <Switch checked={item.enabled} onCheckedChange={() => handleToggle(index)} />
                                <button onClick={() => handleRemove(index)} className="p-1 text-gray-500 hover:text-red-400 transition-colors">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    );
                  })}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>

          {navItems.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <Navigation className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>Nenhum item de navegação</p>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
};

export default AdminNavigation;