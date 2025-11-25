import React, { useState, useEffect } from 'react';
import { 
  Equal, NotEqual, ChevronRight, ChevronLeft, 
  ChevronsRight, ChevronsLeft, Type, Hash, ToggleLeft
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import VariablePicker from './VariablePicker';

const OPERATORS = [
  { value: "==", label: "é igual a", icon: Equal },
  { value: "!=", label: "é diferente de", icon: NotEqual },
  { value: ">", label: "é maior que", icon: ChevronRight },
  { value: "<", label: "é menor que", icon: ChevronLeft },
  { value: ">=", label: "é maior ou igual a", icon: ChevronsRight },
  { value: "<=", label: "é menor ou igual a", icon: ChevronsLeft },
  { value: "contains", label: "contém", icon: Type },
  { value: "exists", label: "existe", icon: ToggleLeft },
];

const COMMON_VARIABLES = [
  { value: "{{input}}", label: "Resultado Anterior" },
  { value: "{{user.email}}", label: "Email do Usuário" },
  { value: "{{user.balance}}", label: "Saldo JestCoin" },
  { value: "{{input.price}}", label: "Preço" },
  { value: "{{input.quantity}}", label: "Quantidade" },
];

export default function ConditionBuilder({ value, onChange }) {
  const [leftValue, setLeftValue] = useState('{{input}}');
  const [operator, setOperator] = useState('==');
  const [rightValue, setRightValue] = useState('');
  const [valueType, setValueType] = useState('text'); // 'text', 'number', 'boolean'

  // Parse existing condition on mount
  useEffect(() => {
    if (value) {
      // Try to parse simple conditions like "{{input}} > 100"
      const match = value.match(/^(.+?)\s*(==|!=|>=|<=|>|<|contains|exists)\s*(.*)$/);
      if (match) {
        setLeftValue(match[1].trim());
        setOperator(match[2]);
        setRightValue(match[3]?.trim() || '');
      }
    }
  }, []);

  // Build condition string when parts change
  useEffect(() => {
    let condition = '';
    if (operator === 'exists') {
      condition = `${leftValue} exists`;
    } else if (operator === 'contains') {
      condition = `${leftValue} contains "${rightValue}"`;
    } else {
      condition = `${leftValue} ${operator} ${rightValue}`;
    }
    onChange(condition);
  }, [leftValue, operator, rightValue]);

  const inputClass = "bg-gray-800 border-gray-700 text-white placeholder:text-gray-500";

  return (
    <div className="space-y-4 p-4 rounded-xl bg-gray-800/50 border border-gray-700">
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <span className="text-lg">🔀</span>
        <span className="font-medium">Construtor de Condição</span>
      </div>

      {/* Left side - What to check */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-gray-400 flex items-center gap-1">
          <span>📥</span> SE este valor...
        </label>
        <div className="flex gap-2">
          <Select value={leftValue} onValueChange={setLeftValue}>
            <SelectTrigger className={cn(inputClass, "flex-1")}>
              <SelectValue placeholder="Escolha um valor" />
            </SelectTrigger>
            <SelectContent>
              {COMMON_VARIABLES.map(v => (
                <SelectItem key={v.value} value={v.value}>{v.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <VariablePicker onSelect={setLeftValue} />
        </div>
        <p className="text-[10px] text-gray-500 font-mono bg-gray-900 px-2 py-1 rounded">
          {leftValue}
        </p>
      </div>

      {/* Operator - How to compare */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-gray-400 flex items-center gap-1">
          <span>⚖️</span> ...comparar como...
        </label>
        <div className="grid grid-cols-4 gap-1">
          {OPERATORS.map(op => {
            const Icon = op.icon;
            return (
              <button
                key={op.value}
                onClick={() => setOperator(op.value)}
                className={cn(
                  "p-2 rounded-lg text-xs flex flex-col items-center gap-1 transition-all",
                  operator === op.value 
                    ? "bg-primary text-white" 
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white"
                )}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate w-full text-center">{op.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right side - Value to compare to */}
      {operator !== 'exists' && (
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-400 flex items-center gap-1">
            <span>🎯</span> ...com este valor:
          </label>
          
          {/* Value type selector */}
          <div className="flex gap-1 mb-2">
            {[
              { type: 'text', label: 'Texto', icon: '📝' },
              { type: 'number', label: 'Número', icon: '🔢' },
              { type: 'boolean', label: 'Sim/Não', icon: '✅' },
            ].map(t => (
              <button
                key={t.type}
                onClick={() => setValueType(t.type)}
                className={cn(
                  "flex-1 py-1.5 px-2 rounded-lg text-xs transition-all flex items-center justify-center gap-1",
                  valueType === t.type 
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" 
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                )}
              >
                <span>{t.icon}</span> {t.label}
              </button>
            ))}
          </div>

          {valueType === 'boolean' ? (
            <div className="flex gap-2">
              <button
                onClick={() => setRightValue('true')}
                className={cn(
                  "flex-1 py-3 rounded-lg text-sm font-medium transition-all",
                  rightValue === 'true' 
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" 
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                )}
              >
                ✅ Sim / Verdadeiro
              </button>
              <button
                onClick={() => setRightValue('false')}
                className={cn(
                  "flex-1 py-3 rounded-lg text-sm font-medium transition-all",
                  rightValue === 'false' 
                    ? "bg-red-500/20 text-red-400 border border-red-500/30" 
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                )}
              >
                ❌ Não / Falso
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Input
                type={valueType === 'number' ? 'number' : 'text'}
                value={rightValue}
                onChange={(e) => setRightValue(e.target.value)}
                placeholder={valueType === 'number' ? 'Digite um número...' : 'Digite um texto...'}
                className={cn(inputClass, "flex-1")}
              />
              <VariablePicker onSelect={(v) => setRightValue(v)} />
            </div>
          )}
        </div>
      )}

      {/* Preview */}
      <div className="pt-3 border-t border-gray-700">
        <p className="text-xs text-gray-500 mb-1">📋 Resultado:</p>
        <div className="flex gap-2">
          <div className="flex-1 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <p className="text-xs text-emerald-400">✅ Se VERDADEIRO → Saída Verde</p>
          </div>
          <div className="flex-1 p-2 rounded-lg bg-red-500/10 border border-red-500/20">
            <p className="text-xs text-red-400">❌ Se FALSO → Saída Vermelha</p>
          </div>
        </div>
      </div>
    </div>
  );
}