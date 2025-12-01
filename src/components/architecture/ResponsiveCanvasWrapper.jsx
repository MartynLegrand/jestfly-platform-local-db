import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Menu, X, ChevronLeft, ChevronRight, Layers, List, 
  ZoomIn, ZoomOut, Maximize2, Search, Filter
} from 'lucide-react';
import JButton from "@/components/ui/JButton";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// Breakpoints
const BREAKPOINTS = {
  mobile: 640,
  tablet: 1024,
  desktop: 1280
};

// Hook para detectar tamanho da tela
function useResponsive() {
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800
  });

  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return {
    isMobile: windowSize.width < BREAKPOINTS.mobile,
    isTablet: windowSize.width >= BREAKPOINTS.mobile && windowSize.width < BREAKPOINTS.tablet,
    isDesktop: windowSize.width >= BREAKPOINTS.tablet,
    width: windowSize.width,
    height: windowSize.height
  };
}

// Mobile Node List View
function MobileNodeList({ nodes, onSelect, selectedId }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedType, setExpandedType] = useState(null);

  // Group nodes by type
  const nodesByType = nodes.reduce((acc, node) => {
    const type = node.type || 'other';
    if (!acc[type]) acc[type] = [];
    acc[type].push(node);
    return acc;
  }, {});

  // Filter
  const filteredNodes = searchQuery.trim()
    ? nodes.filter(n => 
        n.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.short_label?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : null;

  return (
    <div className="h-full flex flex-col bg-gray-900">
      {/* Search */}
      <div className="p-3 border-b border-gray-800">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar nodes..."
            className="pl-10 bg-gray-800 border-gray-700"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {filteredNodes ? (
          // Search results
          <div className="p-3 space-y-2">
            {filteredNodes.map(node => (
              <button
                key={node.id}
                onClick={() => onSelect(node)}
                className={cn(
                  "w-full p-3 rounded-lg border text-left transition-colors",
                  selectedId === node.id
                    ? "bg-primary/20 border-primary"
                    : "bg-gray-800/50 border-gray-700 hover:border-gray-600"
                )}
              >
                <p className="font-medium text-white text-sm">{node.name}</p>
                <p className="text-xs text-gray-500 mt-0.5">{node.type}</p>
              </button>
            ))}
          </div>
        ) : (
          // Grouped by type
          <div className="p-3 space-y-2">
            {Object.entries(nodesByType).map(([type, typeNodes]) => (
              <div key={type} className="border border-gray-800 rounded-lg overflow-hidden">
                <button
                  onClick={() => setExpandedType(expandedType === type ? null : type)}
                  className="w-full flex items-center justify-between p-3 bg-gray-800/50 hover:bg-gray-800"
                >
                  <span className="text-sm font-medium text-white capitalize">{type.replace(/_/g, ' ')}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">{typeNodes.length}</span>
                    {expandedType === type ? (
                      <ChevronLeft className="w-4 h-4 text-gray-400 rotate-90" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    )}
                  </div>
                </button>
                
                <AnimatePresence>
                  {expandedType === type && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-2 space-y-1">
                        {typeNodes.map(node => (
                          <button
                            key={node.id}
                            onClick={() => onSelect(node)}
                            className={cn(
                              "w-full p-2 rounded text-left text-sm",
                              selectedId === node.id
                                ? "bg-primary/20 text-primary"
                                : "text-gray-300 hover:bg-gray-800"
                            )}
                          >
                            {node.short_label || node.name}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Mobile bottom sheet for node details
function MobileNodeSheet({ node, isOpen, onClose, children }) {
  if (!isOpen || !node) return null;

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      className="fixed inset-x-0 bottom-0 z-50 bg-gray-900 rounded-t-2xl border-t border-gray-700 max-h-[70vh] flex flex-col"
      style={{ touchAction: 'none' }}
    >
      {/* Handle */}
      <div className="flex justify-center py-2">
        <div className="w-12 h-1 rounded-full bg-gray-700" />
      </div>
      
      {/* Header */}
      <div className="flex items-center justify-between px-4 pb-3 border-b border-gray-800">
        <h3 className="font-bold text-white">{node.name}</h3>
        <button onClick={onClose} className="p-1.5 hover:bg-gray-800 rounded-lg">
          <X className="w-5 h-5 text-gray-400" />
        </button>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </motion.div>
  );
}

// Touch controls for canvas
function TouchCanvasControls({ scale, onZoom, onReset }) {
  return (
    <div className="fixed bottom-4 left-4 right-4 flex items-center justify-center gap-2 z-30">
      <div className="flex items-center gap-1 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-gray-800 p-1">
        <button
          onClick={() => onZoom(-0.1)}
          className="p-2.5 hover:bg-gray-800 rounded-lg"
        >
          <ZoomOut className="w-5 h-5 text-white" />
        </button>
        
        <div className="px-3 py-1.5 min-w-[60px] text-center">
          <span className="text-sm font-medium text-white">{Math.round(scale * 100)}%</span>
        </div>
        
        <button
          onClick={() => onZoom(0.1)}
          className="p-2.5 hover:bg-gray-800 rounded-lg"
        >
          <ZoomIn className="w-5 h-5 text-white" />
        </button>
        
        <div className="w-px h-6 bg-gray-700 mx-1" />
        
        <button
          onClick={onReset}
          className="p-2.5 hover:bg-gray-800 rounded-lg"
        >
          <Maximize2 className="w-5 h-5 text-white" />
        </button>
      </div>
    </div>
  );
}

// Main responsive wrapper
export default function ResponsiveCanvasWrapper({ 
  children, 
  nodes,
  selectedNode,
  onSelectNode,
  scale,
  onZoom,
  onReset,
  detailPanel
}) {
  const { isMobile, isTablet, isDesktop } = useResponsive();
  const [showList, setShowList] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  // Auto show detail on selection (mobile/tablet)
  useEffect(() => {
    if (selectedNode && (isMobile || isTablet)) {
      setShowDetail(true);
    }
  }, [selectedNode, isMobile, isTablet]);

  // Desktop: render normally
  if (isDesktop) {
    return <>{children}</>;
  }

  // Mobile/Tablet view
  return (
    <div className="h-full w-full relative">
      {/* Toggle buttons */}
      <div className="absolute top-4 left-4 z-30 flex items-center gap-2">
        <JButton
          size="sm"
          variant={showList ? "default" : "secondary"}
          onClick={() => setShowList(!showList)}
        >
          <List className="w-4 h-4 mr-1" />
          Lista
        </JButton>
        
        {selectedNode && (
          <JButton
            size="sm"
            variant="secondary"
            onClick={() => setShowDetail(true)}
          >
            <Layers className="w-4 h-4" />
          </JButton>
        )}
      </div>

      {/* Canvas */}
      <div className="h-full w-full">
        {children}
      </div>

      {/* Touch zoom controls */}
      <TouchCanvasControls scale={scale} onZoom={onZoom} onReset={onReset} />

      {/* Mobile list overlay */}
      <AnimatePresence>
        {showList && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setShowList(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              className="fixed left-0 top-0 bottom-0 w-[280px] z-50"
            >
              <MobileNodeList
                nodes={nodes}
                selectedId={selectedNode?.id}
                onSelect={(node) => {
                  onSelectNode(node);
                  setShowList(false);
                }}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Mobile detail sheet */}
      <AnimatePresence>
        {showDetail && selectedNode && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setShowDetail(false)}
            />
            <MobileNodeSheet
              node={selectedNode}
              isOpen={showDetail}
              onClose={() => setShowDetail(false)}
            >
              {detailPanel}
            </MobileNodeSheet>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export { useResponsive, MobileNodeList, MobileNodeSheet, TouchCanvasControls };