import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Plus, Search, User, FileText, Bot, Mail, Gift, Store, 
  Calendar, Bell, Coins, Image, Type, Hash, Clock, Check
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// Available variables organized by category
const VARIABLE_CATEGORIES = {
  user: {
    label: "👤 Usuário Atual",
    icon: User,
    color: "amber",
    variables: [
      { key: "user.email", label: "Email do Usuário", icon: Mail },
      { key: "user.name", label: "Nome do Usuário", icon: User },
      { key: "user.id", label: "ID do Usuário", icon: Hash },
      { key: "user.balance", label: "Saldo JestCoin", icon: Coins },
      { key: "user.persona", label: "Tipo de Persona", icon: User },
    ]
  },
  previous: {
    label: "⬅️ Nó Anterior",
    icon: FileText,
    color: "blue",
    variables: [
      { key: "input", label: "Resultado Anterior (completo)", icon: FileText },
      { key: "input.text", label: "Texto do Resultado", icon: Type },
      { key: "input.data", label: "Dados do Resultado", icon: Hash },
      { key: "input.id", label: "ID do Resultado", icon: Hash },
      { key: "input.title", label: "Título do Resultado", icon: Type },
      { key: "input.url", label: "URL do Resultado", icon: FileText },
    ]
  },
  flow: {
    label: "🔄 Variáveis do Fluxo",
    icon: FileText,
    color: "emerald",
    variables: [
      { key: "flow.count", label: "Contador do Fluxo", icon: Hash },
      { key: "flow.step", label: "Passo Atual", icon: Hash },
      { key: "flow.started_at", label: "Início do Fluxo", icon: Clock },
    ]
  },
  ai: {
    label: "🤖 Respostas da IA",
    icon: Bot,
    color: "violet",
    variables: [
      { key: "ai.response", label: "Resposta da IA", icon: Bot },
      { key: "ai.image_url", label: "Imagem Gerada", icon: Image },
      { key: "ai.summary", label: "Resumo Gerado", icon: FileText },
      { key: "ai.tokens_used", label: "Tokens Usados", icon: Hash },
    ]
  },
  api: {
    label: "🔗 Respostas de API",
    icon: FileText,
    color: "slate",
    variables: [
      { key: "api.response", label: "Resposta da API", icon: FileText },
      { key: "api.status", label: "Status HTTP", icon: Hash },
      { key: "api.data", label: "Dados da Resposta", icon: Hash },
    ]
  },
  system: {
    label: "⚙️ Sistema",
    icon: Clock,
    color: "gray",
    variables: [
      { key: "now", label: "Data/Hora Atual", icon: Clock },
      { key: "today", label: "Data de Hoje", icon: Calendar },
      { key: "random", label: "Número Aleatório", icon: Hash },
      { key: "uuid", label: "UUID Único", icon: Hash },
    ]
  }
};

export default function VariablePicker({ onSelect, triggerClassName }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const allVariables = Object.entries(VARIABLE_CATEGORIES).flatMap(([catKey, cat]) =>
    cat.variables.map(v => ({ ...v, category: catKey, categoryLabel: cat.label, color: cat.color }))
  );

  const filtered = search 
    ? allVariables.filter(v => 
        v.label.toLowerCase().includes(search.toLowerCase()) ||
        v.key.toLowerCase().includes(search.toLowerCase())
      )
    : allVariables;

  const handleSelect = (variable) => {
    onSelect(`{{${variable.key}}}`);
    setOpen(false);
    setSearch('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button 
          type="button"
          className={cn(
            "p-1.5 rounded-lg bg-primary/20 hover:bg-primary/30 text-primary transition-colors",
            triggerClassName
          )}
          title="Inserir variável dinâmica"
        >
          <Plus className="w-4 h-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0 bg-gray-900 border-gray-700" align="end">
        <div className="p-3 border-b border-gray-800">
          <p className="text-sm font-medium text-white mb-2">📌 Inserir Variável</p>
          <p className="text-xs text-gray-400 mb-3">Clique para inserir um valor dinâmico</p>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar..."
              className="pl-8 h-8 text-sm bg-gray-800 border-gray-700 text-white"
            />
          </div>
        </div>
        
        <div className="max-h-64 overflow-y-auto p-2">
          {search ? (
            // Search results
            <div className="space-y-1">
              {filtered.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">Nenhuma variável encontrada</p>
              ) : (
                filtered.map(v => (
                  <VariableItem key={v.key} variable={v} onSelect={handleSelect} />
                ))
              )}
            </div>
          ) : (
            // Categorized view
            <div className="space-y-3">
              {Object.entries(VARIABLE_CATEGORIES).map(([key, cat]) => (
                <div key={key}>
                  <p className="text-xs text-gray-500 font-medium px-2 mb-1">{cat.label}</p>
                  <div className="space-y-0.5">
                    {cat.variables.map(v => (
                      <VariableItem key={v.key} variable={{ ...v, color: cat.color }} onSelect={handleSelect} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function VariableItem({ variable, onSelect }) {
  const Icon = variable.icon || Hash;
  const colorClasses = {
    amber: "bg-amber-500/20 text-amber-400",
    blue: "bg-blue-500/20 text-blue-400",
    violet: "bg-violet-500/20 text-violet-400",
    gray: "bg-gray-500/20 text-gray-400",
  };

  return (
    <button
      onClick={() => onSelect(variable)}
      className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-gray-800 transition-colors text-left group"
    >
      <div className={cn("p-1.5 rounded-md", colorClasses[variable.color] || colorClasses.gray)}>
        <Icon className="w-3 h-3" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-white truncate">{variable.label}</p>
        <p className="text-[10px] text-gray-500 font-mono">{`{{${variable.key}}}`}</p>
      </div>
      <Check className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
  );
}