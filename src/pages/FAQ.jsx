import React, { useState } from 'react';
import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import JInput from "@/components/ui/JInput";
import { Search, ChevronDown, ChevronUp, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const FAQ_DATA = [
  {
    category: 'Geral',
    questions: [
      {
        q: 'O que é a Jestfly?',
        a: 'A Jestfly é uma plataforma inovadora que conecta artistas e fãs através de experiências digitais, NFTs, lives, rádio e uma economia gamificada com JestCoins.',
      },
      {
        q: 'Como faço para criar uma conta?',
        a: 'Clique em "Criar Conta" na página inicial, preencha seus dados e confirme seu email. Você receberá 100 JestCoins de bônus ao se cadastrar!',
      },
      {
        q: 'A plataforma é gratuita?',
        a: 'Sim! A maior parte dos recursos é gratuita. Alguns conteúdos exclusivos e NFTs podem ter custos em JestCoins ou moeda real.',
      },
    ],
  },
  {
    category: 'JestCoins',
    questions: [
      {
        q: 'O que são JestCoins (JC)?',
        a: 'JestCoins são a moeda virtual da plataforma. Você pode ganhar completando missões, subindo de nível, participando de eventos e indicando amigos.',
      },
      {
        q: 'Como ganhar JestCoins?',
        a: 'Login diário, completar missões, subir de nível, referral de amigos, vender NFTs, participar de airdrops e eventos especiais.',
      },
      {
        q: 'O que posso fazer com JestCoins?',
        a: 'Comprar NFTs, produtos na loja, ingressos para lives, dar tips para artistas, fazer staking e muito mais.',
      },
      {
        q: 'JestCoins têm valor real?',
        a: 'JestCoins são uma moeda interna da plataforma. O valor de conversão para moedas reais pode variar conforme políticas da plataforma.',
      },
    ],
  },
  {
    category: 'NFTs',
    questions: [
      {
        q: 'O que são NFTs na Jestfly?',
        a: 'NFTs são tokens únicos que representam obras de arte, colecionáveis, passes de acesso e outros itens digitais criados por artistas.',
      },
      {
        q: 'Como comprar um NFT?',
        a: 'Navegue pelo Marketplace, escolha um NFT e use JestCoins ou carteira Web3 para comprar. Alguns NFTs estão em leilão.',
      },
      {
        q: 'Posso criar meus próprios NFTs?',
        a: 'Artistas verificados podem criar NFTs no NFT Lab. Solicite verificação de artista nas configurações.',
      },
      {
        q: 'O que é staking de NFTs?',
        a: 'Staking permite "bloquear" seus NFTs para ganhar JestCoins passivamente. Quanto maior a raridade e tempo de lock, maior o rendimento.',
      },
    ],
  },
  {
    category: 'Lives & Rádio',
    questions: [
      {
        q: 'Como assistir lives?',
        a: 'Acesse a seção Lives para ver transmissões ao vivo. Algumas podem exigir ingresso ou NFT específico para acesso.',
      },
      {
        q: 'Como fazer uma live?',
        a: 'Artistas verificados podem criar lives na área de artista. Você receberá uma chave de stream para usar com OBS ou similar.',
      },
      {
        q: 'Como funciona a rádio?',
        a: 'A rádio toca músicas 24/7 com programação rotativa. Você pode votar em faixas, pular músicas e solicitar suas favoritas.',
      },
    ],
  },
  {
    category: 'Gamificação',
    questions: [
      {
        q: 'Como funciona o sistema de níveis?',
        a: 'Ganhe XP realizando ações na plataforma. Ao subir de nível, você ganha JestCoins, badges e desbloqueia benefícios.',
      },
      {
        q: 'O que são missões diárias?',
        a: 'Tarefas que resetam diariamente. Complete para ganhar XP, JestCoins e progredir no Selo de Verificação.',
      },
      {
        q: 'O que é o Selo de Verificação?',
        a: 'Um selo especial que mostra seu engajamento na plataforma. Complete requisitos para desbloquear diferentes níveis de selo.',
      },
    ],
  },
  {
    category: 'Comunidade',
    questions: [
      {
        q: 'Como interagir com outros usuários?',
        a: 'Siga artistas e fãs, comente em posts, envie mensagens diretas, participe de grupos e entre em fan clubs.',
      },
      {
        q: 'Como denunciar conteúdo impróprio?',
        a: 'Use o botão de denúncia disponível em posts, comentários e perfis. Nossa equipe analisará o caso.',
      },
      {
        q: 'O que são Fan Clubs?',
        a: 'Clubes exclusivos criados por artistas com conteúdo especial, benefícios e acesso prioritário para membros.',
      },
    ],
  },
  {
    category: 'Conta & Segurança',
    questions: [
      {
        q: 'Como alterar minha senha?',
        a: 'Acesse Configurações > Segurança. Você também pode ativar autenticação em duas etapas para maior proteção.',
      },
      {
        q: 'Posso exportar meus dados?',
        a: 'Sim! Em conformidade com GDPR, você pode exportar todos os seus dados em Configurações > Privacidade.',
      },
      {
        q: 'Como excluir minha conta?',
        a: 'Acesse Configurações > Privacidade > Excluir Conta. O processo leva 30 dias e pode ser cancelado.',
      },
    ],
  },
];

export default function FAQPage() {
  const [search, setSearch] = useState('');
  const [openItems, setOpenItems] = useState({});

  const toggleItem = (categoryIdx, questionIdx) => {
    const key = `${categoryIdx}-${questionIdx}`;
    setOpenItems(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const filteredData = FAQ_DATA.map(category => ({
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
      {/* Search */}
      <div className="max-w-2xl mx-auto mb-8">
        <JInput
          placeholder="Buscar pergunta..."
          icon={Search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* FAQ List */}
      <div className="max-w-3xl mx-auto space-y-6">
        {filteredData.length === 0 ? (
          <GlassCard className="p-8 text-center">
            <HelpCircle className="w-12 h-12 text-gray-500 mx-auto mb-4" />
            <p className="text-textSecondary">Nenhuma pergunta encontrada</p>
          </GlassCard>
        ) : (
          filteredData.map((category, catIdx) => (
            <GlassCard key={catIdx} className="p-4">
              <h2 className="text-lg font-semibold text-textPrimary mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                {category.category}
              </h2>
              <div className="space-y-2">
                {category.questions.map((item, qIdx) => {
                  const isOpen = openItems[`${catIdx}-${qIdx}`];
                  return (
                    <div key={qIdx} className="border border-borderSubtle rounded-lg overflow-hidden">
                      <button
                        onClick={() => toggleItem(catIdx, qIdx)}
                        className="w-full flex items-center justify-between p-4 text-left hover:bg-surface/50 transition-colors"
                      >
                        <span className="text-textPrimary font-medium pr-4">{item.q}</span>
                        {isOpen ? (
                          <ChevronUp className="w-5 h-5 text-primary shrink-0" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-textSecondary shrink-0" />
                        )}
                      </button>
                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                          >
                            <div className="px-4 pb-4 text-textSecondary">
                              {item.a}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          ))
        )}
      </div>
    </PageShell>
  );
}