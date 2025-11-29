import React from 'react';
import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";

export default function Privacy() {
  return (
    <PageShell title="Política de Privacidade" subtitle="Última atualização: Novembro 2024">
      <div className="max-w-4xl mx-auto">
        <GlassCard>
          <div className="prose prose-invert max-w-none space-y-6">
            <section>
              <h2 className="text-xl font-semibold text-textPrimary">1. Coleta de Dados</h2>
              <p className="text-textSecondary">
                Coletamos informações que você fornece diretamente, incluindo:
              </p>
              <ul className="text-textSecondary list-disc list-inside space-y-1">
                <li>Nome e email ao criar uma conta</li>
                <li>Informações de perfil que você adiciona</li>
                <li>Conteúdo que você publica ou envia</li>
                <li>Transações e atividades na plataforma</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">2. Uso dos Dados</h2>
              <p className="text-textSecondary">
                Usamos suas informações para:
              </p>
              <ul className="text-textSecondary list-disc list-inside space-y-1">
                <li>Fornecer e melhorar nossos serviços</li>
                <li>Personalizar sua experiência</li>
                <li>Enviar notificações importantes</li>
                <li>Processar transações</li>
                <li>Prevenir fraudes e abusos</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">3. Compartilhamento</h2>
              <p className="text-textSecondary">
                Não vendemos seus dados pessoais. Podemos compartilhar informações com:
              </p>
              <ul className="text-textSecondary list-disc list-inside space-y-1">
                <li>Prestadores de serviço que auxiliam na operação</li>
                <li>Parceiros de pagamento para processar transações</li>
                <li>Autoridades quando legalmente exigido</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">4. Cookies</h2>
              <p className="text-textSecondary">
                Utilizamos cookies e tecnologias similares para:
              </p>
              <ul className="text-textSecondary list-disc list-inside space-y-1">
                <li>Manter você logado</li>
                <li>Lembrar suas preferências</li>
                <li>Analisar uso da plataforma</li>
                <li>Melhorar nossos serviços</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">5. Seus Direitos</h2>
              <p className="text-textSecondary">
                Você tem direito a:
              </p>
              <ul className="text-textSecondary list-disc list-inside space-y-1">
                <li>Acessar seus dados pessoais</li>
                <li>Corrigir informações incorretas</li>
                <li>Solicitar exclusão de seus dados</li>
                <li>Exportar seus dados</li>
                <li>Revogar consentimento a qualquer momento</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">6. Segurança</h2>
              <p className="text-textSecondary">
                Implementamos medidas de segurança técnicas e organizacionais para 
                proteger seus dados contra acesso não autorizado, alteração ou destruição.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">7. Retenção</h2>
              <p className="text-textSecondary">
                Mantemos seus dados enquanto sua conta estiver ativa ou conforme 
                necessário para fornecer serviços. Após exclusão da conta, 
                dados são removidos em até 30 dias, exceto quando requerido por lei.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">8. Menores de Idade</h2>
              <p className="text-textSecondary">
                A plataforma é destinada a maiores de 18 anos. Não coletamos 
                intencionalmente dados de menores.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">9. Alterações</h2>
              <p className="text-textSecondary">
                Podemos atualizar esta política periodicamente. Notificaremos sobre 
                mudanças significativas por email ou notificação na plataforma.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-textPrimary">10. Contato</h2>
              <p className="text-textSecondary">
                Para questões sobre privacidade, contate nosso DPO (Data Protection Officer) 
                em: privacy@jestfly.com
              </p>
            </section>
          </div>
        </GlassCard>
      </div>
    </PageShell>
  );
}