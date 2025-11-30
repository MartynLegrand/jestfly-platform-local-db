import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, Loader2, Target, Layers, CheckCircle2, 
  X, ArrowRight, RefreshCw, Save
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

/**
 * RoadmapAIGenerator - Generates roadmap items using AI
 * Can generate full roadmaps, stages, or tasks from prompts
 */
export default function RoadmapAIGenerator({ 
  onGenerate, 
  onClose,
  parentId,
  targetType = 'roadmap' // 'roadmap', 'stage', 'task'
}) {
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [preview, setPreview] = useState(null);

  const typeLabels = {
    roadmap: { label: 'Roadmap Completo', description: 'Gera um roadmap com stages e tasks' },
    stage: { label: 'Stages', description: 'Gera stages para um roadmap existente' },
    task: { label: 'Tasks', description: 'Gera tasks para um stage existente' }
  };

  const generateItems = async () => {
    if (!prompt.trim()) return;
    
    setGenerating(true);
    setPreview(null);

    try {
      const systemPrompt = targetType === 'roadmap' 
        ? `Você é um gerente de projetos experiente. Dado o objetivo abaixo, gere um roadmap completo com stages e tasks.
           Retorne um JSON no formato:
           {
             "roadmap": {
               "title": "Nome do Roadmap",
               "description": "Descrição",
               "milestone": "MVP ou versão"
             },
             "stages": [
               {
                 "title": "Nome do Stage",
                 "description": "Descrição",
                 "status": "planned",
                 "category": "frontend|backend|ux|feature",
                 "tasks": [
                   {
                     "title": "Nome da Task",
                     "description": "Descrição",
                     "priority": "high|medium|low",
                     "category": "frontend|backend|ux|feature",
                     "estimated_hours": 4
                   }
                 ]
               }
             ]
           }`
        : targetType === 'stage'
        ? `Você é um gerente de projetos. Gere stages para o objetivo abaixo.
           Retorne JSON: { "stages": [{ "title": "", "description": "", "category": "", "status": "planned" }] }`
        : `Você é um desenvolvedor experiente. Gere tasks técnicas para implementar o objetivo.
           Retorne JSON: { "tasks": [{ "title": "", "description": "", "priority": "medium", "category": "feature", "estimated_hours": 2 }] }`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: `${systemPrompt}\n\nObjetivo: ${prompt}`,
        response_json_schema: {
          type: "object",
          properties: {
            roadmap: { type: "object" },
            stages: { type: "array" },
            tasks: { type: "array" }
          }
        }
      });

      setPreview(response);
    } catch (error) {
      toast.error('Erro ao gerar: ' + error.message);
    }

    setGenerating(false);
  };

  const handleSave = async () => {
    if (!preview) return;

    try {
      const user = await base44.auth.me();
      const email = user?.email;
      const createdItems = [];

      if (preview.roadmap) {
        // Create roadmap
        const roadmap = await base44.entities.RoadmapItem.create({
          ...preview.roadmap,
          item_type: 'roadmap',
          status: 'planned',
          record_status: 'active'
        });
        createdItems.push(roadmap);

        // Create stages
        if (preview.stages) {
          for (let i = 0; i < preview.stages.length; i++) {
            const stageData = preview.stages[i];
            const stage = await base44.entities.RoadmapItem.create({
              title: stageData.title,
              description: stageData.description,
              item_type: 'stage',
              status: stageData.status || 'planned',
              category: stageData.category || 'feature',
              parent_id: roadmap.id,
              order: i,
              record_status: 'active'
            });
            createdItems.push(stage);

            // Create tasks
            if (stageData.tasks) {
              for (let j = 0; j < stageData.tasks.length; j++) {
                const taskData = stageData.tasks[j];
                const task = await base44.entities.RoadmapItem.create({
                  title: taskData.title,
                  description: taskData.description,
                  item_type: 'task',
                  status: 'backlog',
                  priority: taskData.priority || 'medium',
                  category: taskData.category || 'feature',
                  estimated_hours: taskData.estimated_hours,
                  parent_id: stage.id,
                  order: j,
                  record_status: 'active'
                });
                createdItems.push(task);
              }
            }
          }
        }
      } else if (preview.stages && parentId) {
        // Create stages only
        for (let i = 0; i < preview.stages.length; i++) {
          const stageData = preview.stages[i];
          const stage = await base44.entities.RoadmapItem.create({
            ...stageData,
            item_type: 'stage',
            parent_id: parentId,
            order: i,
            record_status: 'active'
          });
          createdItems.push(stage);
        }
      } else if (preview.tasks && parentId) {
        // Create tasks only
        for (let i = 0; i < preview.tasks.length; i++) {
          const taskData = preview.tasks[i];
          const task = await base44.entities.RoadmapItem.create({
            ...taskData,
            item_type: 'task',
            parent_id: parentId,
            order: i,
            record_status: 'active'
          });
          createdItems.push(task);
        }
      }

      toast.success(`${createdItems.length} itens criados!`);
      onGenerate?.(createdItems);
      onClose?.();
    } catch (error) {
      toast.error('Erro ao salvar: ' + error.message);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden max-w-2xl w-full max-h-[85vh] overflow-y-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gradient-to-r from-purple-500/10 to-pink-500/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/20 border border-purple-500/30">
            <Sparkles className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className="font-semibold text-white">Gerar com IA</h2>
            <p className="text-xs text-gray-500">{typeLabels[targetType].description}</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg text-gray-400">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Prompt Input */}
        <div>
          <label className="text-sm text-gray-400 mb-1.5 block">
            Descreva o que você quer criar
          </label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              targetType === 'roadmap' 
                ? "Ex: Sistema de e-commerce com NFTs, marketplace, carteira digital e gamificação..."
                : targetType === 'stage'
                ? "Ex: Implementar sistema de pagamentos com Stripe e crypto..."
                : "Ex: Criar componente de card NFT com animações e efeitos 3D..."
            }
            className="bg-gray-800 border-gray-700"
            rows={4}
          />
        </div>

        {/* Generate Button */}
        <JButton 
          onClick={generateItems} 
          disabled={generating || !prompt.trim()}
          className="w-full"
        >
          {generating ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Gerando...</>
          ) : (
            <><Sparkles className="w-4 h-4 mr-2" /> Gerar {typeLabels[targetType].label}</>
          )}
        </JButton>

        {/* Preview */}
        <AnimatePresence>
          {preview && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Prévia Gerada
                </h3>
                <button
                  onClick={generateItems}
                  className="text-xs text-gray-400 hover:text-white flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Regenerar
                </button>
              </div>

              {/* Roadmap Preview */}
              {preview.roadmap && (
                <GlassCard padding="sm">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-4 h-4 text-primary" />
                    <span className="font-medium text-white">{preview.roadmap.title}</span>
                    {preview.roadmap.milestone && (
                      <JBadge variant="default" size="sm">{preview.roadmap.milestone}</JBadge>
                    )}
                  </div>
                  {preview.roadmap.description && (
                    <p className="text-xs text-gray-400">{preview.roadmap.description}</p>
                  )}
                </GlassCard>
              )}

              {/* Stages Preview */}
              {preview.stages && preview.stages.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <Layers className="w-3 h-3" />
                    {preview.stages.length} stages
                  </p>
                  {preview.stages.map((stage, i) => (
                    <GlassCard key={i} padding="sm">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs bg-gray-700 px-1.5 py-0.5 rounded">{i + 1}</span>
                        <span className="text-sm font-medium text-white">{stage.title}</span>
                        {stage.category && (
                          <JBadge variant="secondary" size="sm">{stage.category}</JBadge>
                        )}
                      </div>
                      {stage.description && (
                        <p className="text-xs text-gray-400 mb-2">{stage.description}</p>
                      )}
                      {stage.tasks && stage.tasks.length > 0 && (
                        <div className="pl-4 border-l border-gray-700 space-y-1 mt-2">
                          {stage.tasks.slice(0, 3).map((task, j) => (
                            <p key={j} className="text-xs text-gray-500 flex items-center gap-1">
                              <ArrowRight className="w-3 h-3" />
                              {task.title}
                            </p>
                          ))}
                          {stage.tasks.length > 3 && (
                            <p className="text-xs text-gray-600">+{stage.tasks.length - 3} mais</p>
                          )}
                        </div>
                      )}
                    </GlassCard>
                  ))}
                </div>
              )}

              {/* Tasks Preview */}
              {preview.tasks && preview.tasks.length > 0 && !preview.stages && (
                <div className="space-y-2">
                  <p className="text-xs text-gray-500">{preview.tasks.length} tasks</p>
                  {preview.tasks.map((task, i) => (
                    <GlassCard key={i} padding="sm">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3 h-3 text-gray-500" />
                        <span className="text-sm text-white">{task.title}</span>
                        {task.estimated_hours && (
                          <span className="text-xs text-gray-500 ml-auto">{task.estimated_hours}h</span>
                        )}
                      </div>
                    </GlassCard>
                  ))}
                </div>
              )}

              {/* Save Button */}
              <JButton onClick={handleSave} className="w-full" variant="success">
                <Save className="w-4 h-4 mr-2" /> Salvar no Roadmap
              </JButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}