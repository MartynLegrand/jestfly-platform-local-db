import React, { useState } from 'react';
import { 
  Download, Image, FileImage, FileText, X, Loader2, Check
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function FlowExporter({ canvasRef, nodes, edges, flowTitle, onClose }) {
  const [exporting, setExporting] = useState(false);
  const [format, setFormat] = useState('png');

  const exportAsImage = async (type) => {
    if (!canvasRef?.current) {
      toast.error('Canvas não encontrado');
      return;
    }
    
    setExporting(true);
    
    try {
      // Get canvas bounds from nodes
      if (nodes.length === 0) {
        toast.error('Adicione nós ao canvas primeiro');
        setExporting(false);
        return;
      }

      const padding = 50;
      const minX = Math.min(...nodes.map(n => n.x)) - padding;
      const minY = Math.min(...nodes.map(n => n.y)) - padding;
      const maxX = Math.max(...nodes.map(n => n.x + 260)) + padding;
      const maxY = Math.max(...nodes.map(n => n.y + 150)) + padding;
      const width = maxX - minX;
      const height = maxY - minY;

      // Create SVG
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', width.toString());
      svg.setAttribute('height', height.toString());
      svg.setAttribute('viewBox', `${minX} ${minY} ${width} ${height}`);
      
      // Background
      const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bg.setAttribute('x', minX.toString());
      bg.setAttribute('y', minY.toString());
      bg.setAttribute('width', width.toString());
      bg.setAttribute('height', height.toString());
      bg.setAttribute('fill', '#0a0a0f');
      svg.appendChild(bg);

      // Grid dots
      const gridGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      for (let x = Math.floor(minX / 24) * 24; x < maxX; x += 24) {
        for (let y = Math.floor(minY / 24) * 24; y < maxY; y += 24) {
          const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          dot.setAttribute('cx', x.toString());
          dot.setAttribute('cy', y.toString());
          dot.setAttribute('r', '1.5');
          dot.setAttribute('fill', 'rgba(99, 102, 241, 0.2)');
          gridGroup.appendChild(dot);
        }
      }
      svg.appendChild(gridGroup);

      // Edges
      edges.forEach(edge => {
        const sourceNode = nodes.find(n => n.id === edge.source);
        const targetNode = nodes.find(n => n.id === edge.target);
        if (sourceNode && targetNode) {
          const from = { x: sourceNode.x + 240, y: sourceNode.y + 50 };
          const to = { x: targetNode.x, y: targetNode.y + 50 };
          const dx = to.x - from.x;
          const cpOffset = Math.min(Math.abs(dx) * 0.5, 150);
          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          path.setAttribute('d', `M ${from.x} ${from.y} C ${from.x + cpOffset} ${from.y}, ${to.x - cpOffset} ${to.y}, ${to.x} ${to.y}`);
          path.setAttribute('fill', 'none');
          path.setAttribute('stroke', 'rgba(99, 102, 241, 0.7)');
          path.setAttribute('stroke-width', '3');
          svg.appendChild(path);
        }
      });

      // Nodes
      nodes.forEach(node => {
        const nodeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        
        // Node background
        const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        rect.setAttribute('x', node.x.toString());
        rect.setAttribute('y', node.y.toString());
        rect.setAttribute('width', '240');
        rect.setAttribute('height', '100');
        rect.setAttribute('rx', '16');
        rect.setAttribute('fill', '#1a1a24');
        rect.setAttribute('stroke', '#3f3f50');
        rect.setAttribute('stroke-width', '2');
        nodeGroup.appendChild(rect);

        // Node title
        const title = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        title.setAttribute('x', (node.x + 20).toString());
        title.setAttribute('y', (node.y + 35).toString());
        title.setAttribute('fill', '#ffffff');
        title.setAttribute('font-family', 'Inter, sans-serif');
        title.setAttribute('font-size', '14');
        title.setAttribute('font-weight', '600');
        title.textContent = node.data?.title || node.type;
        nodeGroup.appendChild(title);

        // Node type
        const typeLabel = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        typeLabel.setAttribute('x', (node.x + 20).toString());
        typeLabel.setAttribute('y', (node.y + 55).toString());
        typeLabel.setAttribute('fill', '#9ca3af');
        typeLabel.setAttribute('font-family', 'Inter, sans-serif');
        typeLabel.setAttribute('font-size', '10');
        typeLabel.textContent = node.type.toUpperCase();
        nodeGroup.appendChild(typeLabel);

        svg.appendChild(nodeGroup);
      });

      // Title
      const titleText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      titleText.setAttribute('x', (minX + 20).toString());
      titleText.setAttribute('y', (minY + 30).toString());
      titleText.setAttribute('fill', '#ffffff');
      titleText.setAttribute('font-family', 'Inter, sans-serif');
      titleText.setAttribute('font-size', '18');
      titleText.setAttribute('font-weight', '700');
      titleText.textContent = flowTitle || 'Flow Export';
      svg.appendChild(titleText);

      const svgData = new XMLSerializer().serializeToString(svg);
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });

      if (type === 'svg') {
        const url = URL.createObjectURL(svgBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${flowTitle || 'flow'}.svg`;
        link.click();
        URL.revokeObjectURL(url);
        toast.success('SVG exportado!');
      } else if (type === 'png') {
        const img = new window.Image();
        const url = URL.createObjectURL(svgBlob);
        
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = width * 2; // 2x for better quality
          canvas.height = height * 2;
          const ctx = canvas.getContext('2d');
          ctx.scale(2, 2);
          ctx.drawImage(img, 0, 0);
          
          canvas.toBlob((blob) => {
            const pngUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = pngUrl;
            link.download = `${flowTitle || 'flow'}.png`;
            link.click();
            URL.revokeObjectURL(pngUrl);
            URL.revokeObjectURL(url);
            toast.success('PNG exportado!');
          }, 'image/png');
        };
        
        img.src = url;
      }
    } catch (err) {
      console.error(err);
      toast.error('Erro ao exportar');
    }
    
    setExporting(false);
  };

  const exportAsJSON = () => {
    const data = {
      title: flowTitle,
      exportDate: new Date().toISOString(),
      nodes,
      edges
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${flowTitle || 'flow'}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('JSON exportado!');
  };

  return (
    <div className="absolute top-16 right-4 z-30 w-72 bg-gray-900/95 backdrop-blur-xl rounded-2xl border border-gray-700 shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <Download className="w-4 h-4 text-primary" />
          <span className="font-semibold text-white">Exportar Fluxo</span>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-gray-800 rounded-lg">
          <X className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      {/* Export Options */}
      <div className="p-4 space-y-3">
        <p className="text-xs text-gray-500 mb-3">Escolha o formato de exportação:</p>
        
        {/* PNG */}
        <button
          onClick={() => exportAsImage('png')}
          disabled={exporting}
          className={cn(
            "w-full flex items-center gap-3 p-3 rounded-xl border transition-all",
            "bg-gray-800/50 border-gray-700 hover:border-primary hover:bg-primary/10"
          )}
        >
          <div className="p-2 rounded-lg bg-blue-500/20">
            <Image className="w-5 h-5 text-blue-400" />
          </div>
          <div className="text-left flex-1">
            <p className="text-sm font-medium text-white">PNG</p>
            <p className="text-xs text-gray-500">Imagem de alta qualidade</p>
          </div>
          {exporting ? <Loader2 className="w-4 h-4 animate-spin text-gray-400" /> : null}
        </button>

        {/* SVG */}
        <button
          onClick={() => exportAsImage('svg')}
          disabled={exporting}
          className={cn(
            "w-full flex items-center gap-3 p-3 rounded-xl border transition-all",
            "bg-gray-800/50 border-gray-700 hover:border-primary hover:bg-primary/10"
          )}
        >
          <div className="p-2 rounded-lg bg-purple-500/20">
            <FileImage className="w-5 h-5 text-purple-400" />
          </div>
          <div className="text-left flex-1">
            <p className="text-sm font-medium text-white">SVG</p>
            <p className="text-xs text-gray-500">Vetorial escalável</p>
          </div>
        </button>

        {/* JSON */}
        <button
          onClick={exportAsJSON}
          className={cn(
            "w-full flex items-center gap-3 p-3 rounded-xl border transition-all",
            "bg-gray-800/50 border-gray-700 hover:border-primary hover:bg-primary/10"
          )}
        >
          <div className="p-2 rounded-lg bg-emerald-500/20">
            <FileText className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="text-left flex-1">
            <p className="text-sm font-medium text-white">JSON</p>
            <p className="text-xs text-gray-500">Dados do fluxo</p>
          </div>
        </button>

        <p className="text-[10px] text-gray-600 text-center pt-2">
          {nodes.length} nós • {edges.length} conexões
        </p>
      </div>
    </div>
  );
}