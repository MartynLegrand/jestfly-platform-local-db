import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { 
  Folder, FolderOpen, FileText, ChevronRight, ChevronDown,
  Plus, MoreHorizontal, Trash2, Edit2, FolderPlus, FilePlus,
  Star, GripVertical, Palette, Hash
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";

// Available colors for folders/notes
export const FOLDER_COLORS = [
  { id: 'default', color: '#6b7280', label: 'Gray' },
  { id: 'red', color: '#ef4444', label: 'Red' },
  { id: 'orange', color: '#f97316', label: 'Orange' },
  { id: 'amber', color: '#f59e0b', label: 'Amber' },
  { id: 'yellow', color: '#eab308', label: 'Yellow' },
  { id: 'lime', color: '#84cc16', label: 'Lime' },
  { id: 'green', color: '#22c55e', label: 'Green' },
  { id: 'cyan', color: '#06b6d4', label: 'Cyan' },
  { id: 'blue', color: '#3b82f6', label: 'Blue' },
  { id: 'violet', color: '#8b5cf6', label: 'Violet' },
  { id: 'purple', color: '#a855f7', label: 'Purple' },
  { id: 'pink', color: '#ec4899', label: 'Pink' },
];

// Available icons
export const FOLDER_ICONS = [
  'Folder', 'FolderOpen', 'FileText', 'File', 'Star', 'Heart', 'Bookmark',
  'Music', 'Image', 'Video', 'Code', 'Database', 'Globe', 'Zap', 'Flame',
  'Target', 'Trophy', 'Gift', 'Calendar', 'Clock', 'Bell', 'Mail'
];

// Build tree structure from flat notes array
export function buildFileTree(notes) {
  const tree = [];
  const folderMap = {};
  
  // Sort by order first
  const sorted = [...notes].sort((a, b) => (a.order || 0) - (b.order || 0));
  
  // First pass: create folder map
  sorted.filter(n => n.is_folder).forEach(folder => {
    folderMap[folder.id] = { ...folder, children: [] };
  });
  
  // Second pass: organize into tree
  sorted.forEach(item => {
    if (item.parent_id && folderMap[item.parent_id]) {
      folderMap[item.parent_id].children.push(
        item.is_folder ? folderMap[item.id] : item
      );
    } else if (!item.parent_id) {
      tree.push(item.is_folder ? folderMap[item.id] : item);
    }
  });
  
  // Sort: folders first, then by order
  const sortItems = (items) => {
    return items.sort((a, b) => {
      if (a.is_folder && !b.is_folder) return -1;
      if (!a.is_folder && b.is_folder) return 1;
      return (a.order || 0) - (b.order || 0);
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
  onUpdateItem,
  onReorder,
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
  
  const handleDragEnd = (result) => {
    if (!result.destination) return;
    
    const { source, destination, draggableId } = result;
    
    // Get the item being dragged
    const item = notes.find(n => n.id === draggableId);
    if (!item) return;
    
    // Determine new parent
    let newParentId = null;
    if (destination.droppableId !== 'root') {
      newParentId = destination.droppableId;
    }
    
    // Update order and parent
    onReorder?.(draggableId, newParentId, destination.index);
  };
  
  const renderItem = (item, depth = 0, index) => {
    const isFolder = item.is_folder;
    const isExpanded = expandedFolders.includes(item.id);
    const isSelected = selectedId === item.id;
    const isRenaming = renamingId === item.id;
    const itemColor = item.color || '#6b7280';
    
    return (
      <Draggable key={item.id} draggableId={item.id} index={index}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.draggableProps}
          >
            <div
              className={cn(
                "group flex items-center gap-1 py-1.5 px-2 rounded-lg cursor-pointer transition-all",
                "hover:bg-gray-700/50",
                isSelected && !isFolder && "bg-primary/20 text-primary",
                snapshot.isDragging && "bg-gray-700 shadow-lg"
              )}
              style={{ paddingLeft: `${depth * 16 + 8}px` }}
              onClick={() => {
                if (isFolder) {
                  toggleFolder(item.id);
                } else {
                  onSelectNote(item);
                }
              }}
            >
              {/* Drag handle */}
              <div {...provided.dragHandleProps} className="opacity-0 group-hover:opacity-100 cursor-grab">
                <GripVertical className="w-3 h-3 text-gray-500" />
              </div>
              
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
              
              {/* Icon with color */}
              {isFolder ? (
                isExpanded ? (
                  <FolderOpen className="w-4 h-4 flex-shrink-0" style={{ color: itemColor }} />
                ) : (
                  <Folder className="w-4 h-4 flex-shrink-0" style={{ color: itemColor }} />
                )
              ) : (
                <FileText className="w-4 h-4 flex-shrink-0" style={{ color: itemColor }} />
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
                <DropdownMenuContent align="end" className="w-48 bg-gray-900 border-gray-700">
                  <DropdownMenuItem onClick={() => startRename(item)}>
                    <Edit2 className="w-3 h-3 mr-2" />
                    Rename
                  </DropdownMenuItem>
                  
                  {/* Color picker */}
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      <Palette className="w-3 h-3 mr-2" />
                      Color
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="bg-gray-900 border-gray-700">
                      <div className="grid grid-cols-4 gap-1 p-2">
                        {FOLDER_COLORS.map(c => (
                          <button
                            key={c.id}
                            onClick={() => onUpdateItem(item.id, { color: c.color })}
                            className={cn(
                              "w-6 h-6 rounded-full border-2 transition-all",
                              item.color === c.color ? "border-white scale-110" : "border-transparent hover:scale-110"
                            )}
                            style={{ backgroundColor: c.color }}
                            title={c.label}
                          />
                        ))}
                      </div>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  
                  {isFolder && (
                    <>
                      <DropdownMenuSeparator className="bg-gray-700" />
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
                  
                  <DropdownMenuSeparator className="bg-gray-700" />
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
            
            {/* Children - Droppable area for folder */}
            {isFolder && isExpanded && (
              <Droppable droppableId={item.id} type="FILE">
                {(dropProvided) => (
                  <div
                    ref={dropProvided.innerRef}
                    {...dropProvided.droppableProps}
                    className="min-h-[4px]"
                  >
                    {item.children?.map((child, idx) => renderItem(child, depth + 1, idx))}
                    {dropProvided.placeholder}
                  </div>
                )}
              </Droppable>
            )}
          </div>
        )}
      </Draggable>
    );
  };
  
  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <Droppable droppableId="root" type="FILE">
        {(provided) => (
          <div 
            ref={provided.innerRef} 
            {...provided.droppableProps}
            className="space-y-0.5"
          >
            {tree.map((item, index) => renderItem(item, 0, index))}
            {provided.placeholder}
            
            {tree.length === 0 && (
              <div className="text-center py-6 text-gray-500">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-xs">No notes yet</p>
              </div>
            )}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}