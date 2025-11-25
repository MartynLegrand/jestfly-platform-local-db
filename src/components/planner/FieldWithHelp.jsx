import React, { useState } from 'react';
import { HelpCircle, ChevronDown, Lightbulb } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import VariablePicker from './VariablePicker';

// Field wrapper with label, help tooltip, and variable picker
export function FieldWrapper({ 
  label, 
  emoji,
  help, 
  tip,
  required,
  showVariablePicker = false, 
  onVariableSelect,
  children 
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-300 flex items-center gap-1.5">
          {emoji && <span>{emoji}</span>}
          {label}
          {required && <span className="text-red-400">*</span>}
          {help && (
            <Popover>
              <PopoverTrigger asChild>
                <button className="p-0.5 rounded hover:bg-gray-800">
                  <HelpCircle className="w-3.5 h-3.5 text-gray-500 hover:text-gray-300" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-3 bg-gray-900 border-gray-700 text-sm">
                <p className="text-gray-300">{help}</p>
                {tip && (
                  <div className="mt-2 pt-2 border-t border-gray-700 flex items-start gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-300">{tip}</p>
                  </div>
                )}
              </PopoverContent>
            </Popover>
          )}
        </label>
        {showVariablePicker && onVariableSelect && (
          <VariablePicker onSelect={onVariableSelect} />
        )}
      </div>
      {children}
    </div>
  );
}

// Smart Input field
export function SmartInput({ 
  label, 
  emoji,
  help, 
  tip,
  required,
  value, 
  onChange, 
  placeholder,
  type = 'text',
  showVariablePicker = true,
  className,
  ...props 
}) {
  const handleVariableSelect = (variable) => {
    onChange({ target: { value: (value || '') + variable } });
  };

  return (
    <FieldWrapper 
      label={label} 
      emoji={emoji}
      help={help} 
      tip={tip}
      required={required}
      showVariablePicker={showVariablePicker}
      onVariableSelect={handleVariableSelect}
    >
      <Input
        type={type}
        value={value || ''}
        onChange={onChange}
        placeholder={placeholder}
        className={cn(
          "bg-gray-800 border-gray-700 text-white placeholder:text-gray-500",
          className
        )}
        {...props}
      />
    </FieldWrapper>
  );
}

// Smart Textarea field
export function SmartTextarea({ 
  label, 
  emoji,
  help, 
  tip,
  required,
  value, 
  onChange, 
  placeholder,
  rows = 4,
  showVariablePicker = true,
  className,
  ...props 
}) {
  const handleVariableSelect = (variable) => {
    onChange({ target: { value: (value || '') + variable } });
  };

  return (
    <FieldWrapper 
      label={label} 
      emoji={emoji}
      help={help}
      tip={tip} 
      required={required}
      showVariablePicker={showVariablePicker}
      onVariableSelect={handleVariableSelect}
    >
      <Textarea
        value={value || ''}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        className={cn(
          "bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 text-sm",
          className
        )}
        {...props}
      />
    </FieldWrapper>
  );
}

// Smart Select field
export function SmartSelect({ 
  label, 
  emoji,
  help, 
  tip,
  required,
  value, 
  onChange, 
  options,
  placeholder = 'Selecione...',
  className,
}) {
  return (
    <FieldWrapper label={label} emoji={emoji} help={help} tip={tip} required={required}>
      <Select value={value || ''} onValueChange={onChange}>
        <SelectTrigger className={cn(
          "bg-gray-800 border-gray-700 text-white",
          className
        )}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="bg-gray-900 border-gray-700">
          {options.map(opt => (
            <SelectItem key={opt.value} value={opt.value}>
              <span className="flex items-center gap-2">
                {opt.emoji && <span>{opt.emoji}</span>}
                {opt.label}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldWrapper>
  );
}

// Smart Slider field
export function SmartSlider({ 
  label, 
  emoji,
  help, 
  tip,
  value, 
  onChange, 
  min = 0,
  max = 1,
  step = 0.1,
  showValue = true,
  valueLabel,
}) {
  return (
    <FieldWrapper label={label} emoji={emoji} help={help} tip={tip}>
      <div className="flex items-center gap-4">
        <Slider
          value={[value || 0.7]}
          onValueChange={([v]) => onChange(v)}
          min={min}
          max={max}
          step={step}
          className="flex-1"
        />
        {showValue && (
          <span className="text-sm font-mono text-gray-400 w-12 text-right">
            {valueLabel || value?.toFixed(1) || '0.7'}
          </span>
        )}
      </div>
    </FieldWrapper>
  );
}

// Toggle buttons for quick selection
export function ToggleButtons({ 
  label, 
  emoji,
  help,
  options, 
  value, 
  onChange,
  columns = 2,
}) {
  return (
    <FieldWrapper label={label} emoji={emoji} help={help}>
      <div className={cn("grid gap-2", `grid-cols-${columns}`)}>
        {options.map(opt => (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={cn(
              "p-3 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2",
              value === opt.value 
                ? "bg-primary/20 text-primary border-2 border-primary" 
                : "bg-gray-800 text-gray-400 border border-gray-700 hover:border-gray-600 hover:text-white"
            )}
          >
            {opt.emoji && <span>{opt.emoji}</span>}
            {opt.label}
          </button>
        ))}
      </div>
    </FieldWrapper>
  );
}

// Color picker field
export function ColorPicker({ label, emoji, help, value, onChange }) {
  const PRESET_COLORS = [
    { value: '#4F46E5', label: 'Roxo' },
    { value: '#8B5CF6', label: 'Violeta' },
    { value: '#EC4899', label: 'Rosa' },
    { value: '#EF4444', label: 'Vermelho' },
    { value: '#F59E0B', label: 'Laranja' },
    { value: '#10B981', label: 'Verde' },
    { value: '#06B6D4', label: 'Ciano' },
    { value: '#3B82F6', label: 'Azul' },
  ];

  return (
    <FieldWrapper label={label} emoji={emoji} help={help}>
      <div className="flex items-center gap-3">
        <div className="flex gap-1.5">
          {PRESET_COLORS.map(c => (
            <button
              key={c.value}
              onClick={() => onChange(c.value)}
              className={cn(
                "w-8 h-8 rounded-lg transition-all hover:scale-110",
                value === c.value && "ring-2 ring-white ring-offset-2 ring-offset-gray-900"
              )}
              style={{ backgroundColor: c.value }}
              title={c.label}
            />
          ))}
        </div>
        <input
          type="color"
          value={value || '#4F46E5'}
          onChange={(e) => onChange(e.target.value)}
          className="w-10 h-10 rounded-lg cursor-pointer border-0"
        />
      </div>
    </FieldWrapper>
  );
}

// Date/Time picker
export function DateTimePicker({ label, emoji, help, value, onChange, type = 'datetime-local' }) {
  return (
    <FieldWrapper label={label} emoji={emoji} help={help}>
      <Input
        type={type}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className="bg-gray-800 border-gray-700 text-white"
      />
    </FieldWrapper>
  );
}