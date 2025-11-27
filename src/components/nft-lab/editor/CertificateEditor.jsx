import React from 'react';
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { 
  Award, ShoppingBag, Image as ImageIcon, 
  Plus, X, DollarSign, Hash
} from 'lucide-react';
import JCard, { JCardContent, JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import ColorPicker from './ColorPicker';

const CertificateEditor = ({ certificate, onChange }) => {
  const handleChange = (key, value) => {
    onChange?.({ ...certificate, [key]: value });
  };

  const handleProductImageAdd = () => {
    const currentImages = certificate?.productImages || [];
    handleChange('productImages', [...currentImages, '']);
  };

  const handleProductImageChange = (index, value) => {
    const currentImages = [...(certificate?.productImages || [])];
    currentImages[index] = value;
    handleChange('productImages', currentImages);
  };

  const handleProductImageRemove = (index) => {
    const currentImages = [...(certificate?.productImages || [])];
    currentImages.splice(index, 1);
    handleChange('productImages', currentImages);
  };

  return (
    <div className="space-y-4">
      {/* Card Purpose */}
      <JCard className="p-4">
        <Label className="text-xs text-textSecondary mb-3 block">Finalidade do Card</Label>
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: "nft", label: "NFT Digital", icon: Award, desc: "Colecionável digital" },
            { id: "product", label: "NFT + Produto", icon: ShoppingBag, desc: "Vinculado a produto físico" },
            { id: "banner", label: "Banner", icon: ImageIcon, desc: "Imagem para plataforma" },
            { id: "generic", label: "Card Genérico", icon: Hash, desc: "Uso geral" },
          ].map((purpose) => {
            const Icon = purpose.icon;
            return (
              <button
                key={purpose.id}
                onClick={() => handleChange('purpose', purpose.id)}
                className={cn(
                  "flex flex-col items-start gap-1 p-3 rounded-lg border text-left transition-all",
                  certificate?.purpose === purpose.id
                    ? "border-primary bg-primary/10"
                    : "border-borderSubtle bg-surface hover:border-primary/50"
                )}
              >
                <div className="flex items-center gap-2">
                  <Icon className={cn(
                    "w-4 h-4",
                    certificate?.purpose === purpose.id ? "text-primary" : "text-textSecondary"
                  )} />
                  <span className={cn(
                    "text-xs font-medium",
                    certificate?.purpose === purpose.id ? "text-primary" : "text-textPrimary"
                  )}>
                    {purpose.label}
                  </span>
                </div>
                <span className="text-[10px] text-textSecondary">{purpose.desc}</span>
              </button>
            );
          })}
        </div>
      </JCard>

      {/* Certificate Info */}
      <JCard className="p-4">
        <JCardHeader className="p-0 mb-4">
          <JCardTitle className="text-sm flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            Certificado
          </JCardTitle>
        </JCardHeader>

        <div className="space-y-3">
          <div>
            <Label className="text-xs">Nome do Owner</Label>
            <Input
              value={certificate?.ownerName || ""}
              onChange={(e) => handleChange('ownerName', e.target.value)}
              placeholder="Nome do proprietário"
              className="mt-1 h-8 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">ID do NFT</Label>
              <Input
                value={certificate?.nftId || ""}
                onChange={(e) => handleChange('nftId', e.target.value)}
                placeholder="#0001"
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Edição</Label>
              <Input
                value={certificate?.edition || ""}
                onChange={(e) => handleChange('edition', e.target.value)}
                placeholder="1 of 100"
                className="mt-1 h-8 text-xs"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs">Coleção</Label>
            <Input
              value={certificate?.collection || ""}
              onChange={(e) => handleChange('collection', e.target.value)}
              placeholder="Premium Collection"
              className="mt-1 h-8 text-xs"
            />
          </div>

          <div>
            <Label className="text-xs">Data de Emissão</Label>
            <Input
              type="date"
              value={certificate?.issueDate || ""}
              onChange={(e) => handleChange('issueDate', e.target.value)}
              className="mt-1 h-8 text-xs"
            />
          </div>

          <div>
            <Label className="text-xs">Assinatura (texto ou URL de imagem)</Label>
            <Input
              value={certificate?.signature || ""}
              onChange={(e) => handleChange('signature', e.target.value)}
              placeholder="Assinatura digital"
              className="mt-1 h-8 text-xs"
            />
          </div>

          <Select
            value={certificate?.rarity || "rare"}
            onValueChange={(v) => handleChange('rarity', v)}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Raridade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="common">Comum</SelectItem>
              <SelectItem value="uncommon">Incomum</SelectItem>
              <SelectItem value="rare">Raro</SelectItem>
              <SelectItem value="epic">Épico</SelectItem>
              <SelectItem value="legendary">Lendário</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </JCard>

      {/* Product Info (if purpose is product) */}
      {certificate?.purpose === "product" && (
        <JCard className="p-4">
          <JCardHeader className="p-0 mb-4">
            <JCardTitle className="text-sm flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-emerald-500" />
              Produto Físico
            </JCardTitle>
          </JCardHeader>

          <div className="space-y-3">
            <div>
              <Label className="text-xs">Nome do Produto</Label>
              <Input
                value={certificate?.productName || ""}
                onChange={(e) => handleChange('productName', e.target.value)}
                placeholder="Nome do produto"
                className="mt-1 h-8 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs">Descrição</Label>
              <Textarea
                value={certificate?.productDescription || ""}
                onChange={(e) => handleChange('productDescription', e.target.value)}
                placeholder="Sobre o produto..."
                className="mt-1 text-xs"
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Preço (JestCoin)</Label>
                <div className="relative mt-1">
                  <DollarSign className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-textSecondary" />
                  <Input
                    type="number"
                    step="0.0001"
                    value={certificate?.productPrice || ""}
                    onChange={(e) => handleChange('productPrice', parseFloat(e.target.value))}
                    placeholder="0.00"
                    className="h-8 text-xs pl-6"
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs">Estoque</Label>
                <Input
                  type="number"
                  value={certificate?.productStock || ""}
                  onChange={(e) => handleChange('productStock', parseInt(e.target.value))}
                  placeholder="Ilimitado"
                  className="mt-1 h-8 text-xs"
                />
              </div>
            </div>

            {/* Product Images */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs">Fotos do Produto</Label>
                <JButton variant="ghost" size="sm" onClick={handleProductImageAdd} className="h-6 px-2">
                  <Plus className="w-3 h-3 mr-1" />
                  Adicionar
                </JButton>
              </div>
              
              <div className="space-y-2">
                {(certificate?.productImages || []).map((img, idx) => (
                  <div key={idx} className="flex gap-2">
                    <Input
                      value={img}
                      onChange={(e) => handleProductImageChange(idx, e.target.value)}
                      placeholder="URL da imagem"
                      className="h-8 text-xs"
                    />
                    <button
                      onClick={() => handleProductImageRemove(idx)}
                      className="p-2 text-red-400 hover:bg-red-500/10 rounded"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div>
                <Label className="text-xs block">Botão Comprar</Label>
                <p className="text-[10px] text-textSecondary">Exibir botão de checkout</p>
              </div>
              <Switch
                checked={certificate?.showBuyButton !== false}
                onCheckedChange={(v) => handleChange('showBuyButton', v)}
              />
            </div>
          </div>
        </JCard>
      )}

      {/* Metadata */}
      <JCard className="p-4">
        <div className="flex items-center justify-between mb-4">
          <Label className="text-xs">Metadados Adicionais</Label>
          <Switch
            checked={certificate?.showMetadata || false}
            onCheckedChange={(v) => handleChange('showMetadata', v)}
          />
        </div>

        {certificate?.showMetadata && (
          <Textarea
            value={certificate?.metadata || ""}
            onChange={(e) => handleChange('metadata', e.target.value)}
            placeholder='{"blockchain": "ethereum", "contract": "0x..."}'
            className="text-xs font-mono"
            rows={3}
          />
        )}
      </JCard>
    </div>
  );
};

export default CertificateEditor;