import { confirmUserEmail } from "@workspace/db/users";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Confirmação de e-mail | Kianda Diversidade",
  description: "Confirme o e-mail cadastrado na Kianda Diversidade.",
};

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ token?: string }>;
};

export default async function ConfirmEmailPage({ searchParams }: Props) {
  const { token } = await searchParams;
  const user = token ? await confirmUserEmail(token) : null;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold sm:text-4xl">
        {user ? "E-mail confirmado!" : "Link inválido ou expirado"}
      </h1>
      <p className="text-muted-foreground mt-4 text-base leading-7 sm:text-lg">
        {user
          ? `Tudo certo${user.name ? `, ${user.name.split(" ")[0]}` : ""}! Seu endereço de e-mail foi confirmado.`
          : "Não encontramos um cadastro pendente para este link. Se você já confirmou, pode ignorar esta mensagem."}
      </p>
      <Link
        className="bg-primary text-primary-foreground mt-8 inline-flex h-11 items-center rounded-lg px-6 text-sm font-medium transition-opacity hover:opacity-90"
        href={user ? "/panel" : "/auth/login"}
      >
        {user ? "Ir para o painel" : "Fazer login"}
      </Link>
    </main>
  );
}
