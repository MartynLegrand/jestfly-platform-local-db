import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JTextarea from "@/components/ui/JTextarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, MessageCircle, Clock, MapPin, CheckCircle } from "lucide-react";
import { toast } from "sonner";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    category: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.message) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    setIsSubmitting(true);
    try {
      await base44.integrations.Core.SendEmail({
        to: 'contato@jestfly.com',
        subject: `[Contato] ${formData.category || 'Geral'}: ${formData.subject || 'Sem assunto'}`,
        body: `
          <h3>Nova mensagem de contato</h3>
          <p><strong>Nome:</strong> ${formData.name}</p>
          <p><strong>Email:</strong> ${formData.email}</p>
          <p><strong>Categoria:</strong> ${formData.category || 'Não informada'}</p>
          <p><strong>Assunto:</strong> ${formData.subject || 'Não informado'}</p>
          <hr />
          <p><strong>Mensagem:</strong></p>
          <p>${formData.message.replace(/\n/g, '<br />')}</p>
        `,
      });

      setIsSubmitted(true);
      toast.success('Mensagem enviada com sucesso!');
    } catch (error) {
      toast.error('Erro ao enviar mensagem. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <PageShell title="Contato" subtitle="Fale conosco">
        <GlassCard className="p-8 max-w-2xl mx-auto text-center">
          <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="text-xl font-semibold text-textPrimary mb-2">Mensagem Enviada!</h2>
          <p className="text-textSecondary mb-6">
            Recebemos sua mensagem e responderemos em breve.
          </p>
          <JButton onClick={() => {
            setIsSubmitted(false);
            setFormData({ name: '', email: '', subject: '', category: '', message: '' });
          }}>
            Enviar outra mensagem
          </JButton>
        </GlassCard>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Contato"
      subtitle="Entre em contato conosco"
    >
      <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
        {/* Contact Info */}
        <div className="space-y-4">
          <GlassCard className="p-5">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-primary/20 rounded-lg">
                <Mail className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="text-textPrimary font-medium">Email</h3>
                <p className="text-textSecondary text-sm">contato@jestfly.com</p>
                <p className="text-textSecondary text-sm">suporte@jestfly.com</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <MessageCircle className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h3 className="text-textPrimary font-medium">Chat</h3>
                <p className="text-textSecondary text-sm">Disponível na plataforma</p>
                <p className="text-textSecondary text-sm">para usuários logados</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-amber-500/20 rounded-lg">
                <Clock className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="text-textPrimary font-medium">Horário</h3>
                <p className="text-textSecondary text-sm">Seg - Sex: 9h às 18h</p>
                <p className="text-textSecondary text-sm">Resposta em até 24h</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-emerald-500/20 rounded-lg">
                <MapPin className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-textPrimary font-medium">Localização</h3>
                <p className="text-textSecondary text-sm">São Paulo, Brasil</p>
                <p className="text-textSecondary text-sm">100% Digital</p>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Contact Form */}
        <div className="md:col-span-2">
          <GlassCard className="p-6">
            <h2 className="text-lg font-semibold text-textPrimary mb-6">Envie sua mensagem</h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <JInput
                  label="Nome *"
                  placeholder="Seu nome"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
                <JInput
                  label="Email *"
                  type="email"
                  placeholder="seu@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-textSecondary mb-2">
                    Categoria
                  </label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger className="bg-surface border-borderSubtle">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="suporte">Suporte Técnico</SelectItem>
                      <SelectItem value="financeiro">Financeiro</SelectItem>
                      <SelectItem value="parcerias">Parcerias</SelectItem>
                      <SelectItem value="imprensa">Imprensa</SelectItem>
                      <SelectItem value="feedback">Feedback</SelectItem>
                      <SelectItem value="outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <JInput
                  label="Assunto"
                  placeholder="Sobre o que deseja falar?"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                />
              </div>

              <JTextarea
                label="Mensagem *"
                placeholder="Descreva sua dúvida, sugestão ou problema..."
                rows={6}
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                required
              />

              <div className="flex justify-end">
                <JButton
                  type="submit"
                  disabled={isSubmitting}
                  glow
                >
                  {isSubmitting ? 'Enviando...' : 'Enviar Mensagem'}
                </JButton>
              </div>
            </form>
          </GlassCard>
        </div>
      </div>
    </PageShell>
  );
}