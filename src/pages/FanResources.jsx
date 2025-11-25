import React, { useState } from 'react';
import { motion } from "framer-motion";
import { 
  FileText, Download, ExternalLink, Search, Filter,
  BookOpen, Video, Music, Image, File, Folder
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";
import { toast } from "sonner";

const resources = [
  {
    id: 1,
    title: "Getting Started Guide",
    description: "Complete guide to navigating the Jestfly platform",
    type: "guide",
    format: "pdf",
    size: "2.4 MB",
    icon: BookOpen,
    downloads: 1234,
    featured: true
  },
  {
    id: 2,
    title: "JestCoin Explainer Video",
    description: "Learn how JestCoin works and how to earn rewards",
    type: "video",
    format: "mp4",
    size: "45 MB",
    icon: Video,
    downloads: 892,
    featured: true
  },
  {
    id: 3,
    title: "Platform Wallpapers Pack",
    description: "High-res Jestfly wallpapers for all devices",
    type: "media",
    format: "zip",
    size: "15 MB",
    icon: Image,
    downloads: 567
  },
  {
    id: 4,
    title: "NFT Collector's Handbook",
    description: "Everything you need to know about JestTokens",
    type: "guide",
    format: "pdf",
    size: "4.1 MB",
    icon: FileText,
    downloads: 445
  },
  {
    id: 5,
    title: "Community Guidelines",
    description: "Rules and best practices for our community",
    type: "document",
    format: "pdf",
    size: "1.2 MB",
    icon: File,
    downloads: 321
  },
  {
    id: 6,
    title: "Sample Music Pack",
    description: "Royalty-free samples from featured artists",
    type: "audio",
    format: "zip",
    size: "120 MB",
    icon: Music,
    downloads: 789
  },
];

const FanResources = () => {
  const [typeFilter, setTypeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredResources = resources
    .filter(r => typeFilter === "all" || r.type === typeFilter)
    .filter(r => 
      searchQuery === "" || 
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const handleDownload = (resource) => {
    toast.success(`Downloading ${resource.title}...`);
  };

  return (
    <PageShell
      title="Resources"
      subtitle="Guides, tutorials, and downloadable content"
    >
      {/* Search & Filters */}
      <SectionBlock>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <JInput
              placeholder="Search resources..."
              icon={Search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Tabs value={typeFilter} onValueChange={setTypeFilter}>
            <TabsList className="bg-surface border border-borderSubtle">
              <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                All
              </TabsTrigger>
              <TabsTrigger value="guide" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                Guides
              </TabsTrigger>
              <TabsTrigger value="video" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                Videos
              </TabsTrigger>
              <TabsTrigger value="media" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                Media
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </SectionBlock>

      {/* Featured Resources */}
      {typeFilter === "all" && (
        <SectionBlock title="Featured">
          <div className="grid md:grid-cols-2 gap-4">
            {resources.filter(r => r.featured).map((resource, idx) => {
              const Icon = resource.icon;
              return (
                <SlideUp key={resource.id} delay={idx * 0.05}>
                  <JCard className="p-5 bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-primary/20 rounded-xl">
                        <Icon className="h-6 w-6 text-primary" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-textPrimary mb-1">{resource.title}</h3>
                        <p className="text-sm text-textSecondary mb-3">{resource.description}</p>
                        <div className="flex items-center gap-3">
                          <JBadge variant="outline" size="sm">{resource.format.toUpperCase()}</JBadge>
                          <span className="text-xs text-textSecondary">{resource.size}</span>
                          <span className="text-xs text-textSecondary">{resource.downloads} downloads</span>
                        </div>
                      </div>
                      <JButton onClick={() => handleDownload(resource)}>
                        <Download className="h-4 w-4 mr-1" />
                        Download
                      </JButton>
                    </div>
                  </JCard>
                </SlideUp>
              );
            })}
          </div>
        </SectionBlock>
      )}

      {/* All Resources */}
      <SectionBlock title={typeFilter === "all" ? "All Resources" : undefined}>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredResources.map((resource, idx) => {
            const Icon = resource.icon;
            return (
              <SlideUp key={resource.id} delay={idx * 0.03}>
                <JCard className="p-4 h-full flex flex-col">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="p-2 bg-surface rounded-lg">
                      <Icon className="h-5 w-5 text-textSecondary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-textPrimary text-sm truncate">{resource.title}</h3>
                      <p className="text-xs text-textSecondary line-clamp-2">{resource.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-auto pt-3 border-t border-borderSubtle">
                    <div className="flex items-center gap-2">
                      <JBadge variant="outline" size="sm">{resource.format.toUpperCase()}</JBadge>
                      <span className="text-xs text-textSecondary">{resource.size}</span>
                    </div>
                    <JButton variant="ghost" size="sm" onClick={() => handleDownload(resource)}>
                      <Download className="h-4 w-4" />
                    </JButton>
                  </div>
                </JCard>
              </SlideUp>
            );
          })}
        </div>
      </SectionBlock>

      {filteredResources.length === 0 && (
        <div className="text-center py-16">
          <Folder className="h-12 w-12 text-textSecondary mx-auto mb-4" />
          <p className="text-textSecondary">No resources found matching your criteria</p>
        </div>
      )}
    </PageShell>
  );
};

export default FanResources;