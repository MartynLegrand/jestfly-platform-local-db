import React, { useState, useRef, useCallback, useEffect } from 'react';
import { cn } from "@/lib/utils";
import {
  Play, Pause, SkipBack, SkipForward, Plus, Trash2, 
  ChevronDown, ChevronRight, Diamond, Copy, Lock, Unlock,
  ZoomIn, ZoomOut, Layers
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Easing functions with bezier curves
const EASING_PRESETS = {
  linear: { name: 'Linear', curve: [0, 0, 1, 1] },
  easeIn: { name: 'Ease In', curve: [0.42, 0, 1, 1] },
  easeOut: { name: 'Ease Out', curve: [0, 0, 0.58, 1] },
  easeInOut: { name: 'Ease In/Out', curve: [0.42, 0, 0.58, 1] },
  easeInQuad: { name: 'Ease In Quad', curve: [0.55, 0.085, 0.68, 0.53] },
  easeOutQuad: { name: 'Ease Out Quad', curve: [0.25, 0.46, 0.45, 0.94] },
  easeInCubic: { name: 'Ease In Cubic', curve: [0.55, 0.055, 0.675, 0.19] },
  easeOutCubic: { name: 'Ease Out Cubic', curve: [0.215, 0.61, 0.355, 1] },
  easeInOutCubic: { name: 'Ease In/Out Cubic', curve: [0.645, 0.045, 0.355, 1] },
  easeInExpo: { name: 'Ease In Expo', curve: [0.95, 0.05, 0.795, 0.035] },
  easeOutExpo: { name: 'Ease Out Expo', curve: [0.19, 1, 0.22, 1] },
  easeInOutExpo: { name: 'Ease In/Out Expo', curve: [1, 0, 0, 1] },
  easeInBack: { name: 'Ease In Back', curve: [0.6, -0.28, 0.735, 0.045] },
  easeOutBack: { name: 'Ease Out Back', curve: [0.175, 0.885, 0.32, 1.275] },
  easeInOutBack: { name: 'Ease In/Out Back', curve: [0.68, -0.55, 0.265, 1.55] },
  bounce: { name: 'Bounce', curve: [0.175, 0.885, 0.32, 1.275] },
  elastic: { name: 'Elastic', curve: [0.68, -0.55, 0.265, 1.55] },
};

const PROPERTY_GROUPS = {
  transform: {
    label: 'Transformação',
    color: '#8B5CF6',
    properties: ['rotateX', 'rotateY', 'rotateZ', 'scale', 'translateX', 'translateY'],
  },
  effects: {
    label: 'Efeitos',
    color: '#3B82F6',
    properties: ['glassIntensity', 'borderGlow', 'glassDepth', 'parallaxIntensity'],
  },
  holographic: {
    label: 'Holográfico',
    color: '#10B981',
    properties: ['holoIntensity', 'sparkleAmount', 'primaryHue', 'rainbowSpeed'],
  },
  lighting: {
    label: 'Iluminação',
    color: '#F59E0B',
    properties: ['lightX', 'lightY', 'lightIntensity', 'ambientLight'],
  },
  opacity: {
    label: 'Opacidade',
    color: '#EF4444',
    properties: ['opacity', 'fadeIn', 'fadeOut'],
  },
};

const AnimationTimeline = ({
  duration = 4,
  fps = 30,
  keyframes = {},
  onKeyframesChange,
  onPlaybackChange,
  currentTime = 0,
  onTimeChange,
  isPlaying = false,
}) => {
  const timelineRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [expandedGroups, setExpandedGroups] = useState(['transform']);
  const [selectedKeyframe, setSelectedKeyframe] = useState(null);
  const [isDraggingKeyframe, setIsDraggingKeyframe] = useState(false);
  const [isDraggingPlayhead, setIsDraggingPlayhead] = useState(false);

  const totalFrames = duration * fps;
  const pixelsPerFrame = 4 * zoom;
  const timelineWidth = totalFrames * pixelsPerFrame;

  // Toggle group expansion
  const toggleGroup = (groupId) => {
    setExpandedGroups(prev =>
      prev.includes(groupId)
        ? prev.filter(g => g !== groupId)
        : [...prev, groupId]
    );
  };

  // Add keyframe at current time
  const addKeyframe = (property, time, value) => {
    const newKeyframes = { ...keyframes };
    if (!newKeyframes[property]) {
      newKeyframes[property] = [];
    }
    
    // Check if keyframe exists at this time
    const existingIndex = newKeyframes[property].findIndex(k => Math.abs(k.time - time) < 0.01);
    if (existingIndex >= 0) {
      newKeyframes[property][existingIndex] = { time, value, easing: 'easeInOut' };
    } else {
      newKeyframes[property].push({ time, value, easing: 'easeInOut' });
      newKeyframes[property].sort((a, b) => a.time - b.time);
    }
    
    onKeyframesChange?.(newKeyframes);
  };

  // Remove keyframe
  const removeKeyframe = (property, time) => {
    const newKeyframes = { ...keyframes };
    if (newKeyframes[property]) {
      newKeyframes[property] = newKeyframes[property].filter(k => Math.abs(k.time - time) > 0.01);
    }
    onKeyframesChange?.(newKeyframes);
    setSelectedKeyframe(null);
  };

  // Update keyframe
  const updateKeyframe = (property, oldTime, updates) => {
    const newKeyframes = { ...keyframes };
    if (newKeyframes[property]) {
      const index = newKeyframes[property].findIndex(k => Math.abs(k.time - oldTime) < 0.01);
      if (index >= 0) {
        newKeyframes[property][index] = { ...newKeyframes[property][index], ...updates };
        newKeyframes[property].sort((a, b) => a.time - b.time);
      }
    }
    onKeyframesChange?.(newKeyframes);
  };

  // Handle timeline click for playhead
  const handleTimelineClick = (e) => {
    if (isDraggingKeyframe) return;
    const rect = timelineRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    const x = e.clientX - rect.left;
    const newTime = Math.max(0, Math.min(duration, (x / timelineWidth) * duration));
    onTimeChange?.(newTime);
  };

  // Handle playhead drag
  const handlePlayheadMouseDown = (e) => {
    e.stopPropagation();
    setIsDraggingPlayhead(true);
  };

  useEffect(() => {
    if (!isDraggingPlayhead) return;

    const handleMouseMove = (e) => {
      const rect = timelineRef.current?.getBoundingClientRect();
      if (!rect) return;
      
      const x = e.clientX - rect.left;
      const newTime = Math.max(0, Math.min(duration, (x / timelineWidth) * duration));
      onTimeChange?.(newTime);
    };

    const handleMouseUp = () => {
      setIsDraggingPlayhead(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingPlayhead, duration, timelineWidth, onTimeChange]);

  // Time markers
  const timeMarkers = [];
  const markerInterval = zoom < 0.5 ? 1 : zoom < 1 ? 0.5 : 0.25;
  for (let t = 0; t <= duration; t += markerInterval) {
    timeMarkers.push(t);
  }

  // Render keyframe diamond
  const renderKeyframeDiamond = (property, keyframe, color) => {
    const x = (keyframe.time / duration) * timelineWidth;
    const isSelected = selectedKeyframe?.property === property && selectedKeyframe?.time === keyframe.time;

    return (
      <div
        key={`${property}-${keyframe.time}`}
        className={cn(
          "absolute top-1/2 -translate-y-1/2 w-3 h-3 cursor-pointer transition-transform hover:scale-125",
          isSelected && "scale-125"
        )}
        style={{ left: `${x}px`, transform: 'translateX(-50%) translateY(-50%) rotate(45deg)' }}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedKeyframe({ property, time: keyframe.time, ...keyframe });
        }}
      >
        <div
          className={cn(
            "w-full h-full rounded-sm",
            isSelected ? "ring-2 ring-white" : ""
          )}
          style={{ backgroundColor: color }}
        />
      </div>
    );
  };

  return (
    <div className="bg-[#0a0a0f] rounded-xl border border-gray-800 overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between p-3 border-b border-gray-800 bg-[#111118]">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onTimeChange?.(0)}
          >
            <SkipBack className="w-4 h-4" />
          </Button>
          <Button
            variant={isPlaying ? "default" : "ghost"}
            size="sm"
            onClick={() => onPlaybackChange?.(!isPlaying)}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onTimeChange?.(duration)}
          >
            <SkipForward className="w-4 h-4" />
          </Button>

          <div className="ml-4 px-3 py-1 bg-[#0a0a0f] rounded text-sm font-mono text-white">
            {currentTime.toFixed(2)}s / {duration}s
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setZoom(z => Math.max(0.25, z - 0.25))}>
            <ZoomOut className="w-4 h-4" />
          </Button>
          <span className="text-xs text-gray-400 w-12 text-center">{(zoom * 100).toFixed(0)}%</span>
          <Button variant="ghost" size="sm" onClick={() => setZoom(z => Math.min(4, z + 0.25))}>
            <ZoomIn className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex">
        {/* Property labels */}
        <div className="w-48 flex-shrink-0 border-r border-gray-800">
          {Object.entries(PROPERTY_GROUPS).map(([groupId, group]) => (
            <div key={groupId}>
              <button
                onClick={() => toggleGroup(groupId)}
                className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-gray-800/50 transition-colors"
              >
                {expandedGroups.includes(groupId) ? (
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                )}
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: group.color }} />
                <span className="text-sm font-medium text-gray-300">{group.label}</span>
              </button>

              {expandedGroups.includes(groupId) && (
                <div className="bg-[#0a0a0f]/50">
                  {group.properties.map(prop => (
                    <div
                      key={prop}
                      className="flex items-center justify-between px-3 py-1.5 pl-9 hover:bg-gray-800/30"
                    >
                      <span className="text-xs text-gray-400">{prop}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-5 w-5 p-0"
                        onClick={() => addKeyframe(prop, currentTime, 0)}
                      >
                        <Diamond className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Timeline area */}
        <div className="flex-1 overflow-x-auto">
          <div style={{ width: `${timelineWidth}px`, minWidth: '100%' }}>
            {/* Time ruler */}
            <div className="h-6 border-b border-gray-800 relative bg-[#111118]">
              {timeMarkers.map(t => (
                <div
                  key={t}
                  className="absolute top-0 h-full flex flex-col items-center"
                  style={{ left: `${(t / duration) * timelineWidth}px` }}
                >
                  <div className="w-px h-2 bg-gray-600" />
                  <span className="text-[10px] text-gray-500">{t.toFixed(1)}s</span>
                </div>
              ))}
            </div>

            {/* Tracks */}
            <div
              ref={timelineRef}
              className="relative"
              onClick={handleTimelineClick}
            >
              {Object.entries(PROPERTY_GROUPS).map(([groupId, group]) => (
                <div key={groupId}>
                  {/* Group header track */}
                  <div className="h-8 border-b border-gray-800/50 relative" />

                  {/* Property tracks */}
                  {expandedGroups.includes(groupId) && group.properties.map(prop => (
                    <div
                      key={prop}
                      className="h-6 border-b border-gray-800/30 relative bg-[#0a0a0f]/30"
                    >
                      {/* Keyframes */}
                      {keyframes[prop]?.map(kf => renderKeyframeDiamond(prop, kf, group.color))}
                    </div>
                  ))}
                </div>
              ))}

              {/* Playhead */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-red-500 cursor-ew-resize z-10"
                style={{ left: `${(currentTime / duration) * timelineWidth}px` }}
                onMouseDown={handlePlayheadMouseDown}
              >
                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 bg-red-500 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Keyframe editor panel */}
      {selectedKeyframe && (
        <div className="p-4 border-t border-gray-800 bg-[#111118]">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-white">
              Editar Keyframe: {selectedKeyframe.property}
            </h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => removeKeyframe(selectedKeyframe.property, selectedKeyframe.time)}
              className="text-red-400 hover:text-red-300"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label className="text-xs text-gray-400">Tempo</Label>
              <Input
                type="number"
                step="0.1"
                min="0"
                max={duration}
                value={selectedKeyframe.time}
                onChange={(e) => updateKeyframe(selectedKeyframe.property, selectedKeyframe.time, { time: parseFloat(e.target.value) })}
                className="mt-1 h-8 bg-[#0a0a0f] border-gray-700"
              />
            </div>
            <div>
              <Label className="text-xs text-gray-400">Valor</Label>
              <Input
                type="number"
                value={selectedKeyframe.value}
                onChange={(e) => updateKeyframe(selectedKeyframe.property, selectedKeyframe.time, { value: parseFloat(e.target.value) })}
                className="mt-1 h-8 bg-[#0a0a0f] border-gray-700"
              />
            </div>
            <div>
              <Label className="text-xs text-gray-400">Easing</Label>
              <Select
                value={selectedKeyframe.easing || 'easeInOut'}
                onValueChange={(v) => updateKeyframe(selectedKeyframe.property, selectedKeyframe.time, { easing: v })}
              >
                <SelectTrigger className="mt-1 h-8 bg-[#0a0a0f] border-gray-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(EASING_PRESETS).map(([key, preset]) => (
                    <SelectItem key={key} value={key}>{preset.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnimationTimeline;