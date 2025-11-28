import React, { useState, useMemo } from 'react';
import { Tag, Plus, X, Check, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import GlassCard from "@/components/ui/GlassCard";

/**
 * BulkTagEditor - Editor de tags em lote para múltiplos arquivos
 */
export default function BulkTagEditor({
  open,
  onOpenChange,
  selectedFiles = [],
  allTags = [],
  onApplyTags,
  isLoading = false,
}) {
  const [newTag, setNewTag] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [tagsToRemove, setTagsToRemove] = useState([]);

  // Tags em comum entre os arquivos selecionados
  const commonTags = useMemo(() => {
    if (selectedFiles.length === 0) return [];
    
    const firstFileTags = new Set(selectedFiles[0]?.tags || []);
    return selectedFiles.reduce((common, file) => {
      const fileTags = new Set(file.tags || []);
      return common.filter(tag => fileTags.has(tag));
    }, Array.from(firstFileTags));
  }, [selectedFiles]);

  // Todas as tags únicas dos arquivos selecionados
  const existingTags = useMemo(() => {
    const tags = new Set();
    selectedFiles.forEach(file => {
      (file.tags || []).forEach(tag => tags.add(tag));
    });
    return Array.from(tags);
  }, [selectedFiles]);

  const toggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(prev => prev.filter(t => t !== tag));
    } else {
      setSelectedTags(prev => [...prev, tag]);
      setTagsToRemove(prev => prev.filter(t => t !== tag));
    }
  };

  const toggleRemoveTag = (tag) => {
    if (tagsToRemove.includes(tag)) {
      setTagsToRemove(prev => prev.filter(t => t !== tag));
    } else {
      setTagsToRemove(prev => [...prev, tag]);
      setSelectedTags(prev => prev.filter(t => t !== tag));
    }
  };

  const addNewTag = () => {
    const tag = newTag.trim().toLowerCase();
    if (!tag || selectedTags.includes(tag)) return;
    setSelectedTags(prev => [...prev, tag]);
    setNewTag('');
  };

  const handleApply = async () => {
    await onApplyTags?.({
      addTags: selectedTags,
      removeTags: tagsToRemove,
    });
    setSelectedTags([]);
    setTagsToRemove([]);
    setNewTag('');
    onOpenChange?.(false);
  };

  const suggestedTags = allTags.filter(
    tag => !selectedTags.includes(tag) && !existingTags.includes(tag)
  ).slice(0, 10);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-gray-900 border-gray-800">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Tag className="w-5 h-5 text-purple-400" />
            Editar Tags ({selectedFiles.length} arquivos)
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Adicionar nova tag */}
          <div className="flex gap-2">
            <Input
              placeholder="Nova tag..."
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              className="bg-white/5 border-white/10 text-white"
              onKeyDown={(e) => e.key === 'Enter' && addNewTag()}
            />
            <JButton onClick={addNewTag} disabled={!newTag.trim()}>
              <Plus className="w-4 h-4" />
            </JButton>
          </div>

          {/* Tags a adicionar */}
          {selectedTags.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-gray-500 uppercase">Adicionar tags:</p>
              <div className="flex flex-wrap gap-2">
                {selectedTags.map(tag => (
                  <JBadge
                    key={tag}
                    variant="success"
                    className="cursor-pointer"
                    onClick={() => toggleTag(tag)}
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    {tag}
                    <X className="w-3 h-3 ml-1" />
                  </JBadge>
                ))}
              </div>
            </div>
          )}

          {/* Tags existentes */}
          {existingTags.length > 0 && (
            <GlassCard padding="sm">
              <p className="text-xs text-gray-500 uppercase mb-2">Tags existentes:</p>
              <div className="flex flex-wrap gap-2">
                {existingTags.map(tag => {
                  const isCommon = commonTags.includes(tag);
                  const willRemove = tagsToRemove.includes(tag);
                  
                  return (
                    <JBadge
                      key={tag}
                      variant={willRemove ? "danger" : isCommon ? "info" : "secondary"}
                      className={cn("cursor-pointer", willRemove && "line-through")}
                      onClick={() => toggleRemoveTag(tag)}
                    >
                      {tag}
                      {isCommon && <Check className="w-3 h-3 ml-1" />}
                      {willRemove && <X className="w-3 h-3 ml-1" />}
                    </JBadge>
                  );
                })}
              </div>
              <p className="text-[10px] text-gray-600 mt-2">
                Clique para marcar remoção. Tags com ✓ estão em todos os arquivos.
              </p>
            </GlassCard>
          )}

          {/* Tags sugeridas */}
          {suggestedTags.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-gray-500 uppercase">Sugestões:</p>
              <div className="flex flex-wrap gap-2">
                {suggestedTags.map(tag => (
                  <JBadge
                    key={tag}
                    variant="outline"
                    className="cursor-pointer hover:bg-white/10"
                    onClick={() => toggleTag(tag)}
                  >
                    <Plus className="w-3 h-3 mr-1 opacity-50" />
                    {tag}
                  </JBadge>
                ))}
              </div>
            </div>
          )}

          {/* Resumo */}
          <GlassCard padding="sm" className="border-purple-500/20">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">
                {selectedTags.length > 0 && `+${selectedTags.length} tags`}
                {selectedTags.length > 0 && tagsToRemove.length > 0 && ', '}
                {tagsToRemove.length > 0 && `-${tagsToRemove.length} tags`}
                {selectedTags.length === 0 && tagsToRemove.length === 0 && 'Nenhuma alteração'}
              </span>
              <span className="text-gray-500">
                → {selectedFiles.length} arquivos
              </span>
            </div>
          </GlassCard>
        </div>

        <DialogFooter>
          <JButton variant="ghost" onClick={() => onOpenChange?.(false)}>
            Cancelar
          </JButton>
          <JButton 
            onClick={handleApply} 
            glow 
            disabled={isLoading || (selectedTags.length === 0 && tagsToRemove.length === 0)}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Check className="w-4 h-4 mr-2" />
            )}
            Aplicar Tags
          </JButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}