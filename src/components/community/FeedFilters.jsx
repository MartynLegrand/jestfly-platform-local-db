import React from 'react';
import { Users, TrendingUp, Clock, Sparkles } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function FeedFilters({ filter, sortBy, onFilterChange, onSortChange }) {
  return (
    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
      {/* Filter tabs */}
      <Tabs value={filter} onValueChange={onFilterChange} className="w-full md:w-auto">
        <TabsList className="bg-surface border border-borderSubtle w-full md:w-auto">
          <TabsTrigger 
            value="all" 
            className="data-[state=active]:bg-primary data-[state=active]:text-white flex-1 md:flex-none"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Todos
          </TabsTrigger>
          <TabsTrigger 
            value="following" 
            className="data-[state=active]:bg-primary data-[state=active]:text-white flex-1 md:flex-none"
          >
            <Users className="w-4 h-4 mr-2" />
            Seguindo
          </TabsTrigger>
          <TabsTrigger 
            value="artists" 
            className="data-[state=active]:bg-primary data-[state=active]:text-white flex-1 md:flex-none"
          >
            🎵 Artistas
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Sort select */}
      <Select value={sortBy} onValueChange={onSortChange}>
        <SelectTrigger className="w-full md:w-40 bg-surface border-borderSubtle">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="recent">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Recentes
            </div>
          </SelectItem>
          <SelectItem value="trending">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Trending
            </div>
          </SelectItem>
          <SelectItem value="popular">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Populares
            </div>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}