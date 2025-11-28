/**
 * MediaLibraryService
 * Serviço centralizado para acesso à biblioteca de mídia e NFTs
 * Use este serviço em qualquer lugar da plataforma para buscar mídia
 */

import { base44 } from "@/api/base44Client";

class MediaLibraryServiceClass {
  
  // Cache simples para evitar requisições repetidas
  _cache = {
    mediaFiles: null,
    nftTokens: null,
    cardDesigns: null,
    lastFetch: null,
  };
  
  _cacheTimeout = 60000; // 1 minuto

  /**
   * Verifica se o cache está válido
   */
  _isCacheValid() {
    if (!this._cache.lastFetch) return false;
    return Date.now() - this._cache.lastFetch < this._cacheTimeout;
  }

  /**
   * Invalida o cache manualmente
   */
  invalidateCache() {
    this._cache = {
      mediaFiles: null,
      nftTokens: null,
      cardDesigns: null,
      lastFetch: null,
    };
  }

  /**
   * Busca todos os arquivos de mídia
   */
  async getMediaFiles(forceRefresh = false) {
    if (!forceRefresh && this._isCacheValid() && this._cache.mediaFiles) {
      return this._cache.mediaFiles;
    }
    
    try {
      const files = await base44.entities.MediaFile.list('-created_date', 500);
      this._cache.mediaFiles = files;
      this._cache.lastFetch = Date.now();
      return files;
    } catch (error) {
      console.error('Erro ao buscar MediaFiles:', error);
      return [];
    }
  }

  /**
   * Busca todos os JestTokens (NFTs)
   */
  async getNFTTokens(forceRefresh = false) {
    if (!forceRefresh && this._isCacheValid() && this._cache.nftTokens) {
      return this._cache.nftTokens;
    }
    
    try {
      const tokens = await base44.entities.JestToken.list('-created_date', 500);
      this._cache.nftTokens = tokens;
      this._cache.lastFetch = Date.now();
      return tokens;
    } catch (error) {
      console.error('Erro ao buscar JestTokens:', error);
      return [];
    }
  }

  /**
   * Busca todos os CardDesigns (publicados e rascunhos)
   */
  async getCardDesigns(forceRefresh = false) {
    if (!forceRefresh && this._isCacheValid() && this._cache.cardDesigns) {
      return this._cache.cardDesigns;
    }
    
    try {
      // Busca todos os designs (draft e published) para importação
      const designs = await base44.entities.CardDesign.list('-created_date', 100);
      this._cache.cardDesigns = designs;
      this._cache.lastFetch = Date.now();
      return designs;
    } catch (error) {
      console.error('Erro ao buscar CardDesigns:', error);
      return [];
    }
  }

  /**
   * Busca um MediaFile específico por ID
   */
  async getMediaFileById(id) {
    if (!id) return null;
    
    try {
      const files = await base44.entities.MediaFile.filter({ id });
      return files[0] || null;
    } catch (error) {
      console.error('Erro ao buscar MediaFile por ID:', error);
      return null;
    }
  }

  /**
   * Busca um JestToken específico por ID
   */
  async getNFTById(id) {
    if (!id) return null;
    
    try {
      const tokens = await base44.entities.JestToken.filter({ id });
      return tokens[0] || null;
    } catch (error) {
      console.error('Erro ao buscar JestToken por ID:', error);
      return null;
    }
  }

  /**
   * Busca arquivos de mídia por tipo
   */
  async getMediaByType(type) {
    const files = await this.getMediaFiles();
    if (type === 'nft') {
      return files.filter(f => f.type === 'nft_card' || f.linked_nft_id);
    }
    return files.filter(f => f.type === type);
  }

  /**
   * Busca NFT Cards na biblioteca (arquivos com link para NFT)
   */
  async getNFTCards() {
    const files = await this.getMediaFiles();
    return files.filter(f => f.type === 'nft_card' || f.linked_nft_id);
  }

  /**
   * Importa um CardDesign do NFT Lab para a biblioteca de mídia
   */
  async importNFTToLibrary(nft) {
    if (!nft || !nft.id) throw new Error('Design inválido');
    
    try {
      const result = await base44.entities.MediaFile.create({
        name: nft.name,
        type: 'nft_card',
        url: nft.image_url,
        source: 'nft_generator',
        linked_card_design_id: nft.id,
        nft_config: {
          rarity: nft.rarity,
          template_id: nft.template_id,
          card_data: nft.card_data,
          interactive: true,
          effects: { enabled: true },
        },
        thumbnail_url: nft.image_url,
        tags: ['nft', nft.rarity, nft.template_id].filter(Boolean),
      });
      
      this.invalidateCache();
      return result;
    } catch (error) {
      console.error('Erro ao importar design:', error);
      throw error;
    }
  }

  /**
   * Busca CardDesigns do NFT Lab que ainda não foram importados para a biblioteca
   */
  async getUnlinkedNFTs() {
    const [mediaFiles, cardDesigns] = await Promise.all([
      this.getMediaFiles(true), // Força refresh para ter dados atualizados
      this.getCardDesigns(true),
    ]);
    
    const linkedIds = new Set(
      mediaFiles
        .filter(m => m.linked_card_design_id)
        .map(m => m.linked_card_design_id)
    );
    
    // Retorna CardDesigns formatados para compatibilidade
    // Filtra apenas os que ainda não foram importados
    const unlinked = cardDesigns.filter(design => !linkedIds.has(design.id));
    
    return unlinked.map(design => ({
      id: design.id,
      name: design.name || 'Design sem nome',
      // CardDesigns não têm imagem própria - são renderizados como componentes
      // Usar thumbnail_url se existir, senão null
      image_url: design.thumbnail_url || null,
      rarity: design.card_data?.rarity || 'common',
      token_type: design.template_id,
      card_data: design.card_data,
      template_id: design.template_id,
      status: design.status,
      // Flag para indicar que é um design renderizável
      is_card_design: true,
    }));
  }

  /**
   * Busca mídia com dados de NFT resolvidos
   */
  async getMediaWithNFTData(mediaFileId) {
    const mediaFile = await this.getMediaFileById(mediaFileId);
    if (!mediaFile) return null;
    
    let nftData = null;
    if (mediaFile.linked_nft_id) {
      nftData = await this.getNFTById(mediaFile.linked_nft_id);
    }
    
    return {
      ...mediaFile,
      nft: nftData,
    };
  }

  /**
   * Upload de arquivo para biblioteca
   */
  async uploadFile(file) {
    if (!file) throw new Error('Arquivo inválido');
    
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      
      const fileType = file.type.startsWith('image/') ? 'image' 
        : file.type.startsWith('video/') ? 'video' 
        : file.type.startsWith('audio/') ? 'audio' 
        : 'document';
      
      const result = await base44.entities.MediaFile.create({ 
        name: file.name, 
        type: fileType, 
        url: file_url, 
        size: `${(file.size / 1024 / 1024).toFixed(1)} MB`, 
        size_bytes: file.size, 
        mime_type: file.type,
        source: 'upload'
      });
      
      this.invalidateCache();
      return result;
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      throw error;
    }
  }

  /**
   * Deleta arquivo da biblioteca
   */
  async deleteMediaFile(id) {
    if (!id) throw new Error('ID inválido');
    
    try {
      await base44.entities.MediaFile.delete(id);
      this.invalidateCache();
      return true;
    } catch (error) {
      console.error('Erro ao deletar arquivo:', error);
      throw error;
    }
  }

  /**
   * Atualiza arquivo da biblioteca
   */
  async updateMediaFile(id, data) {
    if (!id) throw new Error('ID inválido');
    
    try {
      await base44.entities.MediaFile.update(id, data);
      this.invalidateCache();
      return true;
    } catch (error) {
      console.error('Erro ao atualizar arquivo:', error);
      throw error;
    }
  }

  /**
   * Estatísticas da biblioteca
   */
  async getLibraryStats() {
    const files = await this.getMediaFiles();
    
    const stats = {
      total: files.length,
      images: files.filter(m => m.type === 'image').length,
      videos: files.filter(m => m.type === 'video').length,
      audios: files.filter(m => m.type === 'audio').length,
      documents: files.filter(m => m.type === 'document').length,
      nftCards: files.filter(m => m.type === 'nft_card' || m.linked_nft_id).length,
      totalSizeBytes: files.reduce((sum, m) => sum + (m.size_bytes || 0), 0),
    };
    
    stats.totalSizeDisplay = stats.totalSizeBytes > 1024 * 1024 * 1024 
      ? `${(stats.totalSizeBytes / 1024 / 1024 / 1024).toFixed(2)} GB` 
      : `${(stats.totalSizeBytes / 1024 / 1024).toFixed(1)} MB`;
    
    return stats;
  }
}

// Singleton
export const MediaLibraryService = new MediaLibraryServiceClass();

// Hooks para React Query
export const mediaLibraryQueryKeys = {
  all: ['media-library'],
  files: ['media-library', 'files'],
  nfts: ['media-library', 'nfts'],
  designs: ['media-library', 'designs'],
  file: (id) => ['media-library', 'file', id],
  nft: (id) => ['media-library', 'nft', id],
  stats: ['media-library', 'stats'],
};

export default MediaLibraryService;