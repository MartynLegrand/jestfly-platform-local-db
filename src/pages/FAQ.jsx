import React, { useState } from 'react';
import { ChevronDown, Search, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import { Input } from "@/components/ui/input";

const FAQ_DATA = [
  {
    category: 'Geral',
    questions: [
      {
        q: 'O que é a Jestfly?',
        a: 'Jestfly é uma plataforma inovadora que conecta artistas e fãs através de NFTs, comunidade, streaming ao vivo, e uma economia gamificada baseada em JestCoins.',
      },
      {
        q: 'Como criar uma conta?',
        a: 'Clique em "Entrar" no canto superior direito e siga as instruções para criar sua conta com email ou redes sociais.',
      },
      {
        q: 'A plataforma é gratuita?',
        a: 'Sim, criar conta e usar recursos básicos é gratuito. Alguns recursos premium podem exigir JestCoins ou assinaturas.',
      },
    ],
  },
  {
    category: 'JestCoins',
    questions: [
      {
        q: 'O que são JestCoins?',
        a: 'JestCoins (JC) são a moeda virtual interna da Jestfly, usada para compras, gorjetas, staking e participação na economia da plataforma.',
      },
      {
        q: 'Como ganhar JestCoins?',
        a: 'Você ganha JC participando de missões diárias, completando desafios, fazendo staking de NFTs, recebendo gorjetas, indicando amigos, e muito mais.',
      },
      {
        q: 'JestCoins têm valor real?',
        a: 'JestCoins são moedas virtuais sem valor monetário real. Não podem ser convertidos em dinheiro ou transferidos para fora da plataforma.',
      },
    ],
  },
  {
    category: 'NFTs',
    questions: [
      {
        q: 'O que são NFTs na Jestfly?',
        a: 'NFTs (JestTokens) são colecionáveis digitais únicos criados por artistas. Podem ser cards, artes, passes de acesso, ou músicas exclusivas.',
      },
      {
        q: 'Como comprar NFTs?',
        a: 'Acesse o Marketplace, escolha o NFT desejado e compre usando JestCoins. Você pode também participar de leilões.',
      },
      {
        q: 'O que é staking de NFT?',
        a: 'Staking permite "bloquear" seus NFTs para gerar JestCoins passivamente. Quanto mais raro o NFT e mais tempo em stake, maior o rendimento.',
      },
    ],
  },
  {
    category: 'Artistas',
    questions: [
      {
        q: 'Como me tornar um artista verificado?',
        a: 'Complete seu perfil, envie uma demo através da página de submissão, e aguarde a análise da nossa equipe.',
      },
      {
        q: 'Quais são os benefícios de ser artista?',
        a: 'Artistas verificados podem criar NFTs, fazer lives, receber bookings, ter fan clubs exclusivos, e receber royalties nas vendas.',
      },
      {
        q: 'Como recebo pagamentos?',
        a: 'Rendimentos acumulam na sua carteira em JestCoins. Artistas verificados têm acesso a opções de saque (quando disponível).',
      },
    ],
  },
  {
    category: 'Gamificação',
    questions: [
      {
        q: 'Como funciona o sistema de níveis?',
        a: 'Você ganha XP (pontos de experiência) realizando atividades. Ao acumular XP suficiente, sobe de nível e desbloqueia recompensas.',
      },
      {
        q: 'O que são Selos?',
        a: 'Selos são conquistas especiais que demonstram seu engajamento e status na comunidade. Selos mais altos dão acesso a benefícios exclusivos.',
      },
      {
        q: 'O que é o Battle Pass?',
        a: 'O Battle Pass é um passe de temporada com recompensas exclusivas. O passe gratuito oferece recompensas básicas, o premium desbloqueia todas.',
      },
    ],
  },
  {
    category: 'Suporte',
    questions: [
      {
        q: 'Como reportar um problema?',
        a: 'Use o botão de suporte no canto inferior ou acesse as configurações para abrir um ticket de suporte.',
      },
      {
        q: 'Como denunciar conteúdo impróprio?',
        a: 'Clique nos três pontos (...) em qualquer post, perfil ou NFT e selecione "Denunciar". Nossa equipe analisará.',
      },
      {
        q: 'Como excluir minha conta?',
        a: 'Acesse Configurações > Segurança > Excluir Conta. Seus dados serão removidos em até 30 dias após a confirmação.',
      },
    ],
  },
];

export default function FAQ() {
  const [search, setSearch] = useState('');
  const [openItems, setOpenItems] = useState({});

  const toggleItem = (key) => {
    setOpenItems(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const filteredFAQ = FAQ_DATA.map(category => ({
    ...category,
    questions: category.questions.filter(q =>
      q.q.toLowerCase().includes(search.toLowerCase()) ||
      q.a.toLowerCase().includes(search.toLowerCase())
    ),
  })).filter(category => category.questions.length > 0);

  return (
    <PageShell 
      title="Perguntas Frequentes" 
      subtitle="Encontre respostas para as dúvidas mais comuns"
    >
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-textSecondary" />
          <Input
            placeholder="Buscar perguntas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-12 h-12 text-lg"
          />
        </div>

        {/* FAQ Sections */}
        {filteredFAQ.length === 0 ? (
          <GlassCard className="text-center py-12">
            <HelpCircle className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-textSecondary">Nenhuma pergunta encontrada</p>
          </GlassCard>
        ) : (
          filteredFAQ.map((category, catIdx) => (
            <div key={category.category} className="space-y-2">
              <h2 className="text-lg font-semibold text-textPrimary mb-3">
                {category.category}
              </h2>
              
              {category.questions.map((item, qIdx) => {
                const key = `${catIdx}-${qIdx}`;
                const isOpen = openItems[key];
                
                return (
                  <GlassCard key={key} padding="none" className="overflow-hidden">
                    <button
                      onClick={() => toggleItem(key)}
                      className="w-full flex items-center justify-between p-4 text-left hover:bg-white/5 transition-colors"
                    >
                      <span className="font-medium text-textPrimary pr-4">
                        {item.q}
                      </span>
                      <ChevronDown 
                        className={cn(
                          "w-5 h-5 text-textSecondary shrink-0 transition-transform",
                          isOpen && "rotate-180"
                        )} 
                      />
                    </button>
                    
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <div className="px-4 pb-4 text-textSecondary border-t border-white/5 pt-3">
                            {item.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </GlassCard>
                );
              })}
            </div>
          ))
        )}
      </div>
    </PageShell>
  );
}