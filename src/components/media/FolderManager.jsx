import React, { useState } from 'react';
import { FolderPlus, Folder, ChevronRight, ChevronDown, MoreHorizontal, Pencil, Trash2, FolderOpen } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";
import GlassCard from "@/components/ui/GlassCard";

/**
 * FolderManager - Gerencia hierarquia de pastas na biblioteca de mídia
 */
export default function FolderManager({ 
  folders = [], 
  currentFolder = 'root',
  onFolderSelect,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
}) {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showRenameDialog, setShowRenameDialog] = useState(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [expandedFolders, setExpandedFolders] = useState(['root']);

  // Constrói árvore de pastas a partir de paths
  const buildFolderTree = (folderList) => {
    const tree = { root: { children: {}, path: 'root' } };
    
    folderList.forEach(folder => {
      if (folder === 'root') return;
      const parts = folder.split('/');
      let current = tree.root;
      let currentPath = '';
      
      parts.forEach((part, index) => {
        currentPath = currentPath ? `${currentPath}/${part}` : part;
        if (!current.children[part]) {
          current.children[part] = { children: {}, path: currentPath, name: part };
        }
        current = current.children[part];
      });
    });
    
    return tree;
  };

  const folderTree = buildFolderTree(folders);

  const toggleExpand = (path) => {
    setExpandedFolders(prev => 
      prev.includes(path) ? prev.filter(p => p !== path) : [...prev, path]
    );
  };

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) return;
    const parentPath = currentFolder === 'root' ? '' : currentFolder;
    const newPath = parentPath ? `${parentPath}/${newFolderName.trim()}` : newFolderName.trim();
    onCreateFolder?.(newPath);
    setNewFolderName('');
    setShowCreateDialog(false);
  };

  const handleRenameFolder = () => {
    if (!newFolderName.trim() || !showRenameDialog) return;
    onRenameFolder?.(showRenameDialog, newFolderName.trim());
    setNewFolderName('');
    setShowRenameDialog(null);
  };

  const renderFolder = (folder, depth = 0) => {
    const isExpanded = expandedFolders.includes(folder.path);
    const isSelected = currentFolder === folder.path;
    const hasChildren = Object.keys(folder.children).length > 0;

    return (
      <div key={folder.path}>
        <div
          className={cn(
            "flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-colors group",
            isSelected ? "bg-purple-500/20 text-purple-400" : "hover:bg-white/5 text-gray-400",
          )}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => onFolderSelect?.(folder.path)}
        >
          {hasChildren ? (
            <button 
              onClick={(e) => { e.stopPropagation(); toggleExpand(folder.path); }}
              className="p-0.5 hover:bg-white/10 rounded"
            >
              {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </button>
          ) : (
            <span className="w-4" />
          )}
          
          {isSelected ? (
            <FolderOpen className="w-4 h-4 text-purple-400" />
          ) : (
            <Folder className="w-4 h-4" />
          )}
          
          <span className="flex-1 text-sm truncate">{folder.name || 'Raiz'}</span>
          
          {folder.path !== 'root' && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <button className="p-1 opacity-0 group-hover:opacity-100 hover:bg-white/10 rounded">
                  <MoreHorizontal className="w-3 h-3" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800">
                <DropdownMenuItem onClick={(e) => { 
                  e.stopPropagation(); 
                  setNewFolderName(folder.name);
                  setShowRenameDialog(folder.path); 
                }}>
                  <Pencil className="w-3 h-3 mr-2" />Renomear
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="text-red-400"
                  onClick={(e) => { e.stopPropagation(); onDeleteFolder?.(folder.path); }}
                >
                  <Trash2 className="w-3 h-3 mr-2" />Excluir
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        
        {isExpanded && hasChildren && (
          <div>
            {Object.values(folder.children).map(child => renderFolder(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-2">
        <span className="text-xs font-medium text-gray-500 uppercase">Pastas</span>
        <button 
          onClick={() => setShowCreateDialog(true)}
          className="p-1 hover:bg-white/10 rounded text-gray-400 hover:text-white"
        >
          <FolderPlus className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-0.5">
        {renderFolder({ ...folderTree.root, name: 'Raiz' })}
        {Object.values(folderTree.root.children).map(folder => renderFolder(folder, 1))}
      </div>

      {/* Create Folder Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="bg-gray-900 border-gray-800">
          <DialogHeader>
            <DialogTitle className="text-white">Nova Pasta</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400">Local: {currentFolder === 'root' ? 'Raiz' : currentFolder}</label>
            </div>
            <Input
              placeholder="Nome da pasta"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="bg-white/5 border-white/10 text-white"
              onKeyDown={(e) => e.key === 'Enter' && handleCreateFolder()}
            />
          </div>
          <DialogFooter>
            <JButton variant="ghost" onClick={() => setShowCreateDialog(false)}>Cancelar</JButton>
            <JButton onClick={handleCreateFolder} glow>Criar Pasta</JButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename Folder Dialog */}
      <Dialog open={!!showRenameDialog} onOpenChange={() => setShowRenameDialog(null)}>
        <DialogContent className="bg-gray-900 border-gray-800">
          <DialogHeader>
            <DialogTitle className="text-white">Renomear Pasta</DialogTitle>
          </DialogHeader>
          <Input
            placeholder="Novo nome"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            className="bg-white/5 border-white/10 text-white"
            onKeyDown={(e) => e.key === 'Enter' && handleRenameFolder()}
          />
          <DialogFooter>
            <JButton variant="ghost" onClick={() => setShowRenameDialog(null)}>Cancelar</JButton>
            <JButton onClick={handleRenameFolder} glow>Renomear</JButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}