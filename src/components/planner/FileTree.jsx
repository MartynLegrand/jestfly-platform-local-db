import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Folder, FolderOpen, FileText, ChevronRight, ChevronDown,
  Plus, MoreHorizontal, Trash2, Edit2, FolderPlus, FilePlus,
  Star, GripVertical
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";

// Build tree structure from flat notes array
export function buildFileTree(notes) {
  const tree = [];
  const folderMap = {};
  
  // First pass: create folder map
  notes.filter(n => n.is_folder).forEach(folder => {
    folderMap[folder.id] = { ...folder, children: [] };
  });
  
  // Second pass: organize into tree
  notes.forEach(item => {
    if (item.parent_id && folderMap[item.parent_id]) {
      folderMap[item.parent_id].children.push(
        item.is_folder ? folderMap[item.id] : item
      );
    } else if (!item.parent_id) {
      tree.push(item.is_folder ? folderMap[item.id] : item);
    }
  });
  
  // Sort: folders first, then alphabetically
  const sortItems = (items) => {
    return items.sort((a, b) => {
      if (a.is_folder && !b.is_folder) return -1;
      if (!a.is_folder && b.is_folder) return 1;
      return (a.title || '').localeCompare(b.title || '');
    });
  };
  
  const sortTree = (items) => {
    const sorted = sortItems([...items]);
    sorted.forEach(item => {
      if (item.children) {
        item.children = sortTree(item.children);
      }
    });
    return sorted;
  };
  
  return sortTree(tree);
}

export default function FileTree({ 
  notes, 
  selectedId, 
  onSelectNote, 
  onCreateNote, 
  onCreateFolder,
  onDelete,
  onRename,
  expandedFolders,
  setExpandedFolders
}) {
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  
  const tree = buildFileTree(notes);
  
  const toggleFolder = (folderId) => {
    setExpandedFolders(prev => 
      prev.includes(folderId) 
        ? prev.filter(id => id !== folderId)
        : [...prev, folderId]
    );
  };
  
  const startRename = (item) => {
    setRenamingId(item.id);
    setRenameValue(item.title);
  };
  
  const submitRename = () => {
    if (renameValue.trim() && renamingId) {
      onRename(renamingId, renameValue.trim());
    }
    setRenamingId(null);
    setRenameValue('');
  };
  
  const renderItem = (item, depth = 0) => {
    const isFolder = item.is_folder;
    const isExpanded = expandedFolders.includes(item.id);
    const isSelected = selectedId === item.id;
    const isRenaming = renamingId === item.id;
    
    return (
      <div key={item.id}>
        <div
          className={cn(
            "group flex items-center gap-1 py-1 px-2 rounded-md cursor-pointer transition-all",
            "hover:bg-gray-700/50",
            isSelected && !isFolder && "bg-primary/20 text-primary",
            isFolder && "text-gray-300"
          )}
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
          onClick={() => {
            if (isFolder) {
              toggleFolder(item.id);
            } else {
              onSelectNote(item);
            }
          }}
        >
          {/* Expand/Collapse for folders */}
          {isFolder ? (
            <button 
              className="p-0.5 hover:bg-gray-600 rounded"
              onClick={(e) => { e.stopPropagation(); toggleFolder(item.id); }}
            >
              {isExpanded ? (
                <ChevronDown className="w-3 h-3 text-gray-500" />
              ) : (
                <ChevronRight className="w-3 h-3 text-gray-500" />
              )}
            </button>
          ) : (
            <span className="w-4" />
          )}
          
          {/* Icon */}
          {isFolder ? (
            isExpanded ? (
              <FolderOpen className="w-4 h-4 text-yellow-500 flex-shrink-0" />
            ) : (
              <Folder className="w-4 h-4 text-yellow-500 flex-shrink-0" />
            )
          ) : (
            <FileText className="w-4 h-4 text-blue-400 flex-shrink-0" />
          )}
          
          {/* Name */}
          {isRenaming ? (
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={submitRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitRename();
                if (e.key === 'Escape') { setRenamingId(null); setRenameValue(''); }
              }}
              className="h-6 text-xs py-0 px-1 bg-gray-800 border-primary"
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span className={cn(
              "flex-1 text-sm truncate",
              item.is_pinned && "font-medium"
            )}>
              {item.title}
            </span>
          )}
          
          {/* Pinned indicator */}
          {item.is_pinned && !isFolder && (
            <Star className="w-3 h-3 text-amber-400 flex-shrink-0" />
          )}
          
          {/* Context menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button 
                className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-gray-600 transition-opacity"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreHorizontal className="w-3 h-3 text-gray-400" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={() => startRename(item)}>
                <Edit2 className="w-3 h-3 mr-2" />
                Rename
              </DropdownMenuItem>
              {isFolder && (
                <>
                  <DropdownMenuItem onClick={() => onCreateNote(item.id)}>
                    <FilePlus className="w-3 h-3 mr-2" />
                    New Note
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onCreateFolder(item.id)}>
                    <FolderPlus className="w-3 h-3 mr-2" />
                    New Folder
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => onDelete(item)}
                className="text-red-400 focus:text-red-400"
              >
                <Trash2 className="w-3 h-3 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        
        {/* Children */}
        {isFolder && isExpanded && item.children && (
          <AnimatePresence>
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              {item.children.map(child => renderItem(child, depth + 1))}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    );
  };
  
  return (
    <div className="space-y-0.5">
      {tree.map(item => renderItem(item, 0))}
      
      {tree.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-xs">No notes yet</p>
          <p className="text-xs mt-1">Create your first note</p>
        </div>
      )}
    </div>
  );
}