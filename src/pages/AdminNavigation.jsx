import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from "sonner";
import { 
  Navigation, GripVertical, Plus, Trash2, Save, Eye, EyeOff,
  Home, Store, Users, Calendar, Gift, LayoutGrid, Radio, Send, 
  FileText, User, Settings, Award
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";

const iconOptions = {
  Home, Store, Users, Calendar, Gift, LayoutGrid, Radio, Send, 
  FileText, User, Settings, Award
};

const personaLabels = {
  fan: "Fan (JestFlyer)",
  artist: "Artist (JestCreator)",
  staff: "Staff",
  operator: "Operator",
  sysadmin: "System Admin"
};

const defaultNavItems = {
  fan: [
    { label: "Home", icon: "Home", path: "FanDashboard", order: 0, enabled: true, requires_official: false },
    { label: "Store", icon: "Store", path: "FanStore", order: 1, enabled: true, requires_official: false },
    { label: "Airdrops", icon: "Gift", path: "FanAirdrop", order: 2, enabled: true, requires_official: false },
    { label: "Community", icon: "Users", path: "FanCommunity", order: 3, enabled: true, requires_official: false },
    { label: "Profile", icon: "User", path: "FanProfile", order: 4, enabled: true, requires_official: false }
  ],
  artist: [
    { label: "Dashboard", icon: "Home", path: "ArtistDashboard", order: 0, enabled: true, requires_official: true },
    { label: "Store", icon: "Store", path: "ArtistStore", order: 1, enabled: true, requires_official: true },
    { label: "Planner", icon: "LayoutGrid", path: "ArtistPlanner", order: 2, enabled: true, requires_official: true },
    { label: "NFT Lab", icon: "Award", path: "ArtistNftGenerator", order: 3, enabled: true, requires_official: true },
    { label: "Fanbase", icon: "Users", path: "ArtistFanbase", order: 4, enabled: true, requires_official: true },
    { label: "Bookings", icon: "Calendar", path: "ArtistBookings", order: 5, enabled: true, requires_official: true },
    { label: "Settings", icon: "Settings", path: "ArtistSettings", order: 6, enabled: true, requires_official: true }
  ]
};

const AdminNavigation = () => {
  const queryClient = useQueryClient();
  const [selectedPersona, setSelectedPersona] = useState("fan");
  const [navItems, setNavItems] = useState([]);
  const [hasChanges, setHasChanges] = useState(false);

  const { data: navConfigs, isLoading } = useQuery({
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
      if (existingConfig) {
        return base44.entities.NavigationConfig.update(existingConfig.id, { items });
      } else {
        return base44.entities.NavigationConfig.create({ 
          persona_type: selectedPersona,
          items 
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['navigationConfigs'] });
      setHasChanges(false);
      toast.success("Navigation saved successfully");
    },
    onError: () => {
      toast.error("Failed to save navigation");
    }
  });

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    
    const items = Array.from(navItems);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    
    const updatedItems = items.map((item, idx) => ({ ...item, order: idx }));
    setNavItems(updatedItems);
    setHasChanges(true);
  };

  const handleToggleItem = (index) => {
    const updated = [...navItems];
    updated[index].enabled = !updated[index].enabled;
    setNavItems(updated);
    setHasChanges(true);
  };

  const handleUpdateItem = (index, field, value) => {
    const updated = [...navItems];
    updated[index][field] = value;
    setNavItems(updated);
    setHasChanges(true);
  };

  const handleAddItem = () => {
    setNavItems([...navItems, {
      label: "New Item",
      icon: "Home",
      path: "",
      order: navItems.length,
      enabled: true,
      requires_official: false
    }]);
    setHasChanges(true);
  };

  const handleRemoveItem = (index) => {
    const updated = navItems.filter((_, i) => i !== index);
    setNavItems(updated.map((item, idx) => ({ ...item, order: idx })));
    setHasChanges(true);
  };

  const handleSave = () => {
    saveMutation.mutate(navItems);
  };

  return (
    <PageShell
      title="Navigation Config"
      subtitle="Configure sidebar navigation for each persona"
      actions={
        hasChanges && (
          <JButton onClick={handleSave} glow>
            <Save className="w-4 h-4 mr-2" />
            Save Changes
          </JButton>
        )
      }
    >
      {/* Persona Selector */}
      <SectionBlock>
        <div className="flex flex-wrap gap-2">
          {Object.entries(personaLabels).map(([key, label]) => (
            <JButton
              key={key}
              variant={selectedPersona === key ? "default" : "secondary"}
              onClick={() => setSelectedPersona(key)}
            >
              {label}
            </JButton>
          ))}
        </div>
      </SectionBlock>

      {/* Navigation Items */}
      <SectionBlock 
        title={`${personaLabels[selectedPersona]} Navigation`}
        actions={
          <JButton variant="outline" size="sm" onClick={handleAddItem}>
            <Plus className="w-4 h-4 mr-2" />
            Add Item
          </JButton>
        }
      >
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
                          className={`${snapshot.isDragging ? 'opacity-80' : ''}`}
                        >
                          <JCard variant={item.enabled ? "elevated" : "outline"} className={!item.enabled ? "opacity-60" : ""}>
                            <div className="flex items-center gap-4">
                              <div {...provided.dragHandleProps} className="cursor-grab">
                                <GripVertical className="w-5 h-5 text-textSecondary" />
                              </div>
                              
                              <div className="p-2 rounded-lg bg-surface">
                                <IconComponent className="w-5 h-5 text-primary" />
                              </div>
                              
                              <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3">
                                <Input
                                  value={item.label}
                                  onChange={(e) => handleUpdateItem(index, 'label', e.target.value)}
                                  placeholder="Label"
                                  className="bg-surface"
                                />
                                <Input
                                  value={item.path}
                                  onChange={(e) => handleUpdateItem(index, 'path', e.target.value)}
                                  placeholder="Page Name"
                                  className="bg-surface"
                                />
                                <Select
                                  value={item.icon}
                                  onValueChange={(value) => handleUpdateItem(index, 'icon', value)}
                                >
                                  <SelectTrigger className="bg-surface">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {Object.keys(iconOptions).map((icon) => (
                                      <SelectItem key={icon} value={icon}>{icon}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <div className="flex items-center gap-2">
                                  {selectedPersona === 'artist' && (
                                    <JBadge 
                                      variant={item.requires_official ? "warning" : "secondary"}
                                      size="sm"
                                      className="cursor-pointer"
                                      onClick={() => handleUpdateItem(index, 'requires_official', !item.requires_official)}
                                    >
                                      {item.requires_official ? "Official Only" : "All Artists"}
                                    </JBadge>
                                  )}
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-2">
                                <Switch
                                  checked={item.enabled}
                                  onCheckedChange={() => handleToggleItem(index)}
                                />
                                <JButton 
                                  variant="ghost" 
                                  size="icon"
                                  onClick={() => handleRemoveItem(index)}
                                >
                                  <Trash2 className="w-4 h-4 text-red-400" />
                                </JButton>
                              </div>
                            </div>
                          </JCard>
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
      </SectionBlock>
    </PageShell>
  );
};

export default AdminNavigation;