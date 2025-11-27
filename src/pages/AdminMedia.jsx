import React, { useState, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Upload, Image, Video, FileText, Search, 
  Grid3X3, LayoutList, Trash2, Eye, Loader2,
  FolderPlus, Tag, Copy, ExternalLink, Music, X, HardDrive
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import moment from 'moment';
import { cn } from "@/lib/utils";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";

const AdminMedia = () => {
  const [view, setView] = useState("grid");
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItems, setSelectedItems] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [folderFilter, setFolderFilter] = useState("all");
  const [tagInput, setTagInput] = useState("");
  const [showPreview, setShowPreview] = useState(null);
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: mediaFiles = [], isLoading } = useQuery({
    queryKey: ['admin-media'],
    queryFn: () => base44.entities.MediaFile.list('-created_date', 200),
  });

  const uploadMutation = useMutation({
    mutationFn: async (file) => {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const fileType = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'document';
      await base44.entities.MediaFile.create({ name: file.name, type: fileType, url: file_url, size: `${(file.size / 1024 / 1024).toFixed(1)} MB`, size_bytes: file.size, mime_type: file.type });
    },
    onSuccess: () => { queryClient.invalidateQueries(['admin-media']); toast.success("Upload concluído!"); },
  });

  const deleteMutation = useMutation({
    mutationFn: async (ids) => { await Promise.all(ids.map(id => base44.entities.MediaFile.delete(id))); },
    onSuccess: () => { queryClient.invalidateQueries(['admin-media']); setSelectedItems([]); toast.success("Arquivos removidos"); }
  });

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    setUploading(true);
    for (const file of files) { await uploadMutation.mutateAsync(file); }
    setUploading(false);
    e.target.value = '';
  };

  const allFolders = [...new Set(mediaFiles.map(m => m.folder || 'root').filter(Boolean))];
  const filteredMedia = mediaFiles
    .filter(m => filter === "all" || m.type === filter)
    .filter(m => folderFilter === "all" || (m.folder || 'root') === folderFilter)
    .filter(m => searchQuery === "" || m.name?.toLowerCase().includes(searchQuery.toLowerCase()));

  const totalSize = mediaFiles.reduce((sum, m) => sum + (m.size_bytes || 0), 0);
  const totalSizeDisplay = totalSize > 1024 * 1024 * 1024 ? `${(totalSize / 1024 / 1024 / 1024).toFixed(2)} GB` : `${(totalSize / 1024 / 1024).toFixed(1)} MB`;

  const getIcon = (type) => ({ image: Image, video: Video, audio: Music }[type] || FileText);

  const toggleSelect = (id) => setSelectedItems(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#050509] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={HardDrive}
          title="Biblioteca de Mídia"
          subtitle={`${mediaFiles.length} arquivos • ${totalSizeDisplay} utilizados`}
          gradient="from-amber-500/20 via-orange-500/10 to-transparent"
          iconColor="text-amber-400"
          iconBg="bg-amber-500/20"
          action={
            <>
              <input ref={fileInputRef} type="file" multiple accept="image/*,video/*,audio/*,.pdf" onChange={handleFileSelect} className="hidden" />
              <JButton onClick={() => fileInputRef.current?.click()} disabled={uploading} glow>
                {uploading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Upload className="w-4 h-4 mr-1" />}
                Upload
              </JButton>
            </>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { label: 'Total', value: mediaFiles.length, icon: HardDrive, color: 'text-white' },
            { label: 'Imagens', value: mediaFiles.filter(m => m.type === 'image').length, icon: Image, color: 'text-blue-400' },
            { label: 'Vídeos', value: mediaFiles.filter(m => m.type === 'video').length, icon: Video, color: 'text-purple-400' },
            { label: 'Áudios', value: mediaFiles.filter(m => m.type === 'audio').length, icon: Music, color: 'text-pink-400' },
            { label: 'Armazenamento', value: totalSizeDisplay, icon: HardDrive, color: 'text-amber-400' },
          ].map((stat, i) => (
            <GlassCard key={i} padding="default">
              <div className="flex items-center gap-3">
                <stat.icon className={cn("w-5 h-5", stat.color)} />
                <div>
                  <p className="text-lg font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-gray-500">{stat.label}</p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Folders */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-500 mr-2">Pastas:</span>
          {['all', ...allFolders].map(folder => (
            <button
              key={folder}
              onClick={() => setFolderFilter(folder)}
              className={cn(
                "px-3 py-1.5 text-sm rounded-lg transition-colors",
                folderFilter === folder ? "bg-purple-500 text-white" : "bg-white/5 text-gray-400 hover:bg-white/10 border border-white/10"
              )}
            >
              {folder === 'all' ? 'Todas' : `📁 ${folder}`}
            </button>
          ))}
          <button className="px-3 py-1.5 text-sm rounded-lg bg-white/5 text-gray-400 border border-dashed border-white/20">
            <FolderPlus className="h-4 w-4 inline mr-1" />Nova
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              placeholder="Buscar arquivos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-gray-500"
            />
          </div>
          <div className="flex items-center gap-3">
            <Tabs value={filter} onValueChange={setFilter}>
              <TabsList className="bg-white/5 border border-white/10 p-1">
                {[{ value: 'all', label: 'Todos' }, { value: 'image', label: 'Imagens' }, { value: 'video', label: 'Vídeos' }, { value: 'audio', label: 'Áudios' }].map(f => (
                  <TabsTrigger key={f.value} value={f.value} className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg">
                    {f.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            
            <div className="flex items-center bg-white/5 border border-white/10 rounded-lg overflow-hidden">
              <button onClick={() => setView("grid")} className={cn("p-2", view === "grid" ? "bg-purple-500 text-white" : "text-gray-400")}>
                <Grid3X3 className="h-4 w-4" />
              </button>
              <button onClick={() => setView("list")} className={cn("p-2", view === "list" ? "bg-purple-500 text-white" : "text-gray-400")}>
                <LayoutList className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Selection Actions */}
        {selectedItems.length > 0 && (
          <GlassCard padding="sm" className="border-purple-500/30">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-sm text-purple-400 font-medium">{selectedItems.length} selecionados</span>
              <JButton variant="ghost" size="sm" onClick={() => setSelectedItems([])}>Limpar</JButton>
              <div className="flex items-center gap-1">
                <Input placeholder="Tag..." value={tagInput} onChange={(e) => setTagInput(e.target.value)} className="h-8 w-24 bg-white/5 border-white/10 text-white text-xs" />
                <JButton variant="outline" size="sm"><Tag className="h-3 w-3" /></JButton>
              </div>
              <JButton variant="danger" size="sm" onClick={() => deleteMutation.mutate(selectedItems)}>
                <Trash2 className="h-4 w-4 mr-1" />Excluir
              </JButton>
            </div>
          </GlassCard>
        )}

        {/* Media Grid */}
        {view === "grid" ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {filteredMedia.map((file) => {
              const Icon = getIcon(file.type);
              const isSelected = selectedItems.includes(file.id);
              return (
                <GlassCard
                  key={file.id}
                  padding="none"
                  hover
                  onClick={() => toggleSelect(file.id)}
                  className={cn("cursor-pointer overflow-hidden group", isSelected && "ring-2 ring-purple-500")}
                >
                  <div className="aspect-square relative bg-white/5">
                    {file.type === "image" || file.type === "video" ? (
                      <img src={file.url} alt={file.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Icon className="h-10 w-10 text-gray-500" />
                      </div>
                    )}
                    {file.type === "video" && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <Video className="h-6 w-6 text-white" />
                      </div>
                    )}
                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => { e.stopPropagation(); setShowPreview(file); }} className="p-1.5 bg-black/60 rounded-lg text-white hover:bg-black/80">
                        <Eye className="h-3 w-3" />
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(file.url); toast.success("URL copiada!"); }} className="p-1.5 bg-black/60 rounded-lg text-white hover:bg-black/80">
                        <Copy className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-medium text-white truncate">{file.name}</p>
                    <p className="text-[10px] text-gray-500">{file.size}</p>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredMedia.map((file) => {
              const Icon = getIcon(file.type);
              const isSelected = selectedItems.includes(file.id);
              return (
                <GlassCard key={file.id} padding="default" hover onClick={() => toggleSelect(file.id)} className={cn("cursor-pointer", isSelected && "ring-2 ring-purple-500")}>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white/5 rounded-lg overflow-hidden flex items-center justify-center shrink-0">
                      {file.type === "image" ? <img src={file.url} alt={file.name} className="w-full h-full object-cover" /> : <Icon className="h-5 w-5 text-gray-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white truncate">{file.name}</p>
                      <p className="text-sm text-gray-500">{file.size} • {moment(file.created_date).format('D MMM YYYY')}</p>
                    </div>
                    <JBadge variant="outline" size="sm">{file.type}</JBadge>
                    <div className="flex gap-2">
                      <JButton variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setShowPreview(file); }}><Eye className="h-4 w-4" /></JButton>
                      <JButton variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(file.url); toast.success("URL copiada!"); }}><Copy className="h-4 w-4" /></JButton>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}

        {filteredMedia.length === 0 && (
          <GlassCard padding="lg" className="text-center">
            <HardDrive className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-500">Nenhum arquivo encontrado</p>
          </GlassCard>
        )}

        {/* Preview Dialog */}
        <Dialog open={!!showPreview} onOpenChange={() => setShowPreview(null)}>
          <DialogContent className="max-w-3xl bg-gray-900 border-gray-800">
            <DialogHeader>
              <DialogTitle className="text-white truncate">{showPreview?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {showPreview?.type === 'image' && <img src={showPreview.url} alt={showPreview.name} className="w-full rounded-lg" />}
              {showPreview?.type === 'video' && <video src={showPreview.url} controls className="w-full rounded-lg" />}
              {showPreview?.type === 'audio' && <audio src={showPreview.url} controls className="w-full" />}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-gray-500">Tamanho</p><p className="text-white">{showPreview?.size}</p></div>
                <div><p className="text-gray-500">Tipo</p><p className="text-white">{showPreview?.mime_type}</p></div>
              </div>
              <div className="flex gap-2">
                <JButton variant="outline" onClick={() => { navigator.clipboard.writeText(showPreview?.url); toast.success("URL copiada!"); }}>
                  <Copy className="h-4 w-4 mr-2" />Copiar URL
                </JButton>
                <a href={showPreview?.url} target="_blank" rel="noopener noreferrer">
                  <JButton variant="outline"><ExternalLink className="h-4 w-4 mr-2" />Abrir</JButton>
                </a>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminMedia;