import React, { useState } from 'react';
import { useQuery } from "@tanstack/react-query";
import { 
  Image, Video, Music, FileText, Sparkles, Search, 
  Check, X, Upload, Link2, Grid3X3, Loader2
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import GlassCard from "@/components/ui/GlassCard";
import NFTMediaRenderer from "./NFTMediaRenderer";
import { MediaLibraryService, mediaLibraryQueryKeys } from "./MediaLibraryService";
import { cn } from "@/lib/utils";

// Componente para selecionar mídia da biblioteca
// Retorna o ID e URL da mídia selecionada

const RARITY_COLORS = {
  common: "text-slate-400",
  uncommon: "text-emerald-400",
  rare: "text-blue-400",
  epic: "text-purple-400",
  legendary: "text-amber-400",
};

export default function MediaPicker({
  open,
  onOpenChange,
  onSelect,
  allowedTypes = ['image', 'video', 'audio', 'nft_card'],
  multiple = false,
}) {
  const [tab, setTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState([]);

  // Fetch media files usando o serviço centralizado
  const { data: mediaFiles = [], isLoading } = useQuery({
    queryKey: mediaLibraryQueryKeys.files,
    queryFn: () => MediaLibraryService.getMediaFiles(true),
    enabled: open,
    staleTime: 30000,
  });

  // Fetch NFTs usando o serviço centralizado
  const { data: nftTokens = [] } = useQuery({
    queryKey: mediaLibraryQueryKeys.nfts,
    queryFn: () => MediaLibraryService.getNFTTokens(true),
    enabled: open && allowedTypes.includes('nft_card'),
    staleTime: 30000,
  });

  const filteredMedia = mediaFiles
    .filter(m => {
      if (tab === 'all') return allowedTypes.includes(m.type);
      if (tab === 'nft') return m.type === 'nft_card' || m.linked_nft_id;
      return m.type === tab && allowedTypes.includes(m.type);
    })
    .filter(m => 
      searchQuery === '' || 
      m.name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const handleSelect = (file) => {
    if (multiple) {
      setSelected(prev => 
        prev.some(s => s.id === file.id)
          ? prev.filter(s => s.id !== file.id)
          : [...prev, file]
      );
    } else {
      onSelect({
        id: file.id,
        url: file.url,
        type: file.type,
        name: file.name,
        linked_nft_id: file.linked_nft_id,
        nft_config: file.nft_config,
      });
      onOpenChange(false);
    }
  };

  const handleConfirm = () => {
    if (multiple && selected.length > 0) {
      onSelect(selected.map(f => ({
        id: f.id,
        url: f.url,
        type: f.type,
        name: f.name,
        linked_nft_id: f.linked_nft_id,
      })));
      onOpenChange(false);
    }
  };

  const getIcon = (type) => {
    if (type === 'nft_card') return Sparkles;
    return { image: Image, video: Video, audio: Music }[type] || FileText;
  };

  const isSelected = (file) => selected.some(s => s.id === file.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-gray-900 border-gray-800 max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-white">Selecionar Mídia</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Search and Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <Input
                placeholder="Buscar arquivos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-gray-500"
              />
            </div>
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="bg-white/5 border border-white/10 p-1">
                <TabsTrigger value="all" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg">
                  Todos
                </TabsTrigger>
                {allowedTypes.includes('image') && (
                  <TabsTrigger value="image" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg">
                    Imagens
                  </TabsTrigger>
                )}
                {allowedTypes.includes('nft_card') && (
                  <TabsTrigger value="nft" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white rounded-lg">
                    NFTs
                  </TabsTrigger>
                )}
              </TabsList>
            </Tabs>
          </div>

          {/* Media Grid */}
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="aspect-square bg-white/5 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : filteredMedia.length === 0 ? (
              <div className="text-center py-12">
                <Grid3X3 className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-500">Nenhum arquivo encontrado</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {filteredMedia.map((file) => {
                  const Icon = getIcon(file.type);
                  const isNft = file.type === 'nft_card' || file.linked_nft_id;
                  const itemSelected = isSelected(file);

                  return (
                    <div
                      key={file.id}
                      onClick={() => handleSelect(file)}
                      className={cn(
                        "relative aspect-square rounded-lg overflow-hidden cursor-pointer group border-2 transition-all",
                        itemSelected 
                          ? "border-purple-500 ring-2 ring-purple-500/30" 
                          : "border-transparent hover:border-white/20"
                      )}
                    >
                      <div className="absolute inset-0 bg-white/5">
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
                          <img 
                            src={file.url} 
                            alt={file.name} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Icon className="h-10 w-10 text-gray-500" />
                          </div>
                        )}
                      </div>

                      {/* NFT indicator */}
                      {isNft && (
                        <div className="absolute top-2 left-2">
                          <JBadge variant="default" size="sm" className={cn("backdrop-blur-sm", RARITY_COLORS[file.nft_config?.rarity || 'common'])}>
                            <Sparkles className="h-3 w-3" />
                          </JBadge>
                        </div>
                      )}

                      {/* Selection indicator */}
                      {itemSelected && (
                        <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center">
                          <Check className="h-4 w-4 text-white" />
                        </div>
                      )}

                      {/* Name overlay */}
                      <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                        <p className="text-xs text-white truncate">{file.name}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {multiple && (
          <DialogFooter className="mt-4 pt-4 border-t border-white/10">
            <div className="flex items-center gap-4 w-full justify-between">
              <span className="text-sm text-gray-400">
                {selected.length} selecionado(s)
              </span>
              <div className="flex gap-2">
                <JButton variant="ghost" onClick={() => onOpenChange(false)}>
                  Cancelar
                </JButton>
                <JButton 
                  glow 
                  disabled={selected.length === 0}
                  onClick={handleConfirm}
                >
                  Confirmar Seleção
                </JButton>
              </div>
            </div>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Hook para usar o picker de forma programática
export function useMediaPicker() {
  const [isOpen, setIsOpen] = useState(false);
  const [resolvePromise, setResolvePromise] = useState(null);
  const [options, setOptions] = useState({});

  const pick = (opts = {}) => {
    return new Promise((resolve) => {
      setOptions(opts);
      setResolvePromise(() => resolve);
      setIsOpen(true);
    });
  };

  const handleSelect = (media) => {
    if (resolvePromise) {
      resolvePromise(media);
      setResolvePromise(null);
    }
  };

  const Picker = () => (
    <MediaPicker
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open && resolvePromise) {
          resolvePromise(null);
          setResolvePromise(null);
        }
      }}
      onSelect={handleSelect}
      {...options}
    />
  );

  return { pick, Picker };
}