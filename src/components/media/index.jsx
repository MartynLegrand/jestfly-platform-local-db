/**
 * Media Library - Exports centralizados
 * 
 * Use este arquivo para importar qualquer componente ou serviço da biblioteca de mídia:
 * 
 * import { 
 *   NFTMediaRenderer, 
 *   MediaPicker, 
 *   useMediaLibrary,
 *   MediaLibraryService 
 * } from "@/components/media";
 */

// Componentes
export { default as NFTMediaRenderer, NFTMediaGrid } from "./NFTMediaRenderer";
export { default as MediaPicker, useMediaPicker } from "./MediaPicker";
export { default as ConfigurableUIComponent } from "./ConfigurableUIComponent";
export { default as FolderManager } from "./FolderManager";
export { default as DraggableMediaGrid } from "./DraggableMediaGrid";
export { default as BulkTagEditor } from "./BulkTagEditor";
export { default as EnhancedMediaPreview } from "./EnhancedMediaPreview";
export { default as NFTImportByContract } from "./NFTImportByContract";

// Serviços
export { MediaLibraryService, mediaLibraryQueryKeys } from "./MediaLibraryService";

// Hooks
export {
  useMediaFiles,
  useNFTTokens,
  useCardDesigns,
  useMediaFile,
  useNFT,
  useNFTCards,
  useUnlinkedNFTs,
  useLibraryStats,
  useMediaWithNFT,
  useUploadFile,
  useImportNFT,
  useDeleteMediaFile,
  useUpdateMediaFile,
  useMediaLibrary,
} from "./useMediaLibrary";

// Constantes úteis
export const RARITY_COLORS = {
  common: { 
    bg: "from-slate-600/20 to-slate-800/20", 
    border: "border-slate-500/30", 
    text: "text-slate-400" 
  },
  uncommon: { 
    bg: "from-emerald-600/20 to-emerald-800/20", 
    border: "border-emerald-500/30", 
    text: "text-emerald-400" 
  },
  rare: { 
    bg: "from-blue-600/20 to-blue-800/20", 
    border: "border-blue-500/30", 
    text: "text-blue-400" 
  },
  epic: { 
    bg: "from-purple-600/20 to-purple-800/20", 
    border: "border-purple-500/30", 
    text: "text-purple-400" 
  },
  legendary: { 
    bg: "from-amber-600/20 to-amber-800/20", 
    border: "border-amber-500/30", 
    text: "text-amber-400" 
  },
};

export const MEDIA_TYPES = {
  image: { label: 'Imagem', icon: 'Image' },
  video: { label: 'Vídeo', icon: 'Video' },
  audio: { label: 'Áudio', icon: 'Music' },
  document: { label: 'Documento', icon: 'FileText' },
  nft_card: { label: 'NFT Card', icon: 'Sparkles' },
};

export const SIZE_CLASSES = {
  sm: "w-32 h-44",
  md: "w-48 h-64",
  lg: "w-64 h-80",
  xl: "w-80 h-96",
  full: "w-full aspect-[3/4]",
  banner: "w-full h-48 md:h-64",
};