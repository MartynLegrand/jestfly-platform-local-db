import React from 'react';
import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";

export default function Terms() {
  return (
    <PageShell title="Termos de Uso" subtitle="Última atualização: Novembro 2024">
      <div className="max-w-4xl mx-auto">
        <GlassCard>
          <div className="prose prose-invert max-w-none space-y-6">
            <section>
              <h2 className="text-xl font-semibold text-textPrimary">1. Aceitação dos Termos</h2>
              <p className="text-textSecondary">
                Ao acessar e usar a plataforma Jestfly, você concorda em cumprir e estar vinculado 
                aos seguintes termos e condições de uso.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">2. Descrição do Serviço</h2>
              <p className="text-textSecondary">
                Jestfly é uma plataforma de música e entretenimento que conecta artistas e fãs, 
                oferecendo recursos como NFTs, comunidade, streaming, e economia interna 
                baseada em JestCoins.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">3. Contas de Usuário</h2>
              <p className="text-textSecondary">
                Você é responsável por manter a confidencialidade de sua conta e senha. 
                Você concorda em aceitar responsabilidade por todas as atividades que 
                ocorram em sua conta.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">4. JestCoins e Economia Virtual</h2>
              <p className="text-textSecondary">
                JestCoins são uma moeda virtual interna sem valor monetário real. 
                Não são reembolsáveis e não podem ser convertidos em dinheiro real.
                A plataforma reserva-se o direito de modificar a economia virtual a qualquer momento.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">5. NFTs e Propriedade Digital</h2>
              <p className="text-textSecondary">
                Ao adquirir um NFT na plataforma, você adquire uma licença limitada para uso pessoal.
                Os direitos autorais permanecem com o criador original. 
                Revenda está sujeita a royalties conforme definido pelo artista.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">6. Conteúdo do Usuário</h2>
              <p className="text-textSecondary">
                Você mantém os direitos sobre o conteúdo que publica, mas concede à Jestfly 
                uma licença para usar, modificar e distribuir esse conteúdo na plataforma.
                É proibido postar conteúdo ilegal, ofensivo ou que viole direitos de terceiros.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">7. Proibições</h2>
              <ul className="text-textSecondary list-disc list-inside space-y-1">
                <li>Usar a plataforma para atividades ilegais</li>
                <li>Tentar hackear ou explorar vulnerabilidades</li>
                <li>Criar múltiplas contas para manipular sistemas</li>
                <li>Assediar outros usuários</li>
                <li>Distribuir spam ou conteúdo malicioso</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">8. Limitação de Responsabilidade</h2>
              <p className="text-textSecondary">
                Jestfly não se responsabiliza por perdas indiretas, incidentais ou consequenciais
                decorrentes do uso da plataforma. O serviço é fornecido "como está".
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">9. Modificações</h2>
              <p className="text-textSecondary">
                Reservamo-nos o direito de modificar estes termos a qualquer momento. 
                Alterações significativas serão comunicadas com antecedência.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">10. Contato</h2>
              <p className="text-textSecondary">
                Para dúvidas sobre estes termos, entre em contato através da página de suporte 
                ou pelo email: legal@jestfly.com
              </p>
            </section>
          </div>
        </GlassCard>
      </div>
    </PageShell>
  );
}