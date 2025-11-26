import React, { useState, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Download, Upload, FileJson, Check, Copy, AlertCircle, Loader2 } from "lucide-react";
import JButton from "@/components/ui/JButton";
import JCard from "@/components/ui/JCard";
import { toast } from "sonner";

// Template base para download
const BASE_TEMPLATE = {
  name: "Meu Template Customizado",
  description: "Descrição do template",
  category: "standard",
  template_config: {
    layout: "portrait",
    background: {
      type: "gradient",
      colors: ["#1a1a2e", "#16213e"],
      direction: "to-br"
    },
    border: {
      width: 2,
      radius: 16,
      color: "rgba(255, 255, 255, 0.1)"
    },
    titleStyle: {
      fontSize: "1.25rem",
      fontWeight: "bold",
      color: "#ffffff",
      textAlign: "center"
    },
    imageStyle: {
      aspectRatio: "1/1",
      objectFit: "cover",
      borderRadius: 8
    },
    attributesStyle: {
      display: "flex",
      gap: 4,
      backgroundColor: "rgba(255, 255, 255, 0.1)",
      padding: 4,
      borderRadius: 9999
    },
    footerStyle: {
      backgroundColor: "rgba(0, 0, 0, 0.4)",
      padding: 16
    },
    effects: ["glow", "holographic"]
  }
};

const INSTRUCTIONS = `
## Como Criar um Template de Card NFT

### Estrutura do JSON

\`\`\`json
{
  "name": "Nome do Template",
  "description": "Descrição",
  "category": "standard | premium | holographic | certificate | ticket | membership",
  "template_config": {
    "layout": "portrait | landscape | square",
    "background": { ... },
    "border": { ... },
    "titleStyle": { ... },
    "imageStyle": { ... },
    "attributesStyle": { ... },
    "footerStyle": { ... },
    "effects": ["glow", "holographic", "animated"]
  }
}
\`\`\`

### Campos Obrigatórios
- **name**: Nome identificador do template
- **template_config**: Objeto com as configurações visuais

### Categorias Disponíveis
- **standard**: Cards básicos
- **premium**: Cards com efeitos especiais
- **holographic**: Cards com efeito holográfico
- **certificate**: Certificados de autenticidade
- **ticket**: Ingressos e passes
- **membership**: Cards de membro

### Efeitos Disponíveis
- **glow**: Brilho externo baseado na raridade
- **holographic**: Overlay brilhante
- **animated**: Animações suaves

### Dicas
1. Use cores em formato hex (#FFFFFF) ou rgba
2. Tamanhos em rem ou px
3. Teste localmente antes de fazer upload
`;

export default function TemplateUploadModal({ open, onOpenChange }) {
  const [activeTab, setActiveTab] = useState('download');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [parsedTemplate, setParsedTemplate] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (templateData) => {
      return await base44.entities.NFTCardTemplate.create({
        ...templateData,
        is_active: true,
        created_by_admin: false,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['nft-templates']);
      toast.success('Template importado com sucesso!');
      onOpenChange(false);
      resetState();
    },
    onError: (err) => {
      toast.error('Erro ao importar template');
    }
  });

  const resetState = () => {
    setUploadedFile(null);
    setParsedTemplate(null);
    setError(null);
  };

  const handleDownloadBase = () => {
    const blob = new Blob([JSON.stringify(BASE_TEMPLATE, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nft-card-template.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Template base baixado!');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploadedFile(file);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result);
        
        // Validação básica
        if (!json.name) {
          throw new Error('Campo "name" é obrigatório');
        }
        if (!json.template_config) {
          throw new Error('Campo "template_config" é obrigatório');
        }
        
        setParsedTemplate(json);
      } catch (err) {
        setError(err.message || 'Erro ao parsear JSON');
        setParsedTemplate(null);
      }
    };
    reader.readAsText(file);
  };

  const handleUpload = () => {
    if (!parsedTemplate) return;
    uploadMutation.mutate(parsedTemplate);
  };

  const copyInstructions = () => {
    navigator.clipboard.writeText(INSTRUCTIONS);
    toast.success('Instruções copiadas!');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-surface border-borderSubtle">
        <DialogHeader>
          <DialogTitle className="text-textPrimary flex items-center gap-2">
            <FileJson className="h-5 w-5 text-primary" />
            Gerenciar Templates de Cards
          </DialogTitle>
          <DialogDescription className="text-textSecondary">
            Baixe o modelo base, customize e faça upload do seu template
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
          <TabsList className="bg-backgroundAlt border border-borderSubtle w-full">
            <TabsTrigger value="download" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Download className="h-4 w-4 mr-2" />
              Baixar Modelo
            </TabsTrigger>
            <TabsTrigger value="instructions" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-white">
              Instruções
            </TabsTrigger>
            <TabsTrigger value="upload" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-white">
              <Upload className="h-4 w-4 mr-2" />
              Upload
            </TabsTrigger>
          </TabsList>

          <TabsContent value="download" className="mt-4">
            <JCard className="p-6 text-center">
              <FileJson className="h-16 w-16 mx-auto mb-4 text-primary/50" />
              <h3 className="text-lg font-semibold text-textPrimary mb-2">
                Template Base JSON
              </h3>
              <p className="text-textSecondary text-sm mb-6">
                Baixe o arquivo JSON base para criar seu próprio design de card NFT.
                Edite os valores e faça upload quando estiver pronto.
              </p>
              <JButton onClick={handleDownloadBase}>
                <Download className="h-4 w-4 mr-2" />
                Baixar nft-card-template.json
              </JButton>
            </JCard>

            {/* Preview do JSON */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-textSecondary">Preview do JSON:</span>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(JSON.stringify(BASE_TEMPLATE, null, 2));
                    toast.success('JSON copiado!');
                  }}
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  <Copy className="h-3 w-3" /> Copiar
                </button>
              </div>
              <pre className="p-4 rounded-lg bg-backgroundAlt border border-borderSubtle overflow-x-auto text-xs text-textSecondary max-h-60">
                {JSON.stringify(BASE_TEMPLATE, null, 2)}
              </pre>
            </div>
          </TabsContent>

          <TabsContent value="instructions" className="mt-4">
            <JCard className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-textPrimary">Como Criar Templates</h3>
                <JButton variant="ghost" size="sm" onClick={copyInstructions}>
                  <Copy className="h-4 w-4 mr-1" /> Copiar
                </JButton>
              </div>
              <div className="prose prose-sm prose-invert max-w-none">
                <pre className="p-4 rounded-lg bg-backgroundAlt border border-borderSubtle overflow-auto text-xs text-textSecondary whitespace-pre-wrap max-h-96">
                  {INSTRUCTIONS}
                </pre>
              </div>
            </JCard>
          </TabsContent>

          <TabsContent value="upload" className="mt-4">
            <JCard className="p-6">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="hidden"
              />

              {!uploadedFile ? (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-borderSubtle rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                >
                  <Upload className="h-12 w-12 mx-auto mb-4 text-textSecondary" />
                  <p className="text-textPrimary font-medium">
                    Clique para selecionar arquivo
                  </p>
                  <p className="text-sm text-textSecondary mt-1">
                    Apenas arquivos .json
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-backgroundAlt">
                    <FileJson className="h-8 w-8 text-primary" />
                    <div className="flex-1">
                      <p className="text-textPrimary font-medium">{uploadedFile.name}</p>
                      <p className="text-xs text-textSecondary">
                        {(uploadedFile.size / 1024).toFixed(2)} KB
                      </p>
                    </div>
                    <button 
                      onClick={resetState}
                      className="text-textSecondary hover:text-red-400"
                    >
                      ×
                    </button>
                  </div>

                  {error && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 text-red-400">
                      <AlertCircle className="h-5 w-5" />
                      <span className="text-sm">{error}</span>
                    </div>
                  )}

                  {parsedTemplate && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 text-emerald-400">
                        <Check className="h-5 w-5" />
                        <span className="text-sm">JSON válido!</span>
                      </div>

                      <div className="p-4 rounded-lg bg-backgroundAlt">
                        <h4 className="font-medium text-textPrimary mb-2">
                          {parsedTemplate.name}
                        </h4>
                        <p className="text-sm text-textSecondary mb-2">
                          {parsedTemplate.description || 'Sem descrição'}
                        </p>
                        <div className="flex gap-2">
                          <span className="px-2 py-1 rounded bg-primary/20 text-primary text-xs">
                            {parsedTemplate.category || 'standard'}
                          </span>
                          <span className="px-2 py-1 rounded bg-surface text-textSecondary text-xs">
                            {parsedTemplate.template_config?.layout || 'portrait'}
                          </span>
                        </div>
                      </div>

                      <JButton 
                        className="w-full" 
                        onClick={handleUpload}
                        disabled={uploadMutation.isPending}
                      >
                        {uploadMutation.isPending ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4 mr-2" />
                        )}
                        Importar Template
                      </JButton>
                    </div>
                  )}
                </div>
              )}
            </JCard>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}