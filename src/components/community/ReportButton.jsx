import React, { useState } from 'react';
import { Flag, AlertTriangle } from 'lucide-react';
import JButton from "@/components/ui/JButton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { contentModerationService } from "@/components/services/ContentModerationService";
import { toast } from "sonner";

const REPORT_REASONS = [
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Assédio ou Bullying' },
  { value: 'inappropriate', label: 'Conteúdo Inapropriado' },
  { value: 'copyright', label: 'Violação de Direitos Autorais' },
  { value: 'other', label: 'Outro' },
];

export default function ReportButton({ contentType, contentId, userId }) {
  const [showModal, setShowModal] = useState(false);
  const [reason, setReason] = useState('spam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!reason) {
      toast.error('Selecione um motivo');
      return;
    }

    setSubmitting(true);
    try {
      await contentModerationService.reportContent(userId, {
        contentType,
        contentId,
        reason,
        details,
      });

      toast.success('Denúncia enviada. Nossa equipe irá revisar.');
      setShowModal(false);
      setReason('spam');
      setDetails('');
    } catch (error) {
      toast.error(error.message);
    }
    setSubmitting(false);
  };

  return (
    <>
      <JButton
        variant="ghost"
        size="sm"
        onClick={() => setShowModal(true)}
      >
        <Flag className="w-4 h-4 mr-1" />
        Denunciar
      </JButton>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="bg-surface border-borderSubtle">
          <DialogHeader>
            <DialogTitle className="text-textPrimary flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              Denunciar Conteúdo
            </DialogTitle>
            <DialogDescription className="text-textSecondary">
              Ajude-nos a manter a comunidade segura. Sua denúncia será revisada pela equipe.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div>
              <Label>Motivo da denúncia</Label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_REASONS.map(r => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Detalhes (opcional)</Label>
              <Textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Forneça mais informações sobre o problema..."
                rows={4}
                className="mt-1"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <JButton
                variant="secondary"
                className="flex-1"
                onClick={() => setShowModal(false)}
              >
                Cancelar
              </JButton>
              <JButton
                variant="danger"
                className="flex-1"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? 'Enviando...' : 'Enviar Denúncia'}
              </JButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}