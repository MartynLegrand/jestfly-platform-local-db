import React, { useState, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Store, Package, Download, Sparkles, Upload, Plus, Trash2,
  ChevronLeft, ChevronRight, Check, Loader2, DollarSign
} from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { AuditService } from "@/components/services/AuditService";

// Cards para preview
import BasicCard from "@/components/nft-lab/cards/BasicCard";
import HolographicCard from "@/components/nft-lab/cards/HolographicCard";
import PremiumCard from "@/components/nft-lab/cards/PremiumCard";
import TraditionalCard from "@/components/nft-lab/cards/TraditionalCard";
import PassTicket from "@/components/nft-lab/cards/PassTicket";

const CARD_COMPONENTS = {
  basic: BasicCard,
  holographic: HolographicCard,
  premium: PremiumCard,
  traditional: TraditionalCard,
  pass: PassTicket,
};

export default function SendToStoreModal({ 
  cardDesign, 
  isOpen, 
  onClose,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const physicalInputRef = useRef(null);
  
  const cardData = cardDesign?.card_data || {};
  const CardComponent = CARD_COMPONENTS[cardDesign?.template_id] || BasicCard;

  // Form state - pre-fill from card data
  const [productData, setProductData] = useState({
    title: cardData.name || cardDesign?.name || '',
    description: cardData.collection ? `Da coleção ${cardData.collection}` : '',
    price: cardData.price ? parseFloat(cardData.price.replace(/[^0-9.]/g, '')) || '' : '',
    stock: -1, // Unlimited by default
    hasPhysicalProduct: cardData.hasPhysicalProduct || false,
    hasDigitalDownload: false,
    physicalDescription: cardData.productDescription || '',
    physicalImages: cardData.productImages || [],
    downloadUrl: '',
  });
  
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');

  // Reset form when card changes
  React.useEffect(() => {
    if (cardDesign) {
      const data = cardDesign.card_data || {};
      setProductData({
        title: data.name || cardDesign.name || '',
        description: data.collection ? `Da coleção ${data.collection}` : '',
        price: data.price ? parseFloat(data.price.replace(/[^0-9.]/g, '')) || '' : '',
        stock: -1,
        hasPhysicalProduct: data.hasPhysicalProduct || false,
        hasDigitalDownload: false,
        physicalDescription: data.productDescription || '',
        physicalImages: data.productImages || [],
        downloadUrl: '',
      });
    }
  }, [cardDesign]);

  const handleUploadPhysicalImage = async (file) => {
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setProductData(prev => ({
        ...prev,
        physicalImages: [...prev.physicalImages, file_url]
      }));
    } catch (err) {
      toast.error("Erro no upload");
    }
    setUploading(false);
  };

  const removePhysicalImage = (index) => {
    setProductData(prev => ({
      ...prev,
      physicalImages: prev.physicalImages.filter((_, i) => i !== index)
    }));
  };

  const createProductMutation = useMutation({
    mutationFn: async () => {
      // Create StoreItem with correct schema fields
      const storeItemData = {
        name: productData.title,
        description: productData.description,
        price: parseFloat(productData.price) || 0,
        category: 'digital',
        stock: productData.stock === -1 ? 9999 : productData.stock,
        is_available: true,
        is_digital: true,
        image_url: cardDesign.thumbnail_url || cardData.imageUrl || '',
        images: productData.physicalImages.length > 0 ? productData.physicalImages : [],
        tags: ['nft', cardDesign.template_id || 'card', cardData.rarity?.toLowerCase() || 'common'],
        metadata: {
          linked_nft_id: cardDesign.id,
          has_physical: productData.hasPhysicalProduct,
          has_digital: productData.hasDigitalDownload,
          physical_images: productData.physicalImages,
          physical_description: productData.physicalDescription,
          download_url: productData.downloadUrl,
          card_template: cardDesign.template_id,
          card_data: cardData,
        }
      };

      const result = await base44.entities.StoreItem.create(storeItemData);
      
      // Update CardDesign to mark as published
      await base44.entities.CardDesign.update(cardDesign.id, {
        status: 'published',
        linked_product_id: result.id,
        usage_type: 'store_product',
      });

      try {
        await AuditService.logEntityCreate('StoreItem', result.id, storeItemData);
      } catch (e) {
        console.warn('Audit log failed:', e);
      }
      
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-products']);
      queryClient.invalidateQueries(['store-items']);
      queryClient.invalidateQueries(['card-designs']);
      toast.success("NFT enviado para a loja!");
      onSuccess?.();
      onClose();
    },
    onError: (err) => {
      toast.error("Erro ao criar produto: " + err.message);
    }
  });

  if (!cardDesign) return null;

  const rarity = (cardData.rarity || 'common').toLowerCase();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl bg-[#0a0a0f] border-gray-800 p-0 overflow-hidden">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-50 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
        >
          <X className="w-5 h-5 text-white" />
        </button>

        <div className="grid md:grid-cols-2 gap-0 max-h-[90vh] overflow-y-auto">
          {/* Left - Card Preview */}
          <div className="relative bg-gradient-to-br from-purple-900/20 via-black to-blue-900/20 p-6 md:p-8 flex flex-col items-center justify-center min-h-[400px]">
            <div className="mb-4">
              <JBadge variant="info" size="sm">
                <Store className="w-3 h-3 mr-1" />
                Enviar para Loja
              </JBadge>
            </div>
            
            <div className="transform scale-75 md:scale-90">
              <CardComponent {...cardData} />
            </div>

            <div className="mt-6 text-center">
              <h3 className="text-lg font-bold text-white">{cardData.name || cardDesign.name}</h3>
              <p className="text-sm text-gray-400">{cardData.collection || 'Sem coleção'}</p>
              <p className="text-xs text-purple-400 mt-1 capitalize">{rarity}</p>
            </div>
          </div>

          {/* Right - Configuration Form */}
          <div className="p-6 md:p-8 space-y-6 bg-[#111118]">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Store className="w-5 h-5 text-emerald-400" />
                Configurar Produto
              </h2>
              <p className="text-sm text-gray-400 mt-1">Configure como este NFT será vendido na loja</p>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="w-full bg-black/30">
                <TabsTrigger value="basic" className="flex-1">Básico</TabsTrigger>
                <TabsTrigger value="physical" className="flex-1">Físico</TabsTrigger>
                <TabsTrigger value="digital" className="flex-1">Digital</TabsTrigger>
              </TabsList>

              {/* Basic Info */}
              <TabsContent value="basic" className="space-y-4 mt-4">
                <div>
                  <Label className="text-gray-400">Título do Produto</Label>
                  <Input
                    value={productData.title}
                    onChange={(e) => setProductData({ ...productData, title: e.target.value })}
                    placeholder="Nome do produto na loja"
                    className="bg-black/30 border-gray-700 mt-1"
                  />
                </div>

                <div>
                  <Label className="text-gray-400">Descrição</Label>
                  <Textarea
                    value={productData.description}
                    onChange={(e) => setProductData({ ...productData, description: e.target.value })}
                    placeholder="Descrição do produto..."
                    className="bg-black/30 border-gray-700 mt-1"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-gray-400">Preço (JestCoin)</Label>
                    <div className="relative mt-1">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                      <Input
                        type="number"
                        value={productData.price}
                        onChange={(e) => setProductData({ ...productData, price: e.target.value })}
                        placeholder="0"
                        className="bg-black/30 border-gray-700 pl-9"
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="text-gray-400">Estoque</Label>
                    <Input
                      type="number"
                      value={productData.stock === -1 ? '' : productData.stock}
                      onChange={(e) => setProductData({ ...productData, stock: e.target.value ? parseInt(e.target.value) : -1 })}
                      placeholder="Ilimitado"
                      className="bg-black/30 border-gray-700 mt-1"
                    />
                    <p className="text-xs text-gray-500 mt-1">Deixe vazio para ilimitado</p>
                  </div>
                </div>
              </TabsContent>

              {/* Physical Product */}
              <TabsContent value="physical" className="space-y-4 mt-4">
                <div className="flex items-center justify-between p-4 bg-black/30 rounded-xl border border-gray-800">
                  <div>
                    <Label className="text-white">Incluir Produto Físico</Label>
                    <p className="text-xs text-gray-500">NFT + item físico enviado ao comprador</p>
                  </div>
                  <Switch
                    checked={productData.hasPhysicalProduct}
                    onCheckedChange={(v) => setProductData({ ...productData, hasPhysicalProduct: v })}
                  />
                </div>

                {productData.hasPhysicalProduct && (
                  <div className="space-y-4 p-4 bg-black/20 rounded-xl border border-emerald-500/20">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-emerald-400" />
                      <span className="font-medium text-white">Configuração do Produto Físico</span>
                    </div>

                    <div>
                      <Label className="text-gray-400">Descrição do Produto</Label>
                      <Textarea
                        value={productData.physicalDescription}
                        onChange={(e) => setProductData({ ...productData, physicalDescription: e.target.value })}
                        placeholder="Ex: Camiseta premium algodão, tamanhos P-G disponíveis..."
                        className="bg-black/30 border-gray-700 mt-1"
                        rows={2}
                      />
                    </div>

                    <div>
                      <Label className="text-gray-400">Fotos do Produto ({productData.physicalImages.length})</Label>
                      <div className="flex gap-2 flex-wrap mt-2">
                        {productData.physicalImages.map((img, i) => (
                          <div key={i} className="relative group">
                            <img src={img} alt="" className="w-20 h-20 rounded-lg object-cover border border-gray-700" />
                            <button
                              onClick={() => removePhysicalImage(i)}
                              className="absolute -top-2 -right-2 p-1 bg-red-500 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() => physicalInputRef.current?.click()}
                          disabled={uploading}
                          className="w-20 h-20 rounded-lg border-2 border-dashed border-gray-700 flex items-center justify-center text-gray-500 hover:border-emerald-500/50 hover:text-emerald-400 transition-colors"
                        >
                          {uploading ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                          ) : (
                            <Plus className="w-6 h-6" />
                          )}
                        </button>
                        <input
                          ref={physicalInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => e.target.files?.[0] && handleUploadPhysicalImage(e.target.files[0])}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </TabsContent>

              {/* Digital Download */}
              <TabsContent value="digital" className="space-y-4 mt-4">
                <div className="flex items-center justify-between p-4 bg-black/30 rounded-xl border border-gray-800">
                  <div>
                    <Label className="text-white">Incluir Download Digital</Label>
                    <p className="text-xs text-gray-500">Arquivo para download após compra</p>
                  </div>
                  <Switch
                    checked={productData.hasDigitalDownload}
                    onCheckedChange={(v) => setProductData({ ...productData, hasDigitalDownload: v })}
                  />
                </div>

                {productData.hasDigitalDownload && (
                  <div className="space-y-4 p-4 bg-black/20 rounded-xl border border-blue-500/20">
                    <div className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-blue-400" />
                      <span className="font-medium text-white">Arquivo para Download</span>
                    </div>

                    <div>
                      <Label className="text-gray-400">URL do Arquivo</Label>
                      <Input
                        value={productData.downloadUrl}
                        onChange={(e) => setProductData({ ...productData, downloadUrl: e.target.value })}
                        placeholder="https://... ou faça upload"
                        className="bg-black/30 border-gray-700 mt-1"
                      />
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>

            {/* Summary */}
            <div className="p-4 bg-gradient-to-r from-purple-900/30 to-emerald-900/30 rounded-xl border border-purple-500/20">
              <h4 className="font-medium text-white mb-2">Resumo do Produto</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Tipo:</span>
                  <span className="text-white">NFT {productData.hasPhysicalProduct && '+ Físico'} {productData.hasDigitalDownload && '+ Digital'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Preço:</span>
                  <span className="text-emerald-400 font-bold">{productData.price || '0'} JC</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Estoque:</span>
                  <span className="text-white">{productData.stock === -1 ? 'Ilimitado' : productData.stock}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={onClose}>
                Cancelar
              </Button>
              <JButton
                className="flex-1"
                glow
                onClick={() => createProductMutation.mutate()}
                disabled={!productData.title || !productData.price || createProductMutation.isPending}
              >
                {createProductMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Store className="w-4 h-4 mr-2" />
                )}
                Publicar na Loja
              </JButton>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}