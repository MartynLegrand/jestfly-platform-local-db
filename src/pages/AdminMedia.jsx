import React, { useState } from 'react';
import { 
  Upload, Image, Video, FileText, Search, 
  Grid3X3, LayoutList, Trash2, Download, Eye
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";

const mockMedia = [
  { id: 1, name: "cosmic-dreams.jpg", type: "image", size: "2.4 MB", url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&q=80", uploaded: "2024-12-15" },
  { id: 2, name: "neon-nights.jpg", type: "image", size: "1.8 MB", url: "https://images.unsplash.com/photo-1634017839464-5c339bbe3c35?w=600&q=80", uploaded: "2024-12-14" },
  { id: 3, name: "sound-wave.jpg", type: "image", size: "3.2 MB", url: "https://images.unsplash.com/photo-1633218388467-539651dcf81a?w=600&q=80", uploaded: "2024-12-13" },
  { id: 4, name: "concert-promo.mp4", type: "video", size: "45 MB", url: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=600&q=80", uploaded: "2024-12-12" },
  { id: 5, name: "brand-guide.pdf", type: "document", size: "2.1 MB", url: "#", uploaded: "2024-12-11" },
  { id: 6, name: "digital-soul.jpg", type: "image", size: "2.8 MB", url: "https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?w=600&q=80", uploaded: "2024-12-10" },
];

const AdminMedia = () => {
  const [view, setView] = useState("grid");
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItems, setSelectedItems] = useState([]);

  const filteredMedia = mockMedia
    .filter(m => filter === "all" || m.type === filter)
    .filter(m => searchQuery === "" || m.name.toLowerCase().includes(searchQuery.toLowerCase()));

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

  return (
    <PageShell
      title="Media Library"
      subtitle="Manage uploaded assets"
      actions={
        <JButton glow>
          <Upload className="mr-2 h-4 w-4" />
          Upload
        </JButton>
      }
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-textPrimary">{mockMedia.length}</p>
            <p className="text-sm text-textSecondary">Total Files</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{mockMedia.filter(m => m.type === 'image').length}</p>
            <p className="text-sm text-textSecondary">Images</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-purple-400">{mockMedia.filter(m => m.type === 'video').length}</p>
            <p className="text-sm text-textSecondary">Videos</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-textPrimary">58.3 MB</p>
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
            <JButton variant="danger" size="sm">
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