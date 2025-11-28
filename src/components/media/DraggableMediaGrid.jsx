import React, { useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Image, Video, Music, FileText, Sparkles, Eye, Copy, GripVertical, Folder } from 'lucide-react';
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import GlassCard from "@/components/ui/GlassCard";
import JBadge from "@/components/ui/JBadge";
import { NFTMediaRenderer } from "@/components/media";

const RARITY_COLORS = {
  common: "text-slate-400",
  uncommon: "text-emerald-400",
  rare: "text-blue-400",
  epic: "text-purple-400",
  legendary: "text-amber-400",
};

/**
 * DraggableMediaGrid - Grid de mídia com drag & drop para organização
 */
export default function DraggableMediaGrid({
  files = [],
  folders = [],
  selectedItems = [],
  onSelect,
  onPreview,
  onMoveToFolder,
  currentFolder = 'root',
}) {
  const [dragOverFolder, setDragOverFolder] = useState(null);

  const getIcon = (type) => {
    if (type === 'nft_card') return Sparkles;
    return { image: Image, video: Video, audio: Music }[type] || FileText;
  };

  const handleDragEnd = (result) => {
    setDragOverFolder(null);
    
    if (!result.destination) return;
    
    const { draggableId, destination } = result;
    
    // Se soltar em uma pasta
    if (destination.droppableId.startsWith('folder-')) {
      const targetFolder = destination.droppableId.replace('folder-', '');
      onMoveToFolder?.(draggableId, targetFolder);
      toast.success(`Arquivo movido para ${targetFolder === 'root' ? 'Raiz' : targetFolder}`);
    }
  };

  const handleDragUpdate = (update) => {
    if (update.destination?.droppableId?.startsWith('folder-')) {
      setDragOverFolder(update.destination.droppableId.replace('folder-', ''));
    } else {
      setDragOverFolder(null);
    }
  };

  // Subpastas do diretório atual
  const subfolders = folders.filter(f => {
    if (currentFolder === 'root') {
      return !f.includes('/') && f !== 'root';
    }
    return f.startsWith(currentFolder + '/') && f.split('/').length === currentFolder.split('/').length + 1;
  });

  return (
    <DragDropContext onDragEnd={handleDragEnd} onDragUpdate={handleDragUpdate}>
      <div className="space-y-4">
        {/* Pastas */}
        {subfolders.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
            {subfolders.map(folder => {
              const folderName = folder.split('/').pop();
              const isHovered = dragOverFolder === folder;
              
              return (
                <Droppable key={folder} droppableId={`folder-${folder}`}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={cn(
                        "p-3 rounded-lg border-2 border-dashed transition-all cursor-pointer",
                        snapshot.isDraggingOver || isHovered
                          ? "border-purple-500 bg-purple-500/20"
                          : "border-white/10 hover:border-white/20 bg-white/5"
                      )}
                      onClick={() => onMoveToFolder?.(null, folder)} // Navigate to folder
                    >
                      <div className="flex items-center gap-2">
                        <Folder className={cn(
                          "w-5 h-5",
                          snapshot.isDraggingOver ? "text-purple-400" : "text-gray-400"
                        )} />
                        <span className="text-sm text-gray-300 truncate">{folderName}</span>
                      </div>
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              );
            })}
          </div>
        )}

        {/* Arquivos */}
        <Droppable droppableId="files-grid" direction="horizontal">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3"
            >
              {files.map((file, index) => {
                const Icon = getIcon(file.type);
                const isSelected = selectedItems.includes(file.id);
                const isNft = file.type === 'nft_card' || file.linked_nft_id;

                return (
                  <Draggable key={file.id} draggableId={file.id} index={index}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        className={cn(
                          "transition-transform",
                          snapshot.isDragging && "z-50"
                        )}
                      >
                        <GlassCard
                          padding="none"
                          hover
                          onClick={() => onSelect?.(file.id)}
                          className={cn(
                            "cursor-pointer overflow-hidden group relative",
                            isSelected && "ring-2 ring-purple-500",
                            snapshot.isDragging && "shadow-2xl scale-105"
                          )}
                        >
                          {/* Drag handle */}
                          <div
                            {...provided.dragHandleProps}
                            className="absolute top-2 left-2 z-10 p-1 bg-black/60 rounded opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
                          >
                            <GripVertical className="w-3 h-3 text-white" />
                          </div>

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

                            {file.type === "video" && !isNft && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                                <Video className="h-6 w-6 text-white" />
                              </div>
                            )}

                            {isNft && (
                              <div className="absolute top-2 right-2">
                                <JBadge 
                                  variant="default" 
                                  size="sm" 
                                  className={cn("backdrop-blur-sm", RARITY_COLORS[file.nft_config?.rarity || 'common'])}
                                >
                                  <Sparkles className="h-3 w-3" />
                                </JBadge>
                              </div>
                            )}

                            <div className="absolute bottom-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button 
                                onClick={(e) => { e.stopPropagation(); onPreview?.(file); }} 
                                className="p-1.5 bg-black/60 rounded-lg text-white hover:bg-black/80"
                              >
                                <Eye className="h-3 w-3" />
                              </button>
                              <button 
                                onClick={(e) => { 
                                  e.stopPropagation(); 
                                  navigator.clipboard.writeText(file.url); 
                                  toast.success("URL copiada!"); 
                                }} 
                                className="p-1.5 bg-black/60 rounded-lg text-white hover:bg-black/80"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          <div className="p-2">
                            <p className="text-xs font-medium text-white truncate">{file.name}</p>
                            <div className="flex items-center justify-between">
                              <p className="text-[10px] text-gray-500">{file.size || (isNft ? 'NFT Card' : '')}</p>
                              {file.folder && file.folder !== 'root' && (
                                <JBadge variant="outline" size="sm" className="text-[9px]">
                                  📁 {file.folder.split('/').pop()}
                                </JBadge>
                              )}
                            </div>
                          </div>
                        </GlassCard>
                      </div>
                    )}
                  </Draggable>
                );
              })}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </div>
    </DragDropContext>
  );
}