"use client";

import { Button } from "@workspace/ui/components/button";
import { AlertTriangle, Loader2, MailCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { resendUserConfirmationAction } from "./email-confirmation-actions";

/**
 * Alerta vermelho exibido no painel enquanto o e-mail do usuário não for
 * confirmado. Oferece o reenvio da mensagem de confirmação.
 */
export function EmailConfirmationBanner({
  userId,
  email,
}: {
  userId: string;
  email: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);

  const resend = () => {
    startTransition(async () => {
      const result = await resendUserConfirmationAction(userId);

      if (!result.ok) {
        toast.error(result.error ?? "Não foi possível reenviar o e-mail.");
        return;
      }

      setSent(true);
      toast.success(`Enviamos um novo link de confirmação para ${email}.`);
    });
  };

  return (
    <div
      className="border-destructive/40 bg-destructive/10 text-destructive flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 shrink-0" />
        <div className="text-sm">
          <p className="font-semibold">Confirme seu e-mail</p>
          <p className="text-destructive/90 mt-1">
            Enviamos uma mensagem de confirmação para{" "}
            <strong className="break-all">{email}</strong>. Confirme para
            liberar todos os recursos do painel.
            {sent && " Se não encontrar, verifique a caixa de spam."}
          </p>
        </div>
      </div>
      <Button
        className="shrink-0"
        disabled={isPending}
        onClick={resend}
        size="sm"
        type="button"
        variant="destructive"
      >
        {isPending ? <Loader2 className="animate-spin" /> : <MailCheck />}
        {sent ? "Reenviar novamente" : "Reenviar e-mail"}
      </Button>
    </div>
  );
}
