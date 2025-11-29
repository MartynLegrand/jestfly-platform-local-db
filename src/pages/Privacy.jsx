import React from 'react';
import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";

export default function PrivacyPage() {
  return (
    <PageShell
      title="Política de Privacidade"
      subtitle="Última atualização: Novembro 2024"
    >
      <GlassCard className="p-6 md:p-8 max-w-4xl mx-auto prose prose-invert prose-sm">
        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">1. Informações que Coletamos</h2>
          <p className="text-textSecondary leading-relaxed mb-4">
            Coletamos informações que você nos fornece diretamente:
          </p>
          <ul className="list-disc pl-6 text-textSecondary space-y-1">
            <li><strong>Dados de conta:</strong> nome, email, senha</li>
            <li><strong>Perfil:</strong> foto, bio, links sociais</li>
            <li><strong>Conteúdo:</strong> posts, comentários, mensagens</li>
            <li><strong>Transações:</strong> compras, vendas, transferências</li>
            <li><strong>Preferências:</strong> configurações, notificações</li>
          </ul>
          <p className="text-textSecondary leading-relaxed mt-4">
            Também coletamos automaticamente:
          </p>
          <ul className="list-disc pl-6 text-textSecondary space-y-1">
            <li>Dados de uso e navegação</li>
            <li>Informações do dispositivo</li>
            <li>Endereço IP e localização aproximada</li>
            <li>Cookies e tecnologias similares</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">2. Como Usamos suas Informações</h2>
          <ul className="list-disc pl-6 text-textSecondary space-y-1">
            <li>Fornecer e melhorar nossos serviços</li>
            <li>Personalizar sua experiência</li>
            <li>Enviar comunicações e notificações</li>
            <li>Processar transações</li>
            <li>Prevenir fraudes e garantir segurança</li>
            <li>Cumprir obrigações legais</li>
            <li>Gerar estatísticas e análises (anonimizadas)</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">3. Compartilhamento de Dados</h2>
          <p className="text-textSecondary leading-relaxed mb-4">
            Não vendemos seus dados pessoais. Podemos compartilhar informações com:
          </p>
          <ul className="list-disc pl-6 text-textSecondary space-y-1">
            <li><strong>Prestadores de serviço:</strong> processamento de pagamentos, hospedagem, analytics</li>
            <li><strong>Outros usuários:</strong> informações do perfil público</li>
            <li><strong>Autoridades:</strong> quando exigido por lei</li>
            <li><strong>Parceiros:</strong> com seu consentimento expresso</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">4. Cookies e Tecnologias Similares</h2>
          <p className="text-textSecondary leading-relaxed mb-4">
            Utilizamos cookies para:
          </p>
          <ul className="list-disc pl-6 text-textSecondary space-y-1">
            <li><strong>Essenciais:</strong> funcionamento básico da plataforma</li>
            <li><strong>Preferências:</strong> lembrar suas configurações</li>
            <li><strong>Analytics:</strong> entender como você usa a plataforma</li>
            <li><strong>Marketing:</strong> personalizar anúncios (com consentimento)</li>
          </ul>
          <p className="text-textSecondary leading-relaxed mt-4">
            Você pode gerenciar cookies nas configurações do seu navegador ou nas preferências da plataforma.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">5. Seus Direitos (LGPD/GDPR)</h2>
          <p className="text-textSecondary leading-relaxed mb-4">
            Você tem direito a:
          </p>
          <ul className="list-disc pl-6 text-textSecondary space-y-1">
            <li><strong>Acesso:</strong> saber quais dados temos sobre você</li>
            <li><strong>Correção:</strong> corrigir dados imprecisos</li>
            <li><strong>Exclusão:</strong> solicitar remoção de seus dados</li>
            <li><strong>Portabilidade:</strong> exportar seus dados</li>
            <li><strong>Oposição:</strong> recusar certos tratamentos</li>
            <li><strong>Revogação:</strong> retirar consentimento dado anteriormente</li>
          </ul>
          <p className="text-textSecondary leading-relaxed mt-4">
            Para exercer esses direitos, acesse Configurações {'>'} Privacidade ou entre em contato conosco.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">6. Segurança</h2>
          <p className="text-textSecondary leading-relaxed">
            Implementamos medidas de segurança técnicas e organizacionais para proteger seus dados, incluindo:
          </p>
          <ul className="list-disc pl-6 mt-2 text-textSecondary space-y-1">
            <li>Criptografia em trânsito e em repouso</li>
            <li>Controles de acesso rigorosos</li>
            <li>Monitoramento de segurança</li>
            <li>Backups regulares</li>
            <li>Treinamento de equipe</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">7. Retenção de Dados</h2>
          <p className="text-textSecondary leading-relaxed">
            Mantemos seus dados enquanto sua conta estiver ativa ou conforme necessário para:
          </p>
          <ul className="list-disc pl-6 mt-2 text-textSecondary space-y-1">
            <li>Fornecer serviços solicitados</li>
            <li>Cumprir obrigações legais</li>
            <li>Resolver disputas</li>
            <li>Fazer cumprir nossos acordos</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">8. Menores de Idade</h2>
          <p className="text-textSecondary leading-relaxed">
            A plataforma é destinada a maiores de 18 anos. Não coletamos intencionalmente 
            dados de menores de idade. Se identificarmos uma conta de menor, tomaremos 
            medidas para excluí-la.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">9. Alterações nesta Política</h2>
          <p className="text-textSecondary leading-relaxed">
            Podemos atualizar esta política periodicamente. Alterações significativas serão 
            comunicadas por email ou notificação na plataforma. Recomendamos revisar 
            esta página regularmente.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-xl font-semibold text-textPrimary mb-4">10. Contato</h2>
          <p className="text-textSecondary leading-relaxed">
            Para questões sobre privacidade ou exercer seus direitos:
          </p>
          <ul className="list-none mt-2 text-textSecondary space-y-1">
            <li>Email: privacy@jestfly.com</li>
            <li>DPO: dpo@jestfly.com</li>
            <li>Através das configurações de privacidade na plataforma</li>
          </ul>
        </section>
      </GlassCard>
    </PageShell>
  );
}