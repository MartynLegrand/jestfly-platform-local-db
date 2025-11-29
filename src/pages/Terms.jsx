import React from 'react';
import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";

export default function TermsPage() {
  return (
    <PageShell
      title="Termos de Uso"
      subtitle="Última atualização: Novembro 2024"
    >
      <GlassCard className="p-6 md:p-8 max-w-4xl mx-auto prose prose-invert prose-sm">
        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">1. Aceitação dos Termos</h2>
          <p className="text-textSecondary leading-relaxed">
            Ao acessar e utilizar a plataforma Jestfly, você concorda com estes Termos de Uso. 
            Se não concordar com qualquer parte destes termos, não utilize nossos serviços.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">2. Descrição do Serviço</h2>
          <p className="text-textSecondary leading-relaxed">
            A Jestfly é uma plataforma digital que conecta artistas e fãs através de:
          </p>
          <ul className="list-disc pl-6 mt-2 text-textSecondary space-y-1">
            <li>NFTs e marketplace de colecionáveis digitais</li>
            <li>Sistema de economia virtual (JestCoins)</li>
            <li>Lives e transmissões de conteúdo</li>
            <li>Rádio e streaming de música</li>
            <li>Comunidade e interação social</li>
            <li>Gamificação e recompensas</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">3. Conta de Usuário</h2>
          <p className="text-textSecondary leading-relaxed">
            Para utilizar certos recursos, você deve criar uma conta. Você é responsável por:
          </p>
          <ul className="list-disc pl-6 mt-2 text-textSecondary space-y-1">
            <li>Manter a confidencialidade de suas credenciais</li>
            <li>Todas as atividades realizadas em sua conta</li>
            <li>Fornecer informações precisas e atualizadas</li>
            <li>Notificar imediatamente sobre uso não autorizado</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">4. Economia Virtual</h2>
          <p className="text-textSecondary leading-relaxed">
            JestCoins são uma moeda virtual da plataforma. Ao utilizá-los, você reconhece que:
          </p>
          <ul className="list-disc pl-6 mt-2 text-textSecondary space-y-1">
            <li>JestCoins não têm valor monetário fora da plataforma</li>
            <li>Não há garantia de conversão para moeda real</li>
            <li>Saldos podem ser ajustados em caso de fraude ou erro</li>
            <li>A Jestfly reserva-se o direito de modificar a economia</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">5. NFTs e Propriedade Digital</h2>
          <p className="text-textSecondary leading-relaxed">
            Ao adquirir NFTs na plataforma:
          </p>
          <ul className="list-disc pl-6 mt-2 text-textSecondary space-y-1">
            <li>Você adquire uma licença de uso, não direitos autorais</li>
            <li>Os criadores mantêm direitos sobre a obra original</li>
            <li>Revenda está sujeita às regras do marketplace</li>
            <li>Royalties podem ser aplicados em transações secundárias</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">6. Conteúdo do Usuário</h2>
          <p className="text-textSecondary leading-relaxed">
            Ao publicar conteúdo, você:
          </p>
          <ul className="list-disc pl-6 mt-2 text-textSecondary space-y-1">
            <li>Garante ter direitos sobre o conteúdo publicado</li>
            <li>Concede à Jestfly licença para exibir e distribuir</li>
            <li>É responsável por todo conteúdo que publica</li>
            <li>Concorda em não publicar conteúdo ilegal ou ofensivo</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">7. Condutas Proibidas</h2>
          <p className="text-textSecondary leading-relaxed">
            É estritamente proibido:
          </p>
          <ul className="list-disc pl-6 mt-2 text-textSecondary space-y-1">
            <li>Usar bots ou scripts para manipular a plataforma</li>
            <li>Criar múltiplas contas para fraudar o sistema</li>
            <li>Assediar, ameaçar ou discriminar outros usuários</li>
            <li>Publicar conteúdo ilegal, obsceno ou difamatório</li>
            <li>Violar direitos de propriedade intelectual</li>
            <li>Tentar hackear ou comprometer a segurança</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">8. Limitação de Responsabilidade</h2>
          <p className="text-textSecondary leading-relaxed">
            A Jestfly é fornecida "como está". Não garantimos:
          </p>
          <ul className="list-disc pl-6 mt-2 text-textSecondary space-y-1">
            <li>Funcionamento ininterrupto ou livre de erros</li>
            <li>Valorização de NFTs ou JestCoins</li>
            <li>Resultados específicos do uso da plataforma</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">9. Modificações</h2>
          <p className="text-textSecondary leading-relaxed">
            Reservamo-nos o direito de modificar estes termos a qualquer momento. 
            Alterações significativas serão comunicadas por email ou notificação na plataforma.
            O uso continuado após alterações constitui aceitação dos novos termos.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">10. Contato</h2>
          <p className="text-textSecondary leading-relaxed">
            Para dúvidas sobre estes termos, entre em contato:
          </p>
          <ul className="list-none mt-2 text-textSecondary space-y-1">
            <li>Email: legal@jestfly.com</li>
            <li>Através do formulário de contato na plataforma</li>
          </ul>
        </section>
      </GlassCard>
    </PageShell>
  );
}