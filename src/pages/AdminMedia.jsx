import React, { useState, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Upload, Image, Video, FileText, Search, 
  Grid3X3, LayoutList, Trash2, Download, Eye, Loader2
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";
import { toast } from "sonner";
import moment from 'moment';

const AdminMedia = () => {
  const [view, setView] = useState("grid");
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItems, setSelectedItems] = useState([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  // Fetch media files from Base44
  const { data: mediaFiles = [], isLoading } = useQuery({
    queryKey: ['admin-media'],
    queryFn: () => base44.entities.MediaFile.list('-created_date', 200),
  });

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (file) => {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const fileType = file.type.startsWith('image/') ? 'image' :
                       file.type.startsWith('video/') ? 'video' :
                       file.type.startsWith('audio/') ? 'audio' : 'document';
      
      await base44.entities.MediaFile.create({
        name: file.name,
        type: fileType,
        url: file_url,
        size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
        size_bytes: file.size,
        mime_type: file.type
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-media']);
      toast.success("File uploaded successfully");
    },
    onError: (err) => {
      toast.error("Upload failed: " + err.message);
    }
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (ids) => {
      await Promise.all(ids.map(id => base44.entities.MediaFile.delete(id)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-media']);
      setSelectedItems([]);
      toast.success("Files deleted");
    }
  });

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    setUploading(true);
    for (const file of files) {
      await uploadMutation.mutateAsync(file);
    }
    setUploading(false);
    e.target.value = '';
  };

  const filteredMedia = mediaFiles
    .filter(m => filter === "all" || m.type === filter)
    .filter(m => searchQuery === "" || m.name?.toLowerCase().includes(searchQuery.toLowerCase()));

  const totalSize = mediaFiles.reduce((sum, m) => sum + (m.size_bytes || 0), 0);
  const totalSizeDisplay = (totalSize / 1024 / 1024).toFixed(1) + " MB";

  const getIcon = (type) => {
    switch(type) {
      case "image": return Image;
      case "video": return Video;
      default: return FileText;
    }
  };

  const toggleSelect = (id) => {
    setSelectedItems(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  if (isLoading) {
    return (
      <PageShell title="Media Library" subtitle="Manage uploaded assets">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Media Library"
      subtitle="Manage uploaded assets"
      actions={
        <>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
            onChange={handleFileSelect}
            className="hidden"
          />
          <JButton glow onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
            {uploading ? 'Uploading...' : 'Upload'}
          </JButton>
        </>
      }
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-textPrimary">{mediaFiles.length}</p>
            <p className="text-sm text-textSecondary">Total Files</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{mediaFiles.filter(m => m.type === 'image').length}</p>
            <p className="text-sm text-textSecondary">Images</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-purple-400">{mediaFiles.filter(m => m.type === 'video').length}</p>
            <p className="text-sm text-textSecondary">Videos</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-textPrimary">{totalSizeDisplay}</p>
            <p className="text-sm text-textSecondary">Storage Used</p>
          </JCard>
        </div>
      </SectionBlock>

      {/* Filters */}
      <SectionBlock>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <JInput
              placeholder="Search files..."
              icon={Search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3">
            <Tabs value={filter} onValueChange={setFilter}>
              <TabsList className="bg-surface border border-borderSubtle">
                <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  All
                </TabsTrigger>
                <TabsTrigger value="image" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Images
                </TabsTrigger>
                <TabsTrigger value="video" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Videos
                </TabsTrigger>
                <TabsTrigger value="document" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Docs
                </TabsTrigger>
              </TabsList>
            </Tabs>
            
            <div className="flex items-center border border-borderSubtle rounded-lg overflow-hidden">
              <button
                onClick={() => setView("grid")}
                className={`p-2 ${view === "grid" ? "bg-primary text-white" : "bg-surface text-textSecondary hover:text-textPrimary"}`}
              >
                <Grid3X3 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setView("list")}
                className={`p-2 ${view === "list" ? "bg-primary text-white" : "bg-surface text-textSecondary hover:text-textPrimary"}`}
              >
                <LayoutList className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {selectedItems.length > 0 && (
          <div className="flex items-center gap-2 mt-4 p-3 bg-primary/10 rounded-lg border border-primary/20">
            <span className="text-sm text-primary">{selectedItems.length} selected</span>
            <JButton variant="ghost" size="sm" onClick={() => setSelectedItems([])}>
              Clear
            </JButton>
            <JButton 
              variant="danger" 
              size="sm" 
              onClick={() => deleteMutation.mutate(selectedItems)}
              disabled={deleteMutation.isPending}
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Delete
            </JButton>
          </div>
        )}
      </SectionBlock>

      {/* Media Grid/List */}
      {view === "grid" ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredMedia.map((file, idx) => {
            const Icon = getIcon(file.type);
            const isSelected = selectedItems.includes(file.id);

            return (
              <SlideUp key={file.id} delay={idx * 0.03}>
                <div 
                  className={`bg-surface border rounded-xl overflow-hidden cursor-pointer group transition-all ${
                    isSelected ? 'border-primary ring-2 ring-primary/30' : 'border-borderSubtle hover:border-primary/30'
                  }`}
                  onClick={() => toggleSelect(file.id)}
                >
                  <div className="aspect-square overflow-hidden relative bg-backgroundAlt">
                    {file.type === "image" || file.type === "video" ? (
                      <img 
                        src={file.url}
                        alt={file.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Icon className="h-12 w-12 text-textSecondary" />
                      </div>
                    )}
                    
                    {file.type === "video" && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                        <Video className="h-8 w-8 text-white" />
                      </div>
                    )}

                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                      <JButton variant="secondary" size="sm" className="h-8 w-8 p-0" onClick={(e) => e.stopPropagation()}>
                        <Eye className="h-4 w-4" />
                      </JButton>
                      <JButton variant="secondary" size="sm" className="h-8 w-8 p-0" onClick={(e) => e.stopPropagation()}>
                        <Download className="h-4 w-4" />
                      </JButton>
                    </div>
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-medium text-textPrimary truncate">{file.name}</p>
                    <p className="text-xs text-textSecondary">{file.size}</p>
                  </div>
                </div>
              </SlideUp>
            );
          })}
        </div>
      ) : (
        <JCard className="overflow-hidden">
          <div className="divide-y divide-borderSubtle">
            {filteredMedia.map((file) => {
              const Icon = getIcon(file.type);
              const isSelected = selectedItems.includes(file.id);

              return (
                <div 
                  key={file.id}
                  className={`flex items-center gap-4 p-4 cursor-pointer hover:bg-surface/50 ${
                    isSelected ? 'bg-primary/10' : ''
                  }`}
                  onClick={() => toggleSelect(file.id)}
                >
                  <div className="w-12 h-12 bg-surface rounded-lg overflow-hidden flex items-center justify-center">
                    {file.type === "image" ? (
                      <img src={file.url} alt={file.name} className="w-full h-full object-cover" />
                    ) : (
                      <Icon className="h-6 w-6 text-textSecondary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-textPrimary truncate">{file.name}</p>
                    <p className="text-sm text-textSecondary">{file.size} • {file.uploaded}</p>
                  </div>
                  <JBadge variant="outline" size="sm">{file.type}</JBadge>
                  <div className="flex gap-2">
                    <JButton variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
                      <Download className="h-4 w-4" />
                    </JButton>
                    <JButton variant="ghost" size="sm" className="text-red-400" onClick={(e) => e.stopPropagation()}>
                      <Trash2 className="h-4 w-4" />
                    </JButton>
                  </div>
                </div>
              );
            })}
          </div>
        </JCard>
      )}
    </PageShell>
  );
};

export default AdminMedia;