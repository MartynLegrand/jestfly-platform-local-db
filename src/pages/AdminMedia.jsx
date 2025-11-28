import React, { useState, useRef } from 'react';
import { useQueryClient } from "@tanstack/react-query";
import { 
  Upload, Image, Video, FileText, Search, 
  Grid3X3, LayoutList, Trash2, Eye, Loader2,
  FolderPlus, Tag, Copy, ExternalLink, Music, X, HardDrive,
  Sparkles, Award, Link2, Settings2, MoreHorizontal, Check
} from "lucide-react";
import { AuditService } from "@/components/services/AuditService";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import moment from 'moment';
import { cn } from "@/lib/utils";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { 
  NFTMediaRenderer, 
  useMediaLibrary, 
  useCardDesigns, 
  useUnlinkedNFTs,
  mediaLibraryQueryKeys,
  FolderManager,
  DraggableMediaGrid,
  BulkTagEditor,
  EnhancedMediaPreview,
  NFTImportByContract,
} from "@/components/media";

const RARITY_COLORS = {
  common: "text-slate-400",
  uncommon: "text-emerald-400",
  rare: "text-blue-400",
  epic: "text-purple-400",
  legendary: "text-amber-400",
};

const AdminMedia = () => {
  const [view, setView] = useState("grid");
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItems, setSelectedItems] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [folderFilter, setFolderFilter] = useState("all");
  const [tagInput, setTagInput] = useState("");
  const [showPreview, setShowPreview] = useState(null);
  const [activeTab, setActiveTab] = useState("files");
  const [showLinkNftDialog, setShowLinkNftDialog] = useState(false);
  const [selectedNftToLink, setSelectedNftToLink] = useState(null);
  const [showBulkTagEditor, setShowBulkTagEditor] = useState(false);
  const [showContractImport, setShowContractImport] = useState(false);
  const [useDragDrop, setUseDragDrop] = useState(false);
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  // Usando hooks centralizados da biblioteca de mídia
  const {
    files: mediaFiles,
    stats,
    isLoading,
    upload,
    importNFT,
    deleteFile,
    updateFile,
    isUploading,
    isImporting,
    isDeleting,
  } = useMediaLibrary();

  // Fetch CardDesigns
  const { data: cardDesigns = [] } = useCardDesigns();

  // Fetch NFTs não importados
  const { data: unlinkedNfts = [] } = useUnlinkedNFTs();

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    for (const file of files) { 
      await upload(file);
      await AuditService.logEntityCreate('MediaFile', 'new', { name: file.name });
    }
    toast.success("Upload concluído!");
    e.target.value = '';
  };

  const handleImportNFT = async (nft) => {
    await importNFT(nft);
    await AuditService.logEntityCreate('MediaFile', 'new', { name: nft.name, type: 'nft_card' });
    toast.success("NFT importado para biblioteca!");
    setShowLinkNftDialog(false);
    setSelectedNftToLink(null);
  };

  const handleDelete = async (ids) => {
    for (const id of ids) {
      await deleteFile(id);
      await AuditService.logEntityDelete('MediaFile', id);
    }
    setSelectedItems([]);
    toast.success("Arquivos removidos");
  };

  const handleMoveToFolder = async (fileId, targetFolder) => {
    if (!fileId) {
      // Navigation to folder
      setFolderFilter(targetFolder);
      return;
    }
    await updateFile({ id: fileId, data: { folder: targetFolder } });
    toast.success(`Arquivo movido para ${targetFolder === 'root' ? 'Raiz' : targetFolder}`);
  };

  const handleCreateFolder = (folderPath) => {
    // Folders are implicit based on file locations
    toast.success(`Pasta "${folderPath}" criada`);
  };

  const handleBulkTagApply = async ({ addTags, removeTags }) => {
    for (const id of selectedItems) {
      const file = mediaFiles.find(f => f.id === id);
      if (!file) continue;
      
      let newTags = [...(file.tags || [])];
      // Remove tags
      newTags = newTags.filter(t => !removeTags.includes(t));
      // Add tags
      addTags.forEach(t => {
        if (!newTags.includes(t)) newTags.push(t);
      });
      
      await updateFile({ id, data: { tags: newTags } });
    }
    setSelectedItems([]);
    toast.success("Tags atualizadas!");
  };

  const allFolders = [...new Set(mediaFiles.map(m => m.folder || 'root').filter(Boolean))];
  
  const filteredMedia = mediaFiles
    .filter(m => {
      if (filter === "all") return true;
      if (filter === "nft") return m.type === 'nft_card' || m.linked_nft_id;
      return m.type === filter;
    })
    .filter(m => folderFilter === "all" || (m.folder || 'root') === folderFilter)
    .filter(m => searchQuery === "" || m.name?.toLowerCase().includes(searchQuery.toLowerCase()));

  const totalSizeDisplay = stats?.totalSizeDisplay || '0 MB';
  const nftCount = stats?.nftCards || 0;

  const getIcon = (type) => {
    if (type === 'nft_card') return Sparkles;
    return { image: Image, video: Video, audio: Music }[type] || FileText;
  };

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
          subtitle={`${mediaFiles.length} arquivos • ${nftCount} NFTs • ${totalSizeDisplay} utilizados`}
          gradient="from-amber-500/20 via-orange-500/10 to-transparent"
          iconColor="text-amber-400"
          iconBg="bg-amber-500/20"
          action={
            <div className="flex gap-2">
              <JButton variant="outline" onClick={() => setShowLinkNftDialog(true)}>
                <Sparkles className="w-4 h-4 mr-1" />
                Importar NFT
              </JButton>
              <input ref={fileInputRef} type="file" multiple accept="image/*,video/*,audio/*,.pdf" onChange={handleFileSelect} className="hidden" />
              <JButton onClick={() => fileInputRef.current?.click()} disabled={isUploading} glow>
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Upload className="w-4 h-4 mr-1" />}
                Upload
              </JButton>
            </div>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total', value: mediaFiles.length, icon: HardDrive, color: 'text-white' },
            { label: 'Imagens', value: mediaFiles.filter(m => m.type === 'image').length, icon: Image, color: 'text-blue-400' },
            { label: 'Vídeos', value: mediaFiles.filter(m => m.type === 'video').length, icon: Video, color: 'text-purple-400' },
            { label: 'Áudios', value: mediaFiles.filter(m => m.type === 'audio').length, icon: Music, color: 'text-pink-400' },
            { label: 'NFT Cards', value: nftCount, icon: Sparkles, color: 'text-amber-400' },
            { label: 'Armazenamento', value: totalSizeDisplay, icon: HardDrive, color: 'text-cyan-400' },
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

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-white/5 border border-white/10 p-1">
            <TabsTrigger value="files" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg">
              <HardDrive className="h-4 w-4 mr-2" />Todos os Arquivos
            </TabsTrigger>
            <TabsTrigger value="nfts" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg">
              <Sparkles className="h-4 w-4 mr-2" />NFT Cards
            </TabsTrigger>
            <TabsTrigger value="designs" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg">
              <Award className="h-4 w-4 mr-2" />Card Designs
            </TabsTrigger>
          </TabsList>

          {/* FILES TAB */}
          <TabsContent value="files" className="mt-6 space-y-4">
            {/* Folders with hierarchy */}
            <div className="flex gap-4">
              <div className="w-48 shrink-0">
                <FolderManager
                  folders={allFolders}
                  currentFolder={folderFilter === 'all' ? 'root' : folderFilter}
                  onFolderSelect={(folder) => setFolderFilter(folder === 'root' ? 'all' : folder)}
                  onCreateFolder={handleCreateFolder}
                  onRenameFolder={(old, newName) => toast.info(`Renomear ${old} → ${newName}`)}
                  onDeleteFolder={(folder) => toast.info(`Excluir pasta ${folder}`)}
                />
              </div>
              <div className="flex-1 min-w-0 space-y-4">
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
                    {[
                      { value: 'all', label: 'Todos' }, 
                      { value: 'image', label: 'Imagens' }, 
                      { value: 'video', label: 'Vídeos' }, 
                      { value: 'audio', label: 'Áudios' },
                      { value: 'nft', label: 'NFTs' }
                    ].map(f => (
                      <TabsTrigger key={f.value} value={f.value} className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg">
                        {f.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
                
                <div className="flex items-center bg-white/5 border border-white/10 rounded-lg overflow-hidden">
                  <button onClick={() => { setView("grid"); setUseDragDrop(false); }} className={cn("p-2", view === "grid" && !useDragDrop ? "bg-purple-500 text-white" : "text-gray-400")} title="Grid">
                    <Grid3X3 className="h-4 w-4" />
                  </button>
                  <button onClick={() => { setView("grid"); setUseDragDrop(true); }} className={cn("p-2", useDragDrop ? "bg-purple-500 text-white" : "text-gray-400")} title="Drag & Drop">
                    <Settings2 className="h-4 w-4" />
                  </button>
                  <button onClick={() => { setView("list"); setUseDragDrop(false); }} className={cn("p-2", view === "list" ? "bg-purple-500 text-white" : "text-gray-400")} title="Lista">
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
                  <JButton variant="outline" size="sm" onClick={() => setShowBulkTagEditor(true)}>
                    <Tag className="h-3 w-3 mr-1" />
                    Editar Tags
                  </JButton>
                  <JButton variant="danger" size="sm" onClick={() => handleDelete(selectedItems)} disabled={isDeleting}>
                    {isDeleting ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Trash2 className="h-4 w-4 mr-1" />}
                    Excluir
                  </JButton>
                </div>
                  </GlassCard>
                )}

                    {/* Media Grid */}
                {useDragDrop ? (
                  <DraggableMediaGrid
                    files={filteredMedia}
                    folders={allFolders}
                    selectedItems={selectedItems}
                    onSelect={toggleSelect}
                    onPreview={setShowPreview}
                    onMoveToFolder={handleMoveToFolder}
                    currentFolder={folderFilter === 'all' ? 'root' : folderFilter}
                  />
                ) : view === "grid" ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                    {filteredMedia.map((file) => {
                      const Icon = getIcon(file.type);
                      const isSelected = selectedItems.includes(file.id);
                      const isNft = file.type === 'nft_card' || file.linked_nft_id;
                      
                      return (
                        <GlassCard
                          key={file.id}
                          padding="none"
                          hover
                          onClick={() => toggleSelect(file.id)}
                          className={cn("cursor-pointer overflow-hidden group", isSelected && "ring-2 ring-purple-500")}
                        >
                          <div className="aspect-square relative bg-white/5">
                            {isNft ? (
                              <NFTMediaRenderer
                                mediaFileId={file.id}
                                nftId={file.linked_nft_id}
                                size="full"
                                variant="thumbnail"
                                interactive={false}
                                showEffects={false}
                                showBadge={false}
                                className="w-full h-full"
                              />
                            ) : file.type === "image" || file.type === "video" ? (
                              <img src={file.url} alt={file.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Icon className="h-10 w-10 text-gray-500" />
                              </div>
                            )}
                            
                            {file.type === "video" && !isNft && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                                <Video className="h-6 w-6 text-white" />
                              </div>
                            )}
                            
                            {isNft && (
                              <div className="absolute top-2 left-2">
                                <JBadge variant="default" size="sm" className={cn("backdrop-blur-sm", RARITY_COLORS[(file.nft_config?.rarity || 'common').toLowerCase()])}>
                                  <Sparkles className="h-3 w-3" />
                                </JBadge>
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
                            <div className="flex items-center justify-between">
                              <p className="text-[10px] text-gray-500">{file.size || (isNft ? 'NFT Card' : '')}</p>
                              {file.source && file.source !== 'upload' && (
                                <JBadge variant="outline" size="sm" className="text-[9px]">
                                  {file.source === 'nft_generator' ? 'NFT' : file.source}
                                </JBadge>
                              )}
                            </div>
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
                      const isNft = file.type === 'nft_card' || file.linked_nft_id;
                      
                      return (
                        <GlassCard key={file.id} padding="default" hover onClick={() => toggleSelect(file.id)} className={cn("cursor-pointer", isSelected && "ring-2 ring-purple-500")}>
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-white/5 rounded-lg overflow-hidden flex items-center justify-center shrink-0">
                              {isNft ? (
                                <Sparkles className={cn("h-5 w-5", RARITY_COLORS[(file.nft_config?.rarity || 'common').toLowerCase()])} />
                              ) : file.type === "image" ? (
                                <img src={file.url} alt={file.name} className="w-full h-full object-cover" />
                              ) : (
                                <Icon className="h-5 w-5 text-gray-500" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-white truncate">{file.name}</p>
                              <p className="text-sm text-gray-500">
                                {file.size} • {moment(file.created_date).format('D MMM YYYY')}
                                {file.source && file.source !== 'upload' && ` • ${file.source}`}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <JBadge variant="outline" size="sm">{isNft ? 'NFT' : file.type}</JBadge>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                                  <button className="p-2 hover:bg-white/10 rounded-lg">
                                    <MoreHorizontal className="h-4 w-4 text-gray-400" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800">
                                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setShowPreview(file); }}>
                                    <Eye className="h-4 w-4 mr-2" />Visualizar
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(file.url); toast.success("URL copiada!"); }}>
                                    <Copy className="h-4 w-4 mr-2" />Copiar URL
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem 
                                    className="text-red-400"
                                    onClick={(e) => { e.stopPropagation(); handleDelete([file.id]); }}
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />Excluir
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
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
              </div>
            </div>
          </TabsContent>

          {/* NFT CARDS TAB */}
          <TabsContent value="nfts" className="mt-6 space-y-6">
            <GlassCard padding="default" className="border-amber-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-white">NFT Cards na Biblioteca</h3>
                  <p className="text-sm text-gray-400 mt-1">
                    Cards importados do NFT Card Lab que podem ser usados em banners, loja e qualquer lugar
                  </p>
                </div>
                <div className="flex gap-2">
                  <JButton variant="outline" onClick={() => setShowContractImport(true)}>
                    <ExternalLink className="h-4 w-4 mr-1" />
                    Via Blockchain
                  </JButton>
                  <JButton onClick={() => setShowLinkNftDialog(true)} glow>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Importar NFT
                  </JButton>
                </div>
              </div>
            </GlassCard>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {mediaFiles.filter(m => m.type === 'nft_card' || m.linked_nft_id).map((file) => (
                <div key={file.id} className="space-y-2">
                  <NFTMediaRenderer
                    mediaFileId={file.id}
                    nftId={file.linked_nft_id}
                    size="full"
                    interactive={true}
                    showEffects={true}
                    showPrice={true}
                    onClick={() => setShowPreview(file)}
                  />
                  <div className="flex items-center justify-between px-1">
                    <p className="text-xs text-gray-400 truncate">{file.name}</p>
                    <button
                      onClick={() => { navigator.clipboard.writeText(file.id); toast.success("ID copiado!"); }}
                      className="text-gray-500 hover:text-white"
                    >
                      <Link2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {mediaFiles.filter(m => m.type === 'nft_card' || m.linked_nft_id).length === 0 && (
              <GlassCard padding="lg" className="text-center">
                <Sparkles className="w-12 h-12 text-amber-500/50 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">Nenhum NFT na biblioteca</h3>
                <p className="text-gray-500 mb-4">Importe designs do NFT Card Lab para usá-los em banners e outros lugares</p>
                <JButton onClick={() => setShowLinkNftDialog(true)} glow>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Importar Primeiro NFT
                </JButton>
              </GlassCard>
            )}
          </TabsContent>

          {/* CARD DESIGNS TAB */}
          <TabsContent value="designs" className="mt-6 space-y-6">
            <GlassCard padding="default" className="border-purple-500/20">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-white">Card Designs Publicados</h3>
                  <p className="text-sm text-gray-400 mt-1">
                    Designs criados no NFT Lab que estão disponíveis para uso
                  </p>
                </div>
              </div>
            </GlassCard>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {cardDesigns.map((design) => (
                <GlassCard key={design.id} padding="sm" hover className="cursor-pointer" onClick={() => toast.info(`Design: ${design.name}`)}>
                  <div className="aspect-[3/4] rounded-lg overflow-hidden bg-white/5 mb-2">
                    {design.thumbnail_url ? (
                      <img src={design.thumbnail_url} alt={design.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Award className="h-8 w-8 text-purple-400" />
                      </div>
                    )}
                  </div>
                  <p className="text-sm font-medium text-white truncate">{design.name}</p>
                  <p className="text-xs text-gray-500">{design.template_id}</p>
                </GlassCard>
              ))}
            </div>

            {cardDesigns.length === 0 && (
              <GlassCard padding="lg" className="text-center">
                <Award className="w-12 h-12 text-purple-500/50 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">Nenhum design publicado</h3>
                <p className="text-gray-500">Crie designs no NFT Lab e publique-os para aparecerem aqui</p>
              </GlassCard>
            )}
          </TabsContent>
        </Tabs>

        {/* Enhanced Preview */}
        <EnhancedMediaPreview
          open={!!showPreview}
          onOpenChange={(file) => setShowPreview(file)}
          file={showPreview}
          files={filteredMedia}
        />

        {/* Bulk Tag Editor */}
        <BulkTagEditor
          open={showBulkTagEditor}
          onOpenChange={setShowBulkTagEditor}
          selectedFiles={mediaFiles.filter(f => selectedItems.includes(f.id))}
          allTags={[...new Set(mediaFiles.flatMap(f => f.tags || []))]}
          onApplyTags={handleBulkTagApply}
        />

        {/* NFT Import by Contract */}
        <NFTImportByContract
          open={showContractImport}
          onOpenChange={setShowContractImport}
          onImport={() => {
            queryClient.invalidateQueries({ queryKey: mediaLibraryQueryKeys.all });
          }}
        />

        {/* Legacy Preview Dialog - keeping for compatibility */}
        <Dialog open={false} onOpenChange={() => setShowPreview(null)}>
          <DialogContent className="max-w-4xl bg-gray-900 border-gray-800">
            <DialogHeader>
              <DialogTitle className="text-white truncate">{showPreview?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {showPreview?.type === 'nft_card' || showPreview?.linked_nft_id ? (
                <div className="flex justify-center py-4">
                  <NFTMediaRenderer
                    mediaFileId={showPreview?.id}
                    nftId={showPreview?.linked_nft_id}
                    size="xl"
                    interactive={true}
                    showEffects={true}
                    showPrice={true}
                    showCertificate={true}
                  />
                </div>
              ) : showPreview?.type === 'image' ? (
                <img src={showPreview.url} alt={showPreview.name} className="w-full rounded-lg" />
              ) : showPreview?.type === 'video' ? (
                <video src={showPreview.url} controls className="w-full rounded-lg" />
              ) : showPreview?.type === 'audio' ? (
                <audio src={showPreview.url} controls className="w-full" />
              ) : null}
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-gray-500">Tamanho</p><p className="text-white">{showPreview?.size || 'N/A'}</p></div>
                <div><p className="text-gray-500">Tipo</p><p className="text-white">{showPreview?.mime_type || showPreview?.type}</p></div>
                <div><p className="text-gray-500">Fonte</p><p className="text-white">{showPreview?.source || 'upload'}</p></div>
                <div><p className="text-gray-500">ID</p><p className="text-white font-mono text-xs">{showPreview?.id}</p></div>
              </div>
              
              <div className="flex gap-2">
                <JButton variant="outline" onClick={() => { navigator.clipboard.writeText(showPreview?.url); toast.success("URL copiada!"); }}>
                  <Copy className="h-4 w-4 mr-2" />Copiar URL
                </JButton>
                <JButton variant="outline" onClick={() => { navigator.clipboard.writeText(showPreview?.id); toast.success("ID copiado!"); }}>
                  <Link2 className="h-4 w-4 mr-2" />Copiar ID
                </JButton>
                <a href={showPreview?.url} target="_blank" rel="noopener noreferrer">
                  <JButton variant="outline"><ExternalLink className="h-4 w-4 mr-2" />Abrir</JButton>
                </a>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Import NFT Dialog */}
        <Dialog open={showLinkNftDialog} onOpenChange={setShowLinkNftDialog}>
          <DialogContent className="max-w-2xl bg-gray-900 border-gray-800">
            <DialogHeader>
              <DialogTitle className="text-white">Importar NFT para Biblioteca</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <p className="text-sm text-gray-400">
                Selecione um design do NFT Card Lab para importar. Ele ficará disponível para uso em banners, loja e qualquer componente configurável.
              </p>
              
              {unlinkedNfts.length === 0 ? (
                <GlassCard padding="lg" className="text-center">
                  <Check className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                  <p className="text-white">Todos os NFTs já foram importados!</p>
                </GlassCard>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto">
                  {unlinkedNfts.map((nft) => {
                    const rarityLower = (nft.rarity || 'common').toLowerCase();
                    return (
                      <GlassCard 
                        key={nft.id} 
                        padding="sm" 
                        hover 
                        className={cn(
                          "cursor-pointer",
                          selectedNftToLink?.id === nft.id && "ring-2 ring-purple-500"
                        )}
                        onClick={() => setSelectedNftToLink(nft)}
                      >
                        <div className="aspect-[3/4] rounded-lg overflow-hidden mb-2 bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center relative">
                          {nft.image_url ? (
                            <img src={nft.image_url} alt={nft.name} className="w-full h-full object-cover" />
                          ) : (
                            <>
                              <div 
                                className="w-16 h-16 rounded-full"
                                style={{
                                  background: `linear-gradient(135deg, ${nft.card_data?.primaryColor || '#8B5CF6'}, ${nft.card_data?.secondaryColor || '#3B82F6'})`,
                                  boxShadow: `0 0 30px ${nft.card_data?.primaryColor || '#8B5CF6'}50`,
                                }}
                              />
                              <div className="absolute top-2 left-2">
                                <JBadge variant="outline" size="sm" className={RARITY_COLORS[rarityLower] || 'text-slate-400'}>
                                  {nft.rarity}
                                </JBadge>
                              </div>
                              <div className="absolute bottom-2 left-2 right-2">
                                <p className="text-[10px] text-white/70 truncate">{nft.template_id}</p>
                              </div>
                            </>
                          )}
                        </div>
                        <p className="text-xs font-medium text-white truncate">{nft.name}</p>
                        <div className="flex items-center gap-1 mt-1">
                          <JBadge variant="outline" size="sm" className={RARITY_COLORS[rarityLower] || 'text-slate-400'}>
                            {nft.rarity}
                          </JBadge>
                        </div>
                      </GlassCard>
                    );
                  })}
                </div>
              )}
            </div>
            <DialogFooter className="mt-4">
              <JButton variant="ghost" onClick={() => setShowLinkNftDialog(false)}>Cancelar</JButton>
              <JButton 
                glow 
                disabled={!selectedNftToLink || isImporting}
                onClick={() => selectedNftToLink && handleImportNFT(selectedNftToLink)}
              >
                {isImporting ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Sparkles className="h-4 w-4 mr-2" />
                )}
                Importar NFT
              </JButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminMedia;