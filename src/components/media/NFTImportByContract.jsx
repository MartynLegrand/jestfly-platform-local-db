import React, { useState } from 'react';
import { Loader2, Search, Sparkles, AlertCircle, Check, ExternalLink } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import JButton from "@/components/ui/JButton";
import GlassCard from "@/components/ui/GlassCard";
import JBadge from "@/components/ui/JBadge";
import { base44 } from "@/api/base44Client";

/**
 * NFTImportByContract - Importa NFT via contrato e token ID
 */
export default function NFTImportByContract({
  open,
  onOpenChange,
  onImport,
}) {
  const [contractAddress, setContractAddress] = useState('');
  const [tokenId, setTokenId] = useState('');
  const [network, setNetwork] = useState('ethereum');
  const [isSearching, setIsSearching] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [nftData, setNftData] = useState(null);
  const [error, setError] = useState('');

  const networks = [
    { value: 'ethereum', label: 'Ethereum', icon: '⟠' },
    { value: 'polygon', label: 'Polygon', icon: '⬡' },
    { value: 'arbitrum', label: 'Arbitrum', icon: '🔵' },
    { value: 'base', label: 'Base', icon: '🔷' },
  ];

  const resetState = () => {
    setContractAddress('');
    setTokenId('');
    setNftData(null);
    setError('');
    setImportProgress(0);
  };

  const handleSearch = async () => {
    if (!contractAddress || !tokenId) {
      setError('Preencha o endereço do contrato e o Token ID');
      return;
    }

    setIsSearching(true);
    setError('');
    setNftData(null);

    try {
      // Use LLM to fetch NFT metadata from blockchain/IPFS
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Fetch NFT metadata for:
          Network: ${network}
          Contract: ${contractAddress}
          Token ID: ${tokenId}
          
          Return the NFT metadata including name, description, image URL (resolve IPFS to gateway URL if needed), 
          and any attributes/traits. If the NFT doesn't exist or can't be found, indicate that.
          
          For IPFS URLs, convert them to use gateway.ipfs.io or cloudflare-ipfs.com`,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            found: { type: "boolean" },
            name: { type: "string" },
            description: { type: "string" },
            image_url: { type: "string" },
            collection_name: { type: "string" },
            attributes: { 
              type: "array",
              items: {
                type: "object",
                properties: {
                  trait_type: { type: "string" },
                  value: { type: "string" }
                }
              }
            },
            external_url: { type: "string" },
            error_message: { type: "string" }
          }
        }
      });

      if (!result.found) {
        setError(result.error_message || 'NFT não encontrado. Verifique o endereço e token ID.');
        return;
      }

      setNftData({
        ...result,
        contract: contractAddress,
        token_id: tokenId,
        network,
      });
    } catch (err) {
      console.error('Erro ao buscar NFT:', err);
      setError('Erro ao buscar dados do NFT. Tente novamente.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleImport = async () => {
    if (!nftData) return;

    setIsImporting(true);
    setImportProgress(10);

    try {
      // Step 1: Fetch image
      setImportProgress(30);
      
      // Step 2: Create media file entry
      setImportProgress(60);
      
      const mediaFile = await base44.entities.MediaFile.create({
        name: nftData.name || `NFT #${tokenId}`,
        type: 'nft_card',
        url: nftData.image_url,
        source: 'blockchain_import',
        nft_config: {
          contract: nftData.contract,
          token_id: nftData.token_id,
          network: nftData.network,
          collection: nftData.collection_name,
          attributes: nftData.attributes,
          rarity: detectRarity(nftData.attributes),
          interactive: true,
        },
        thumbnail_url: nftData.image_url,
        tags: ['nft', 'imported', nftData.network, nftData.collection_name].filter(Boolean),
      });

      setImportProgress(100);
      
      toast.success('NFT importado com sucesso!');
      onImport?.(mediaFile);
      
      setTimeout(() => {
        resetState();
        onOpenChange?.(false);
      }, 500);
    } catch (err) {
      console.error('Erro ao importar NFT:', err);
      toast.error('Erro ao importar NFT');
      setError('Falha ao importar. Tente novamente.');
    } finally {
      setIsImporting(false);
    }
  };

  const detectRarity = (attributes) => {
    if (!attributes || attributes.length === 0) return 'common';
    
    const rarityAttr = attributes.find(a => 
      a.trait_type?.toLowerCase() === 'rarity' || 
      a.trait_type?.toLowerCase() === 'tier'
    );
    
    if (rarityAttr) {
      const value = rarityAttr.value.toLowerCase();
      if (value.includes('legendary') || value.includes('mythic')) return 'legendary';
      if (value.includes('epic')) return 'epic';
      if (value.includes('rare')) return 'rare';
      if (value.includes('uncommon')) return 'uncommon';
    }
    
    return 'common';
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetState(); onOpenChange?.(v); }}>
      <DialogContent className="max-w-lg bg-gray-900 border-gray-800">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400" />
            Importar NFT via Blockchain
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Network selector */}
          <div className="space-y-2">
            <Label className="text-gray-400">Rede</Label>
            <Select value={network} onValueChange={setNetwork}>
              <SelectTrigger className="bg-white/5 border-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-gray-800">
                {networks.map(n => (
                  <SelectItem key={n.value} value={n.value}>
                    <span className="flex items-center gap-2">
                      <span>{n.icon}</span>
                      <span>{n.label}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Contract address */}
          <div className="space-y-2">
            <Label className="text-gray-400">Endereço do Contrato</Label>
            <Input
              placeholder="0x..."
              value={contractAddress}
              onChange={(e) => setContractAddress(e.target.value)}
              className="bg-white/5 border-white/10 text-white font-mono text-sm"
            />
          </div>

          {/* Token ID */}
          <div className="space-y-2">
            <Label className="text-gray-400">Token ID</Label>
            <Input
              placeholder="1234"
              value={tokenId}
              onChange={(e) => setTokenId(e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>

          {/* Search button */}
          <JButton 
            onClick={handleSearch} 
            disabled={isSearching || !contractAddress || !tokenId}
            className="w-full"
          >
            {isSearching ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Search className="w-4 h-4 mr-2" />
            )}
            Buscar NFT
          </JButton>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 p-3 rounded-lg">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* NFT Preview */}
          {nftData && (
            <GlassCard padding="default" className="border-purple-500/20">
              <div className="flex gap-4">
                <div className="w-24 h-24 rounded-lg overflow-hidden bg-white/5 shrink-0">
                  {nftData.image_url ? (
                    <img 
                      src={nftData.image_url} 
                      alt={nftData.name} 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Sparkles className="w-8 h-8 text-gray-500" />
                    </div>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-white truncate">{nftData.name}</h4>
                  <p className="text-sm text-gray-400 truncate">{nftData.collection_name}</p>
                  
                  <div className="flex items-center gap-2 mt-2">
                    <JBadge variant="info" size="sm">
                      {networks.find(n => n.value === network)?.icon} {network}
                    </JBadge>
                    <JBadge variant="outline" size="sm">
                      #{tokenId}
                    </JBadge>
                  </div>
                  
                  {nftData.attributes && nftData.attributes.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {nftData.attributes.slice(0, 3).map((attr, i) => (
                        <JBadge key={i} variant="secondary" size="sm">
                          {attr.trait_type}: {attr.value}
                        </JBadge>
                      ))}
                      {nftData.attributes.length > 3 && (
                        <JBadge variant="secondary" size="sm">
                          +{nftData.attributes.length - 3}
                        </JBadge>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {nftData.description && (
                <p className="text-xs text-gray-500 mt-3 line-clamp-2">{nftData.description}</p>
              )}

              {nftData.external_url && (
                <a 
                  href={nftData.external_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs text-purple-400 hover:underline mt-2"
                >
                  <ExternalLink className="w-3 h-3" />
                  Ver no marketplace
                </a>
              )}
            </GlassCard>
          )}

          {/* Import progress */}
          {isImporting && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-400">Importando...</span>
                <span className="text-purple-400">{importProgress}%</span>
              </div>
              <Progress value={importProgress} className="h-2" />
            </div>
          )}
        </div>

        <DialogFooter>
          <JButton variant="ghost" onClick={() => onOpenChange?.(false)}>
            Cancelar
          </JButton>
          <JButton 
            onClick={handleImport} 
            glow 
            disabled={!nftData || isImporting}
          >
            {isImporting ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Check className="w-4 h-4 mr-2" />
            )}
            Importar NFT
          </JButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}