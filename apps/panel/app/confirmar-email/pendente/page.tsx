import { getUserEmailConfirmationState } from "@workspace/db/users";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmailConfirmationBanner } from "@/app/panel/email-confirmation-banner";
import { EmailRegistrationForm } from "@/app/panel/email-registration-form";
import { getAuthorizationContext } from "@/lib/authorization";
import { getCurrentDatabaseUser } from "@/lib/current-user";
import { isEmailConfigured } from "@/lib/email";
import { getPanelUrl } from "@/lib/panel-url";

export const metadata: Metadata = {
  title: "Confirme seu e-mail | Kianda Diversidade",
  description: "Confirme seu e-mail para acessar o painel.",
};

export const dynamic = "force-dynamic";

export default async function ConfirmEmailPendingPage() {
  const authorization = await getAuthorizationContext();
  if (!authorization) redirect(`${getPanelUrl()}/auth/login`);

  const user = await getCurrentDatabaseUser();
  const confirmation = await getUserEmailConfirmationState(user.id);

  // Já confirmado: nada a bloquear.
  if (confirmation?.isConfirmed) {
    redirect("/panel");
  }

  const hasEmail = Boolean(confirmation?.hasEmail && confirmation.email);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-6 px-4 py-24">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {hasEmail ? "Confirme seu e-mail" : "Cadastre seu e-mail"}
        </h1>
        {hasEmail ? (
          <p className="text-muted-foreground mt-4 text-base leading-7 sm:text-lg">
            Para acessar o painel da Kianda Diversidade, confirme o endereço{" "}
            <strong className="text-foreground break-all">
              {confirmation?.email}
            </strong>
            . Enviamos um link de confirmação para essa caixa de entrada.
          </p>
        ) : (
          <p className="text-muted-foreground mt-4 text-base leading-7 sm:text-lg">
            Sua conta ainda não tem um e-mail cadastrado. Informe um endereço
            para receber o link de confirmação e liberar o acesso ao painel.
          </p>
        )}
      </div>

      <div className="w-full">
        {hasEmail && confirmation?.email ? (
          <EmailConfirmationBanner
            email={confirmation.email}
            userId={user.id}
          />
        ) : (
          <div className="rounded-lg border bg-background p-5 sm:p-6">
            <EmailRegistrationForm />
          </div>
        )}
      </div>

      {!isEmailConfigured() && (
        <p className="text-muted-foreground text-center text-sm">
          O envio de e-mails não está configurado no momento. Fale com um
          administrador do site.
        </p>
      )}

      {hasEmail && (
        <p className="text-muted-foreground text-center text-sm">
          Não encontrou a mensagem? Verifique a caixa de spam ou reenvie o
          e-mail acima.
        </p>
      )}
    </main>
  );
}
