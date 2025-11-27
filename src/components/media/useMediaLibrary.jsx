/**
 * useMediaLibrary
 * Hook React para acessar a biblioteca de mídia com React Query
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MediaLibraryService, mediaLibraryQueryKeys } from "./MediaLibraryService";

/**
 * Hook para buscar todos os arquivos de mídia
 */
export function useMediaFiles(options = {}) {
  return useQuery({
    queryKey: mediaLibraryQueryKeys.files,
    queryFn: () => MediaLibraryService.getMediaFiles(true),
    staleTime: 30000, // 30 segundos
    ...options,
  });
}

/**
 * Hook para buscar todos os NFT Tokens
 */
export function useNFTTokens(options = {}) {
  return useQuery({
    queryKey: mediaLibraryQueryKeys.nfts,
    queryFn: () => MediaLibraryService.getNFTTokens(true),
    staleTime: 30000,
    ...options,
  });
}

/**
 * Hook para buscar Card Designs publicados
 */
export function useCardDesigns(options = {}) {
  return useQuery({
    queryKey: mediaLibraryQueryKeys.designs,
    queryFn: () => MediaLibraryService.getCardDesigns(true),
    staleTime: 30000,
    ...options,
  });
}

/**
 * Hook para buscar um MediaFile específico
 */
export function useMediaFile(id, options = {}) {
  return useQuery({
    queryKey: mediaLibraryQueryKeys.file(id),
    queryFn: () => MediaLibraryService.getMediaFileById(id),
    enabled: !!id,
    staleTime: 60000,
    ...options,
  });
}

/**
 * Hook para buscar um NFT específico
 */
export function useNFT(id, options = {}) {
  return useQuery({
    queryKey: mediaLibraryQueryKeys.nft(id),
    queryFn: () => MediaLibraryService.getNFTById(id),
    enabled: !!id,
    staleTime: 60000,
    ...options,
  });
}

/**
 * Hook para buscar NFT Cards na biblioteca
 */
export function useNFTCards(options = {}) {
  return useQuery({
    queryKey: [...mediaLibraryQueryKeys.files, 'nft-cards'],
    queryFn: () => MediaLibraryService.getNFTCards(),
    staleTime: 30000,
    ...options,
  });
}

/**
 * Hook para buscar NFTs não importados
 */
export function useUnlinkedNFTs(options = {}) {
  return useQuery({
    queryKey: [...mediaLibraryQueryKeys.nfts, 'unlinked'],
    queryFn: () => MediaLibraryService.getUnlinkedNFTs(),
    staleTime: 30000,
    ...options,
  });
}

/**
 * Hook para estatísticas da biblioteca
 */
export function useLibraryStats(options = {}) {
  return useQuery({
    queryKey: mediaLibraryQueryKeys.stats,
    queryFn: () => MediaLibraryService.getLibraryStats(),
    staleTime: 60000,
    ...options,
  });
}

/**
 * Hook para buscar mídia com dados de NFT resolvidos
 */
export function useMediaWithNFT(mediaFileId, options = {}) {
  return useQuery({
    queryKey: [...mediaLibraryQueryKeys.file(mediaFileId), 'with-nft'],
    queryFn: () => MediaLibraryService.getMediaWithNFTData(mediaFileId),
    enabled: !!mediaFileId,
    staleTime: 60000,
    ...options,
  });
}

/**
 * Hook para upload de arquivos
 */
export function useUploadFile() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (file) => MediaLibraryService.uploadFile(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mediaLibraryQueryKeys.all });
    },
  });
}

/**
 * Hook para importar NFT para biblioteca
 */
export function useImportNFT() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (nft) => MediaLibraryService.importNFTToLibrary(nft),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mediaLibraryQueryKeys.all });
    },
  });
}

/**
 * Hook para deletar arquivo
 */
export function useDeleteMediaFile() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id) => MediaLibraryService.deleteMediaFile(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mediaLibraryQueryKeys.all });
    },
  });
}

/**
 * Hook para atualizar arquivo
 */
export function useUpdateMediaFile() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }) => MediaLibraryService.updateMediaFile(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mediaLibraryQueryKeys.all });
    },
  });
}

/**
 * Hook combinado para facilitar uso geral
 */
export function useMediaLibrary() {
  const queryClient = useQueryClient();
  
  const files = useMediaFiles();
  const nfts = useNFTTokens();
  const stats = useLibraryStats();
  const uploadMutation = useUploadFile();
  const importNFTMutation = useImportNFT();
  const deleteMutation = useDeleteMediaFile();
  const updateMutation = useUpdateMediaFile();
  
  const invalidateAll = () => {
    MediaLibraryService.invalidateCache();
    queryClient.invalidateQueries({ queryKey: mediaLibraryQueryKeys.all });
  };
  
  return {
    // Data
    files: files.data || [],
    nfts: nfts.data || [],
    stats: stats.data || {},
    
    // Loading states
    isLoading: files.isLoading || nfts.isLoading,
    isLoadingStats: stats.isLoading,
    
    // Mutations
    upload: uploadMutation.mutateAsync,
    importNFT: importNFTMutation.mutateAsync,
    deleteFile: deleteMutation.mutateAsync,
    updateFile: updateMutation.mutateAsync,
    
    // Mutation states
    isUploading: uploadMutation.isPending,
    isImporting: importNFTMutation.isPending,
    isDeleting: deleteMutation.isPending,
    
    // Helpers
    invalidateAll,
    refetch: () => {
      files.refetch();
      nfts.refetch();
      stats.refetch();
    },
    
    // Filter helpers
    getImageFiles: () => (files.data || []).filter(f => f.type === 'image'),
    getVideoFiles: () => (files.data || []).filter(f => f.type === 'video'),
    getAudioFiles: () => (files.data || []).filter(f => f.type === 'audio'),
    getNFTCards: () => (files.data || []).filter(f => f.type === 'nft_card' || f.linked_nft_id),
  };
}

export default useMediaLibrary;