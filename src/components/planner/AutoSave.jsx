import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { Save, Loader2, Check, AlertCircle, Cloud, CloudOff } from "lucide-react";
import { cn } from "@/lib/utils";

// AutoSave status indicator component
export function AutoSaveIndicator({ status, lastSaved }) {
  const statusConfig = {
    idle: { icon: Cloud, text: 'Salvo', color: 'text-gray-500' },
    saving: { icon: Loader2, text: 'Salvando...', color: 'text-amber-400', spin: true },
    saved: { icon: Check, text: 'Salvo', color: 'text-emerald-400' },
    error: { icon: AlertCircle, text: 'Erro ao salvar', color: 'text-red-400' },
    offline: { icon: CloudOff, text: 'Offline', color: 'text-gray-500' }
  };

  const config = statusConfig[status] || statusConfig.idle;
  const Icon = config.icon;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-900/80 border border-gray-800"
    >
      <Icon className={cn("w-4 h-4", config.color, config.spin && "animate-spin")} />
      <span className={cn("text-xs font-medium", config.color)}>{config.text}</span>
      {lastSaved && status !== 'saving' && (
        <span className="text-[10px] text-gray-600">
          {new Date(lastSaved).toLocaleTimeString()}
        </span>
      )}
    </motion.div>
  );
}

// AutoSave hook
export function useAutoSave({
  data,
  onSave,
  interval = 30000, // 30 seconds default
  debounceMs = 2000, // 2 seconds after changes
  enabled = true
}) {
  const [status, setStatus] = useState('idle');
  const [lastSaved, setLastSaved] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);
  
  const lastDataRef = useRef(JSON.stringify(data));
  const timeoutRef = useRef(null);
  const intervalRef = useRef(null);
  const saveInProgressRef = useRef(false);

  // Detect changes
  useEffect(() => {
    const currentData = JSON.stringify(data);
    if (currentData !== lastDataRef.current) {
      setHasChanges(true);
      
      // Clear existing debounce timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      // Set new debounce timeout
      timeoutRef.current = setTimeout(() => {
        if (enabled && !saveInProgressRef.current) {
          performSave();
        }
      }, debounceMs);
    }
  }, [data, enabled, debounceMs]);

  // Periodic save interval
  useEffect(() => {
    if (!enabled) return;

    intervalRef.current = setInterval(() => {
      if (hasChanges && !saveInProgressRef.current) {
        performSave();
      }
    }, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled, interval, hasChanges]);

  // Save function
  const performSave = useCallback(async () => {
    if (saveInProgressRef.current) return;
    
    saveInProgressRef.current = true;
    setStatus('saving');

    try {
      await onSave(data);
      lastDataRef.current = JSON.stringify(data);
      setHasChanges(false);
      setLastSaved(Date.now());
      setStatus('saved');
      
      // Reset to idle after a moment
      setTimeout(() => setStatus('idle'), 2000);
    } catch (error) {
      console.error('AutoSave error:', error);
      setStatus('error');
      
      // Reset to idle after showing error
      setTimeout(() => setStatus('idle'), 3000);
    } finally {
      saveInProgressRef.current = false;
    }
  }, [data, onSave]);

  // Manual save trigger
  const saveNow = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    performSave();
  }, [performSave]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // Save before unload
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasChanges) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasChanges]);

  return {
    status,
    lastSaved,
    hasChanges,
    saveNow,
    isSaving: status === 'saving'
  };
}

// Component that wraps content with auto-save
export function AutoSaveProvider({ 
  children, 
  data, 
  onSave, 
  interval,
  debounceMs,
  enabled = true,
  showIndicator = true 
}) {
  const autoSave = useAutoSave({ data, onSave, interval, debounceMs, enabled });

  return (
    <>
      {children}
      {showIndicator && (
        <div className="fixed bottom-4 right-4 z-30">
          <AutoSaveIndicator status={autoSave.status} lastSaved={autoSave.lastSaved} />
        </div>
      )}
    </>
  );
}

export default AutoSaveIndicator;