import React, { useState } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, FileText, MessageSquare, Megaphone, Mail,
  ShoppingBag, Gift, Image, Music, Lightbulb, ChevronDown, Check
} from "lucide-react";
import { cn } from "@/lib/utils";

const PROMPT_TEMPLATES = {
  llm: [
    {
      id: 'blog_post',
      icon: FileText,
      label: 'Post de Blog',
      description: 'Cria um artigo completo sobre um tema',
      template: 'Escreva um post de blog completo sobre {{tema}}. Inclua:\n- Uma introdução cativante\n- 3-5 pontos principais\n- Exemplos práticos\n- Uma conclusão com call-to-action\n\nTom: profissional mas acessível\nTamanho: 500-800 palavras'
    },
    {
      id: 'social_post',
      icon: Megaphone,
      label: 'Post para Redes Sociais',
      description: 'Texto curto e engajador para redes',
      template: 'Crie um post para redes sociais sobre {{tema}}.\n\nRequisitos:\n- Máximo 280 caracteres\n- Use emojis relevantes\n- Inclua uma pergunta para gerar engajamento\n- Tom: casual e amigável'
    },
    {
      id: 'product_desc',
      icon: ShoppingBag,
      label: 'Descrição de Produto',
      description: 'Texto persuasivo para vender',
      template: 'Escreva uma descrição de produto atraente para: {{produto}}\n\nInclua:\n- Título chamativo\n- Benefícios principais (não apenas características)\n- Por que o cliente precisa disso\n- Call-to-action\n\nTom: persuasivo e entusiasmado'
    },
    {
      id: 'email_marketing',
      icon: Mail,
      label: 'Email Marketing',
      description: 'Email promocional ou informativo',
      template: 'Escreva um email marketing sobre {{assunto}}.\n\nEstrutura:\n- Assunto do email (máx 50 caracteres)\n- Saudação personalizada\n- Corpo do email (problema → solução → benefício)\n- Call-to-action claro\n- Assinatura\n\nTom: profissional e persuasivo'
    },
    {
      id: 'announcement',
      icon: Sparkles,
      label: 'Anúncio/Novidade',
      description: 'Comunicar algo novo e empolgante',
      template: 'Crie um anúncio empolgante sobre: {{novidade}}\n\nO anúncio deve:\n- Começar com algo que chame atenção\n- Explicar claramente o que é\n- Mostrar os benefícios\n- Criar urgência ou entusiasmo\n- Terminar com próximos passos\n\nTom: entusiasmado e positivo'
    },
    {
      id: 'faq_answer',
      icon: MessageSquare,
      label: 'Resposta FAQ',
      description: 'Responder dúvidas comuns',
      template: 'Responda esta pergunta frequente de forma clara e útil:\n\nPergunta: {{pergunta}}\n\nA resposta deve:\n- Ser direta e fácil de entender\n- Incluir exemplos se necessário\n- Antecipar dúvidas relacionadas\n- Ter tom amigável e prestativo'
    },
  ],
  image_gen: [
    {
      id: 'product_photo',
      icon: ShoppingBag,
      label: 'Foto de Produto',
      description: 'Imagem profissional de produto',
      template: 'Fotografia profissional de produto: {{produto}}. Fundo branco limpo, iluminação de estúdio suave, alta resolução, estilo comercial premium, sombras suaves, ângulo ligeiramente elevado, foco nítido'
    },
    {
      id: 'social_banner',
      icon: Megaphone,
      label: 'Banner para Redes',
      description: 'Imagem para posts e stories',
      template: 'Banner moderno para redes sociais sobre: {{tema}}. Cores vibrantes, design minimalista, espaço para texto, estilo contemporâneo, elementos gráficos abstratos, alta qualidade'
    },
    {
      id: 'album_cover',
      icon: Music,
      label: 'Capa de Álbum',
      description: 'Arte para música/NFT',
      template: 'Arte de capa de álbum musical: {{estilo}}. Estilo artístico único, cores dramáticas, composição impactante, atmosfera {{clima}}, qualidade de impressão, design icônico'
    },
    {
      id: 'nft_art',
      icon: Sparkles,
      label: 'Arte NFT',
      description: 'Arte digital colecionável',
      template: 'Arte digital NFT: {{conceito}}. Estilo {{estilo_arte}}, cores {{cores}}, altamente detalhado, composição única, iluminação cinematográfica, 4K, arte conceitual premium'
    },
    {
      id: 'avatar',
      icon: Image,
      label: 'Avatar/Perfil',
      description: 'Imagem de perfil estilizada',
      template: 'Avatar estilizado: {{descrição}}. Estilo {{estilo}} (ex: cartoon, anime, realista), cores vibrantes, fundo simples, expressão amigável, alta qualidade, adequado para foto de perfil'
    },
  ],
  community_post: [
    {
      id: 'question',
      icon: MessageSquare,
      label: 'Pergunta para Comunidade',
      description: 'Gerar discussão',
      template: '🤔 {{pergunta}}\n\nQueremos saber a opinião de vocês! Comentem abaixo 👇'
    },
    {
      id: 'announcement_post',
      icon: Megaphone,
      label: 'Anúncio',
      description: 'Novidade importante',
      template: '🎉 NOVIDADE!\n\n{{conteudo}}\n\nO que vocês acham? Estamos muito animados para compartilhar isso com vocês!'
    },
    {
      id: 'behind_scenes',
      icon: Lightbulb,
      label: 'Bastidores',
      description: 'Conteúdo exclusivo',
      template: '👀 Por trás das cenas...\n\n{{conteudo}}\n\nÉ assim que a mágica acontece! Querem ver mais conteúdo assim?'
    },
  ],
  email: [
    {
      id: 'welcome',
      icon: Sparkles,
      label: 'Boas-vindas',
      description: 'Email de boas-vindas',
      template: 'Olá {{user.name}}! 👋\n\nSeja muito bem-vindo(a) à nossa comunidade!\n\nEstamos muito felizes em ter você conosco. Aqui estão os próximos passos para aproveitar ao máximo:\n\n1. Complete seu perfil\n2. Explore nossos recursos\n3. Conecte-se com outros membros\n\nQualquer dúvida, é só responder este email!\n\nAbraços,\nEquipe'
    },
    {
      id: 'reminder',
      icon: Mail,
      label: 'Lembrete',
      description: 'Lembrar de algo',
      template: 'Olá {{user.name}},\n\nApenas um lembrete amigável sobre: {{assunto}}\n\n{{detalhes}}\n\nNão se esqueça! 😊\n\nAbraços'
    },
    {
      id: 'thank_you',
      icon: Gift,
      label: 'Agradecimento',
      description: 'Agradecer por algo',
      template: 'Olá {{user.name}}! 💜\n\nQueríamos agradecer por {{motivo}}!\n\nSua participação significa muito para nós e faz toda a diferença.\n\nComo forma de agradecimento, {{recompensa}}.\n\nMuito obrigado!\n\nCom carinho,\nEquipe'
    },
  ]
};

export default function PromptTemplates({ type = 'llm', onSelect, currentValue }) {
  const [expanded, setExpanded] = useState(false);
  const templates = PROMPT_TEMPLATES[type] || PROMPT_TEMPLATES.llm;

  return (
    <div className="space-y-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-primary/10 to-violet-500/10 border border-primary/20 hover:border-primary/40 transition-all"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-white">✨ Modelos Prontos</span>
        </div>
        <ChevronDown className={cn("w-4 h-4 text-gray-400 transition-transform", expanded && "rotate-180")} />
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-2 gap-2 pt-2">
              {templates.map(template => {
                const Icon = template.icon;
                const isActive = currentValue === template.template;
                
                return (
                  <button
                    key={template.id}
                    onClick={() => onSelect(template.template)}
                    className={cn(
                      "p-3 rounded-xl text-left transition-all group",
                      isActive 
                        ? "bg-primary/20 border-2 border-primary" 
                        : "bg-gray-800/50 border border-gray-700 hover:border-gray-600 hover:bg-gray-800"
                    )}
                  >
                    <div className="flex items-start gap-2">
                      <div className={cn(
                        "p-1.5 rounded-lg",
                        isActive ? "bg-primary/30 text-primary" : "bg-gray-700 text-gray-400 group-hover:text-white"
                      )}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn(
                          "text-sm font-medium truncate",
                          isActive ? "text-primary" : "text-white"
                        )}>
                          {template.label}
                        </p>
                        <p className="text-[10px] text-gray-500 line-clamp-2 mt-0.5">
                          {template.description}
                        </p>
                      </div>
                      {isActive && <Check className="w-4 h-4 text-primary flex-shrink-0" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}