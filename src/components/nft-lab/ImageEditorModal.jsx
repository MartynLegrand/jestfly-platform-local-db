import React, { useState, useRef } from 'react';
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { 
  X, RotateCw, Crop, ZoomIn, ZoomOut, Sun, Contrast, 
  Droplet, Sparkles, Check 
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";

export default function ImageEditorModal({ 
  imageUrl, 
  isOpen, 
  onClose, 
  onSave 
}) {
  const canvasRef = useRef(null);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [saving, setSaving] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const imageRef = useRef(null);

  React.useEffect(() => {
    if (!imageUrl || !isOpen) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;
    img.onload = () => {
      imageRef.current = img;
      setImageLoaded(true);
      drawCanvas();
    };
  }, [imageUrl, isOpen]);

  React.useEffect(() => {
    if (imageLoaded) drawCanvas();
  }, [rotation, zoom, brightness, contrast, saturation, imageLoaded]);

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    canvas.width = 800;
    canvas.height = 800;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    
    const scale = zoom / 100;
    const w = img.width * scale;
    const h = img.height * scale;

    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const canvas = canvasRef.current;
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
      const file = new File([blob], 'edited-image.jpg', { type: 'image/jpeg' });
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      onSave(file_url);
      toast.success("Imagem editada e salva!");
      onClose();
    } catch (err) {
      toast.error("Erro ao salvar");
    }
    setSaving(false);
  };

  const reset = () => {
    setRotation(0);
    setZoom(100);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl bg-[#0a0a0f] border-gray-800 p-0">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-50 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
        >
          <X className="w-5 h-5 text-white" />
        </button>

        <div className="grid md:grid-cols-[1fr_320px] gap-0">
          {/* Canvas */}
          <div className="bg-black p-8 flex items-center justify-center min-h-[500px]">
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-[600px] rounded-lg shadow-2xl"
            />
          </div>

          {/* Controls */}
          <div className="p-6 bg-[#111118] space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-500" />
                Editor de Imagem
              </h3>
              <p className="text-xs text-gray-400">Ajuste a imagem antes de usar</p>
            </div>

            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs text-gray-400 flex items-center gap-1">
                    <RotateCw className="w-3 h-3" />
                    Rotação
                  </Label>
                  <span className="text-xs text-purple-400">{rotation}°</span>
                </div>
                <Slider value={[rotation]} onValueChange={([v]) => setRotation(v)} min={0} max={360} step={1} />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs text-gray-400 flex items-center gap-1">
                    <ZoomIn className="w-3 h-3" />
                    Zoom
                  </Label>
                  <span className="text-xs text-purple-400">{zoom}%</span>
                </div>
                <Slider value={[zoom]} onValueChange={([v]) => setZoom(v)} min={50} max={200} step={5} />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs text-gray-400 flex items-center gap-1">
                    <Sun className="w-3 h-3" />
                    Brilho
                  </Label>
                  <span className="text-xs text-purple-400">{brightness}%</span>
                </div>
                <Slider value={[brightness]} onValueChange={([v]) => setBrightness(v)} min={50} max={150} step={5} />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs text-gray-400 flex items-center gap-1">
                    <Contrast className="w-3 h-3" />
                    Contraste
                  </Label>
                  <span className="text-xs text-purple-400">{contrast}%</span>
                </div>
                <Slider value={[contrast]} onValueChange={([v]) => setContrast(v)} min={50} max={150} step={5} />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs text-gray-400 flex items-center gap-1">
                    <Droplet className="w-3 h-3" />
                    Saturação
                  </Label>
                  <span className="text-xs text-purple-400">{saturation}%</span>
                </div>
                <Slider value={[saturation]} onValueChange={([v]) => setSaturation(v)} min={0} max={200} step={5} />
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t border-gray-800">
              <Button variant="outline" className="flex-1" onClick={reset}>
                Resetar
              </Button>
              <Button 
                className="flex-1 bg-purple-600 hover:bg-purple-700" 
                onClick={handleSave}
                disabled={saving || !imageLoaded}
              >
                {saving ? (
                  <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Check className="w-4 h-4 mr-2" />
                )}
                Aplicar
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}