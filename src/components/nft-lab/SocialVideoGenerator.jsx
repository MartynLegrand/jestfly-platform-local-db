import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import {
  Video, Music, Clock, Layers, Download, Play, Pause, Upload,
  GripVertical, Trash2, Plus, Volume2, VolumeX, Settings2, Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const TRANSITIONS = [
  { id: 'none', name: 'Nenhuma', duration: 0 },
  { id: 'fade', name: 'Fade', duration: 500 },
  { id: 'slide-left', name: 'Deslizar Esquerda', duration: 400 },
  { id: 'slide-right', name: 'Deslizar Direita', duration: 400 },
  { id: 'slide-up', name: 'Deslizar Cima', duration: 400 },
  { id: 'zoom-in', name: 'Zoom In', duration: 600 },
  { id: 'zoom-out', name: 'Zoom Out', duration: 600 },
  { id: 'flip', name: 'Flip', duration: 800 },
  { id: 'blur', name: 'Blur', duration: 500 },
];

const RESOLUTIONS = [
  { id: '720p', name: '720p (HD)', width: 1280, height: 720 },
  { id: '1080p', name: '1080p (Full HD)', width: 1920, height: 1080 },
  { id: '4k', name: '4K (Ultra HD)', width: 3840, height: 2160 },
  { id: 'square', name: 'Square (1:1)', width: 1080, height: 1080 },
  { id: 'story', name: 'Story (9:16)', width: 1080, height: 1920 },
];

const SocialVideoGenerator = ({ cardData, onClose }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [config, setConfig] = useState({
    duration: 5,
    resolution: '1080p',
    fps: 30,
    loop: true,
  });

  const [audio, setAudio] = useState({
    enabled: false,
    url: '',
    name: '',
    volume: 80,
    fadeIn: true,
    fadeOut: true,
  });

  const [layers, setLayers] = useState([
    { id: 'card', name: 'Card NFT', type: 'card', visible: true, duration: 5, transition: 'fade' },
  ]);

  const updateConfig = (key, value) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const updateAudio = (key, value) => {
    setAudio(prev => ({ ...prev, [key]: value }));
  };

  const handleAudioUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      toast.error("Selecione um arquivo de áudio válido");
      return;
    }
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setAudio(prev => ({
        ...prev,
        url: file_url,
        name: file.name,
        enabled: true,
      }));
      toast.success("Áudio carregado!");
    } catch (err) {
      toast.error("Erro ao enviar áudio");
    }
    setUploading(false);
  };

  const addLayer = (type) => {
    const newLayer = {
      id: `layer-${Date.now()}`,
      name: type === 'text' ? 'Texto' : type === 'image' ? 'Imagem' : 'Overlay',
      type,
      visible: true,
      duration: 3,
      transition: 'fade',
      content: '',
    };
    setLayers(prev => [...prev, newLayer]);
  };

  const updateLayer = (id, key, value) => {
    setLayers(prev => prev.map(l => l.id === id ? { ...l, [key]: value } : l));
  };

  const removeLayer = (id) => {
    if (id === 'card') return;
    setLayers(prev => prev.filter(l => l.id !== id));
  };

  const handleLayerDragEnd = (result) => {
    if (!result.destination) return;
    const items = Array.from(layers);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    setLayers(items);
  };

  const handleExport = async (resolution) => {
    setGenerating(true);
    try {
      const exportConfig = {
        cardData,
        config: { ...config, resolution },
        audio,
        layers,
        exportedAt: new Date().toISOString(),
      };
      
      const blob = new Blob([JSON.stringify(exportConfig, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nft-video-${resolution}-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast.success(`Configuração exportada em ${resolution}!`);
    } catch (err) {
      toast.error("Erro ao exportar");
    }
    setGenerating(false);
  };

  const totalDuration = layers.reduce((acc, l) => acc + (l.visible ? l.duration : 0), 0);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Video className="w-4 h-4" />
          Gerar Vídeo
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-[#111118] border-gray-800">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Video className="w-5 h-5 text-purple-500" />
            Gerador de Vídeo Social
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="config" className="mt-4">
          <TabsList className="w-full justify-start bg-[#0a0a0f]">
            <TabsTrigger value="config">
              <Settings2 className="w-4 h-4 mr-2" />
              Configuração
            </TabsTrigger>
            <TabsTrigger value="layers">
              <Layers className="w-4 h-4 mr-2" />
              Camadas
            </TabsTrigger>
            <TabsTrigger value="audio">
              <Music className="w-4 h-4 mr-2" />
              Áudio
            </TabsTrigger>
            <TabsTrigger value="export">
              <Download className="w-4 h-4 mr-2" />
              Exportar
            </TabsTrigger>
          </TabsList>

          {/* Config Tab */}
          <TabsContent value="config" className="mt-4 space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <Label>Duração Total</Label>
                    <span className="text-sm text-purple-400">{totalDuration}s</span>
                  </div>
                  <Slider
                    value={[config.duration]}
                    onValueChange={([v]) => updateConfig('duration', v)}
                    min={1}
                    max={30}
                    step={1}
                  />
                  <p className="text-xs text-gray-500 mt-1">1-30 segundos</p>
                </div>

                <div>
                  <Label>Resolução</Label>
                  <Select value={config.resolution} onValueChange={(v) => updateConfig('resolution', v)}>
                    <SelectTrigger className="mt-2 bg-[#0a0a0f] border-gray-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RESOLUTIONS.map(res => (
                        <SelectItem key={res.id} value={res.id}>
                          {res.name} ({res.width}x{res.height})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>FPS</Label>
                  <Select value={String(config.fps)} onValueChange={(v) => updateConfig('fps', Number(v))}>
                    <SelectTrigger className="mt-2 bg-[#0a0a0f] border-gray-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="24">24 fps (Cinema)</SelectItem>
                      <SelectItem value="30">30 fps (Padrão)</SelectItem>
                      <SelectItem value="60">60 fps (Suave)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                  <div>
                    <Label>Loop Infinito</Label>
                    <p className="text-xs text-gray-500">Vídeo repete continuamente</p>
                  </div>
                  <Switch
                    checked={config.loop}
                    onCheckedChange={(v) => updateConfig('loop', v)}
                  />
                </div>
              </div>

              <div className="bg-[#0a0a0f] rounded-xl p-4 border border-gray-700">
                <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                  <Play className="w-4 h-4 text-purple-500" />
                  Preview
                </h4>
                <div className="aspect-video bg-gray-900 rounded-lg flex items-center justify-center border border-gray-800">
                  <div className="text-center">
                    <Sparkles className="w-12 h-12 text-purple-500/50 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Preview do vídeo</p>
                    <p className="text-xs text-gray-600">{config.duration}s • {config.resolution}</p>
                  </div>
                </div>
                <div className="flex gap-2 mt-4">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setIsPlaying(!isPlaying)}
                  >
                    {isPlaying ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
                    {isPlaying ? 'Pausar' : 'Reproduzir'}
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Layers Tab */}
          <TabsContent value="layers" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-white">Camadas</h4>
                <p className="text-xs text-gray-500">Arraste para reordenar</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => addLayer('text')}>
                  <Plus className="w-4 h-4 mr-1" />
                  Texto
                </Button>
                <Button variant="outline" size="sm" onClick={() => addLayer('overlay')}>
                  <Plus className="w-4 h-4 mr-1" />
                  Overlay
                </Button>
              </div>
            </div>

            <DragDropContext onDragEnd={handleLayerDragEnd}>
              <Droppable droppableId="layers">
                {(provided) => (
                  <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                    {layers.map((layer, index) => (
                      <Draggable key={layer.id} draggableId={layer.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className={cn(
                              "p-4 rounded-lg border transition-all",
                              snapshot.isDragging
                                ? "bg-purple-500/20 border-purple-500"
                                : "bg-[#0a0a0f] border-gray-700"
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <div {...provided.dragHandleProps} className="cursor-grab text-gray-500 hover:text-gray-300">
                                <GripVertical className="w-4 h-4" />
                              </div>

                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <Input
                                    value={layer.name}
                                    onChange={(e) => updateLayer(layer.id, 'name', e.target.value)}
                                    className="h-8 bg-transparent border-gray-700 w-40"
                                  />
                                  <span className="text-xs text-purple-400 bg-purple-500/20 px-2 py-1 rounded">
                                    {layer.type}
                                  </span>
                                </div>

                                <div className="grid grid-cols-3 gap-3">
                                  <div>
                                    <Label className="text-xs text-gray-400">Duração</Label>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Input
                                        type="number"
                                        value={layer.duration}
                                        onChange={(e) => updateLayer(layer.id, 'duration', Number(e.target.value))}
                                        className="h-8 bg-transparent border-gray-700 w-16"
                                        min={1}
                                        max={30}
                                      />
                                      <span className="text-xs text-gray-500">s</span>
                                    </div>
                                  </div>

                                  <div>
                                    <Label className="text-xs text-gray-400">Transição</Label>
                                    <Select
                                      value={layer.transition}
                                      onValueChange={(v) => updateLayer(layer.id, 'transition', v)}
                                    >
                                      <SelectTrigger className="h-8 mt-1 bg-transparent border-gray-700">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {TRANSITIONS.map(t => (
                                          <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>

                                  <div className="flex items-end gap-2">
                                    <Switch
                                      checked={layer.visible}
                                      onCheckedChange={(v) => updateLayer(layer.id, 'visible', v)}
                                    />
                                    {layer.id !== 'card' && (
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => removeLayer(layer.id)}
                                        className="h-8 w-8 text-red-400 hover:text-red-300"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </DragDropContext>
          </TabsContent>

          {/* Audio Tab */}
          <TabsContent value="audio" className="mt-4 space-y-4">
            <div className="flex items-center justify-between p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <Music className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <Label>Música de Fundo</Label>
                  <p className="text-xs text-gray-500">Adicione áudio ao vídeo</p>
                </div>
              </div>
              <Switch
                checked={audio.enabled}
                onCheckedChange={(v) => updateAudio('enabled', v)}
              />
            </div>

            {audio.enabled && (
              <div className="space-y-4">
                <div>
                  <Label>Arquivo de Áudio</Label>
                  <label className="flex flex-col items-center gap-3 p-6 mt-2 border-2 border-dashed border-gray-700 rounded-xl cursor-pointer hover:border-purple-500/50 transition-colors bg-[#0a0a0f]">
                    <Upload className="w-8 h-8 text-gray-500" />
                    <span className="text-sm text-gray-400">
                      {uploading ? "Enviando..." : audio.name || "Clique para fazer upload (MP3, WAV)"}
                    </span>
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={handleAudioUpload}
                    />
                  </label>
                  {audio.url && (
                    <div className="mt-3 p-3 bg-[#0a0a0f] rounded-lg border border-gray-700">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-white truncate">{audio.name}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setAudio(prev => ({ ...prev, url: '', name: '' }))}
                          className="text-red-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      <audio src={audio.url} controls className="w-full mt-2 h-8" />
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <Label className="flex items-center gap-2">
                      {audio.volume > 0 ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                      Volume
                    </Label>
                    <span className="text-sm text-gray-400">{audio.volume}%</span>
                  </div>
                  <Slider
                    value={[audio.volume]}
                    onValueChange={([v]) => updateAudio('volume', v)}
                    max={100}
                    step={5}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center justify-between p-3 bg-[#0a0a0f] rounded-lg border border-gray-700">
                    <Label className="text-sm">Fade In</Label>
                    <Switch
                      checked={audio.fadeIn}
                      onCheckedChange={(v) => updateAudio('fadeIn', v)}
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 bg-[#0a0a0f] rounded-lg border border-gray-700">
                    <Label className="text-sm">Fade Out</Label>
                    <Switch
                      checked={audio.fadeOut}
                      onCheckedChange={(v) => updateAudio('fadeOut', v)}
                    />
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Export Tab */}
          <TabsContent value="export" className="mt-4 space-y-4">
            <div className="text-center py-4">
              <h4 className="font-medium text-white mb-2">Escolha a Resolução de Exportação</h4>
              <p className="text-sm text-gray-400">Selecione a qualidade do vídeo final</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {RESOLUTIONS.map(res => (
                <button
                  key={res.id}
                  onClick={() => handleExport(res.id)}
                  disabled={generating}
                  className={cn(
                    "p-6 rounded-xl border transition-all text-left",
                    "bg-[#0a0a0f] border-gray-700 hover:border-purple-500/50 hover:bg-purple-500/10",
                    generating && "opacity-50 cursor-not-allowed"
                  )}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <Download className="w-5 h-5 text-purple-500" />
                    <span className="font-bold text-white">{res.id.toUpperCase()}</span>
                  </div>
                  <p className="text-sm text-gray-400">{res.name}</p>
                  <p className="text-xs text-gray-500 mt-1">{res.width} x {res.height}</p>
                </button>
              ))}
            </div>

            <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
              <h4 className="font-medium text-purple-400 mb-2">Resumo da Exportação</h4>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>• Duração: {totalDuration} segundos</li>
                <li>• Camadas: {layers.filter(l => l.visible).length}</li>
                <li>• Áudio: {audio.enabled && audio.url ? 'Sim' : 'Não'}</li>
                <li>• FPS: {config.fps}</li>
                <li>• Loop: {config.loop ? 'Sim' : 'Não'}</li>
              </ul>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default SocialVideoGenerator;