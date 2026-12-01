"use client";

import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { MailPlus } from "lucide-react";
import { type FormEvent, useState, useTransition } from "react";
import { toast } from "sonner";
import { setUserEmailAction } from "@/app/panel/email-confirmation-actions";
import { LoadingButton } from "@/components/loading-button";

/**
 * Formulário exibido quando a conta não possui e-mail cadastrado.
 * O endereço informado passa pelo fluxo normal de confirmação.
 */
export function EmailRegistrationForm() {
  const [email, setEmail] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    startTransition(async () => {
      const result = await setUserEmailAction(email);

      if (!result.ok) {
        toast.error(result.error ?? "Não foi possível cadastrar o e-mail.");
        return;
      }

      toast.success("E-mail cadastrado! Confirme pelo link que enviamos.");
    });
  };

  return (
    <form className="flex w-full flex-col gap-4" onSubmit={handleSubmit}>
      <div className="grid gap-2">
        <Label htmlFor="account-email">E-mail</Label>
        <Input
          autoComplete="email"
          id="account-email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="voce@exemplo.com"
          required
          type="email"
          value={email}
        />
        <p className="text-muted-foreground text-xs">
          Enviaremos um link de confirmação para este endereço.
        </p>
      </div>

      <LoadingButton
        className="w-full sm:w-fit"
        loading={isPending}
        loadingText="Enviando..."
        type="submit"
      >
        <MailPlus />
        Cadastrar e-mail
      </LoadingButton>
    </form>
  );
}
