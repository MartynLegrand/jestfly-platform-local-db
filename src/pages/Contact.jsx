import React, { useState } from 'react';
import { Mail, MessageSquare, Send, MapPin, Clock, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Contact() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    category: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!form.name || !form.email || !form.message) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Enviar email via integração
      await base44.integrations.Core.SendEmail({
        to: 'support@jestfly.com',
        subject: `[Contato] ${form.category}: ${form.subject || 'Sem assunto'}`,
        body: `
          <h2>Nova mensagem de contato</h2>
          <p><strong>Nome:</strong> ${form.name}</p>
          <p><strong>Email:</strong> ${form.email}</p>
          <p><strong>Categoria:</strong> ${form.category}</p>
          <p><strong>Assunto:</strong> ${form.subject}</p>
          <hr>
          <p><strong>Mensagem:</strong></p>
          <p>${form.message}</p>
        `,
      });

      setSubmitted(true);
      toast.success('Mensagem enviada com sucesso!');
    } catch (error) {
      toast.error('Erro ao enviar. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <PageShell title="Contato" subtitle="Fale conosco">
        <div className="max-w-2xl mx-auto">
          <GlassCard className="text-center py-12">
            <CheckCircle className="w-16 h-16 text-emerald-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-textPrimary mb-2">
              Mensagem Enviada!
            </h2>
            <p className="text-textSecondary mb-6">
              Recebemos sua mensagem e responderemos em breve.
            </p>
            <JButton onClick={() => setSubmitted(false)}>
              Enviar outra mensagem
            </JButton>
          </GlassCard>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title="Contato" subtitle="Estamos aqui para ajudar">
      <div className="max-w-4xl mx-auto">
        <div className="grid md:grid-cols-3 gap-6">
          {/* Contact Info */}
          <div className="space-y-4">
            <GlassCard>
              <Mail className="w-8 h-8 text-primary mb-3" />
              <h3 className="font-semibold text-textPrimary">Email</h3>
              <p className="text-sm text-textSecondary mt-1">
                support@jestfly.com
              </p>
            </GlassCard>

            <GlassCard>
              <MessageSquare className="w-8 h-8 text-primary mb-3" />
              <h3 className="font-semibold text-textPrimary">Chat</h3>
              <p className="text-sm text-textSecondary mt-1">
                Disponível no app para usuários logados
              </p>
            </GlassCard>

            <GlassCard>
              <Clock className="w-8 h-8 text-primary mb-3" />
              <h3 className="font-semibold text-textPrimary">Horário</h3>
              <p className="text-sm text-textSecondary mt-1">
                Seg-Sex: 9h às 18h (BRT)
              </p>
            </GlassCard>

            <GlassCard>
              <MapPin className="w-8 h-8 text-primary mb-3" />
              <h3 className="font-semibold text-textPrimary">Localização</h3>
              <p className="text-sm text-textSecondary mt-1">
                São Paulo, Brasil
              </p>
            </GlassCard>
          </div>

          {/* Contact Form */}
          <div className="md:col-span-2">
            <GlassCard>
              <h2 className="text-xl font-semibold text-textPrimary mb-6">
                Envie sua mensagem
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-textSecondary mb-1 block">
                      Nome *
                    </label>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Seu nome"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm text-textSecondary mb-1 block">
                      Email *
                    </label>
                    <Input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="seu@email.com"
                      required
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-textSecondary mb-1 block">
                      Categoria
                    </label>
                    <Select
                      value={form.category}
                      onValueChange={(value) => setForm({ ...form, category: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="support">Suporte Técnico</SelectItem>
                        <SelectItem value="billing">Pagamentos</SelectItem>
                        <SelectItem value="artist">Ser Artista</SelectItem>
                        <SelectItem value="partnership">Parcerias</SelectItem>
                        <SelectItem value="feedback">Sugestões</SelectItem>
                        <SelectItem value="other">Outro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm text-textSecondary mb-1 block">
                      Assunto
                    </label>
                    <Input
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      placeholder="Resumo do assunto"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm text-textSecondary mb-1 block">
                    Mensagem *
                  </label>
                  <Textarea
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Descreva sua dúvida ou mensagem..."
                    rows={6}
                    required
                  />
                </div>

                <JButton
                  type="submit"
                  glow
                  className="w-full"
                  disabled={isSubmitting}
                >
                  <Send className="w-4 h-4 mr-2" />
                  {isSubmitting ? 'Enviando...' : 'Enviar Mensagem'}
                </JButton>
              </form>
            </GlassCard>
          </div>
        </div>
      </div>
    </PageShell>
  );
}