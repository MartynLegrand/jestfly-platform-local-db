import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, ChevronDown, ChevronUp, Lightbulb, Info, Sparkles } from 'lucide-react';
import { cn } from "@/lib/utils";

/**
 * HelpBanner - Banner explicativo para ajudar usuários leigos
 * Mostra explicações claras sobre conceitos e como preencher campos
 */
export default function HelpBanner({ 
  title,
  description,
  tips = [],
  example,
  variant = "info", // info, tip, warning, success
  collapsible = true,
  defaultExpanded = false,
  className
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const variants = {
    info: {
      bg: "bg-blue-500/10 border-blue-500/20",
      icon: Info,
      iconColor: "text-blue-400",
      titleColor: "text-blue-300"
    },
    tip: {
      bg: "bg-amber-500/10 border-amber-500/20",
      icon: Lightbulb,
      iconColor: "text-amber-400",
      titleColor: "text-amber-300"
    },
    warning: {
      bg: "bg-orange-500/10 border-orange-500/20",
      icon: HelpCircle,
      iconColor: "text-orange-400",
      titleColor: "text-orange-300"
    },
    success: {
      bg: "bg-emerald-500/10 border-emerald-500/20",
      icon: Sparkles,
      iconColor: "text-emerald-400",
      titleColor: "text-emerald-300"
    }
  };

  const style = variants[variant];
  const Icon = style.icon;

  return (
    <div className={cn("rounded-xl border p-4", style.bg, className)}>
      <div 
        className={cn("flex items-start gap-3", collapsible && "cursor-pointer")}
        onClick={() => collapsible && setExpanded(!expanded)}
      >
        <div className={cn("p-2 rounded-lg bg-white/5", style.iconColor)}>
          <Icon className="w-4 h-4" />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h4 className={cn("font-medium text-sm", style.titleColor)}>{title}</h4>
            {collapsible && (
              <button className="text-gray-400 hover:text-white p-1">
                {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-1 leading-relaxed">{description}</p>
        </div>
      </div>

      <AnimatePresence>
        {(expanded || !collapsible) && (tips.length > 0 || example) && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
              {tips.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-gray-300 mb-2">💡 Dicas:</p>
                  <ul className="space-y-1.5">
                    {tips.map((tip, i) => (
                      <li key={i} className="text-xs text-gray-400 flex items-start gap-2">
                        <span className="text-primary">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {example && (
                <div>
                  <p className="text-xs font-medium text-gray-300 mb-2">📝 Exemplo:</p>
                  <div className="bg-black/30 rounded-lg px-3 py-2 text-xs text-gray-300 font-mono">
                    {example}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * FieldHelp - Tooltip de ajuda para campos individuais
 */
export function FieldHelp({ text, position = "top" }) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        type="button"
        className="text-gray-500 hover:text-gray-300 transition-colors"
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        onClick={(e) => { e.preventDefault(); setShow(!show); }}
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: position === "top" ? 5 : -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={cn(
              "absolute z-50 w-64 p-3 rounded-lg bg-gray-800 border border-gray-700 shadow-xl",
              position === "top" ? "bottom-full mb-2" : "top-full mt-2",
              "left-1/2 -translate-x-1/2"
            )}
          >
            <p className="text-xs text-gray-300 leading-relaxed">{text}</p>
            <div 
              className={cn(
                "absolute left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-800 border-gray-700 rotate-45",
                position === "top" ? "bottom-0 translate-y-1 border-r border-b" : "top-0 -translate-y-1 border-l border-t"
              )} 
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * NodeHelpConfig - Configurações de ajuda para cada tipo de node
 */
export const NODE_HELP_CONFIG = {
  // Triggers
  schedule: {
    title: "Gatilho Agendado",
    description: "Este node inicia o fluxo automaticamente em horários definidos. Perfeito para tarefas recorrentes como relatórios diários ou lembretes.",
    tips: [
      "Use 'Diário' para tarefas que repetem todo dia",
      "Configure o horário exato de execução",
      "O fluxo roda mesmo se você não estiver online"
    ],
    example: "Diário às 09:00 → Gera relatório de vendas",
    fields: {
      interval: "Escolha com que frequência o fluxo deve rodar: a cada hora, dia, semana ou mês.",
      time: "Horário exato em que o fluxo será executado."
    }
  },
  webhook_trigger: {
    title: "Gatilho por Webhook",
    description: "Inicia o fluxo quando recebe dados de outro sistema. Útil para integrar com outras ferramentas.",
    tips: [
      "Copie a URL gerada e cole no sistema externo",
      "Dados enviados ficam disponíveis em {{input}}"
    ]
  },
  
  // AI/LLM
  llm: {
    title: "Inteligência Artificial",
    description: "Usa IA para gerar textos, responder perguntas ou processar informações. É como ter um assistente virtual no seu fluxo.",
    tips: [
      "Seja específico no que quer que a IA faça",
      "Use {{input}} para incluir dados do node anterior",
      "Quanto mais contexto, melhor o resultado"
    ],
    example: "Escreva um post para Instagram sobre {{input.produto}} com tom descontraído",
    fields: {
      prompt: "Instrução para a IA. Diga exatamente o que ela deve fazer. Use {{input}} para incluir dados anteriores.",
      temperature: "Criatividade da IA: 0 = previsível e consistente, 1 = criativo e variado."
    }
  },
  image_gen: {
    title: "Gerar Imagem com IA",
    description: "Cria imagens únicas a partir de descrições em texto. Ideal para conteúdo visual, capas e artes.",
    tips: [
      "Descreva em detalhes: cores, estilo, objetos",
      "Mencione o estilo artístico desejado",
      "Evite descrições vagas como 'algo bonito'"
    ],
    example: "Uma paisagem futurista com prédios de cristal, céu roxo com duas luas, estilo cyberpunk",
    fields: {
      prompt: "Descreva a imagem que quer criar. Quanto mais detalhes, melhor o resultado.",
      style: "Estilo visual da imagem: realista, artístico, anime ou renderização 3D."
    }
  },
  
  // Entities
  note: {
    title: "Criar Nota",
    description: "Salva informações como uma nota no sistema. Perfeito para documentar resultados, ideias ou registros.",
    tips: [
      "Notas ficam salvas permanentemente",
      "Use para guardar resultados importantes",
      "Você pode acessar depois na aba Notas"
    ],
    fields: {
      title: "Título da nota - ajuda a encontrar depois.",
      content: "Conteúdo da nota. Use {{input}} para incluir dados do fluxo."
    }
  },
  store_item: {
    title: "Criar Produto na Loja",
    description: "Adiciona um novo produto à sua loja automaticamente. Ótimo para lançamentos em massa.",
    tips: [
      "Produtos são criados como rascunho",
      "Revise antes de publicar",
      "Use imagens de alta qualidade"
    ],
    fields: {
      title: "Nome do produto que aparecerá na loja.",
      description: "Descrição detalhada do produto.",
      price: "Preço em JestCoins.",
      item_type: "Tipo: digital (download), físico (entrega) ou NFT."
    }
  },
  nft: {
    title: "Criar NFT",
    description: "Cria um novo NFT na plataforma. Perfeito para coleções, passes de acesso ou itens exclusivos.",
    tips: [
      "Escolha a raridade com cuidado",
      "NFTs raros são mais valiosos",
      "Limite as edições para exclusividade"
    ],
    fields: {
      title: "Nome único do NFT.",
      rarity: "Raridade: comum, incomum, raro, épico ou lendário.",
      total_editions: "Quantas unidades existirão. Menos = mais exclusivo."
    }
  },
  airdrop: {
    title: "Criar Campanha de Airdrop",
    description: "Distribui recompensas para fãs automaticamente. Ótimo para engajamento e fidelização.",
    tips: [
      "Defina critérios claros para participar",
      "Limite a quantidade de claims",
      "Comunique bem a campanha"
    ],
    fields: {
      reward_type: "Tipo de recompensa: JestCoins, NFT ou item da loja.",
      reward_amount: "Quantidade da recompensa por pessoa.",
      max_claims: "Máximo de pessoas que podem participar."
    }
  },
  
  // Communication
  email: {
    title: "Enviar Email",
    description: "Envia um email automaticamente. Perfeito para notificações, confirmações ou comunicados.",
    tips: [
      "Use um assunto claro e direto",
      "Personalize com {{input.nome}}",
      "Teste antes de enviar em massa"
    ],
    fields: {
      to: "Email do destinatário. Use {{input.email}} para pegar do fluxo.",
      subject: "Assunto do email - o que aparece na caixa de entrada.",
      body: "Conteúdo do email. Pode usar HTML básico."
    }
  },
  user_notify: {
    title: "Notificar Usuário",
    description: "Envia uma notificação push para um usuário específico no app.",
    tips: [
      "Notificações aparecem no sino do app",
      "Seja breve e direto",
      "Use para avisos importantes"
    ],
    fields: {
      user_target: "ID ou email do usuário que receberá a notificação.",
      message: "Texto da notificação."
    }
  },
  
  // Logic
  condition: {
    title: "Condição (Se/Então)",
    description: "Cria uma bifurcação no fluxo. Se a condição for verdadeira, segue por um caminho; se não, por outro.",
    tips: [
      "Saída verde = condição verdadeira",
      "Saída vermelha = condição falsa",
      "Use para personalizar o fluxo"
    ],
    example: "{{input.valor}} > 100 → Se o valor for maior que 100",
    fields: {
      condition: "Expressão que será avaliada. Resultado: verdadeiro ou falso."
    }
  },
  delay: {
    title: "Aguardar",
    description: "Pausa o fluxo por um tempo antes de continuar. Útil para esperar processos ou dar intervalos.",
    tips: [
      "Máximo de 30 segundos por delay",
      "Para esperas longas, use agendamento"
    ],
    fields: {
      delay_seconds: "Quantidade de tempo para aguardar.",
      delay_unit: "Unidade: segundos, minutos ou horas."
    }
  },
  transform: {
    title: "Transformar Dados",
    description: "Modifica os dados que passam pelo fluxo. Pode renomear campos, calcular valores ou formatar textos.",
    tips: [
      "Use JavaScript básico",
      "input contém os dados anteriores",
      "Retorne um objeto com os novos dados"
    ],
    example: "{ nome: input.title.toUpperCase(), preco: input.value * 1.1 }",
    fields: {
      transform: "Expressão JavaScript que transforma os dados."
    }
  },
  
  // Integration
  google_calendar: {
    title: "Google Calendar",
    description: "Integra com o Google Calendar para criar, listar ou atualizar eventos.",
    tips: [
      "Precisa autorizar o Google primeiro",
      "Eventos aparecem no seu calendário",
      "Pode adicionar participantes"
    ],
    fields: {
      calendar_action: "O que fazer: criar, listar, atualizar ou deletar evento.",
      event_title: "Título do evento no calendário.",
      event_datetime: "Data e hora do evento."
    }
  },
  webhook: {
    title: "Chamar API Externa",
    description: "Envia dados para outro sistema via HTTP. Útil para integrar com qualquer serviço web.",
    tips: [
      "Verifique a documentação da API",
      "Use headers para autenticação",
      "Teste a URL antes"
    ],
    fields: {
      url: "Endereço completo da API (começa com https://)",
      method: "Tipo de requisição: GET para buscar, POST para enviar dados.",
      headers: "Cabeçalhos HTTP em formato JSON, como autenticação."
    }
  }
};

export function getNodeHelp(nodeType) {
  return NODE_HELP_CONFIG[nodeType] || {
    title: "Node",
    description: "Configure este node para seu fluxo.",
    tips: []
  };
}