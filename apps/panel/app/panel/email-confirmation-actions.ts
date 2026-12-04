"use server";

import {
  prepareUserEmailConfirmation,
  setUserEmail,
} from "@workspace/db/users";
import { revalidatePath } from "next/cache";
import { getCurrentDatabaseUser } from "@/lib/current-user";
import { isEmailConfigured, sendUserEmailConfirmation } from "@/lib/email";

export type ResendUserConfirmationResult = {
  ok: boolean;
  error?: string;
};

export type SetEmailResult = {
  ok: boolean;
  error?: string;
};

/**
 * Cadastra o e-mail informado pelo próprio usuário e dispara a confirmação.
 * Usado quando a conta não possui e-mail (ex.: login social sem e-mail).
 */
export async function setUserEmailAction(
  email: string,
): Promise<SetEmailResult> {
  try {
    const user = await getCurrentDatabaseUser();
    const { changed } = await setUserEmail(user.id, email);

    if (!changed) {
      return {
        ok: false,
        error: "Este já é o seu e-mail atual. Use o reenvio para confirmá-lo.",
      };
    }

    if (!isEmailConfigured()) {
      return {
        ok: false,
        error:
          "E-mail cadastrado, mas o envio não está configurado. Fale com um administrador.",
      };
    }

    const prepared = await prepareUserEmailConfirmation(user.id, {
      claim: true,
    });
    if (prepared?.status === "pending" && prepared.shouldSend) {
      await sendUserEmailConfirmation({
        to: prepared.email,
        name: prepared.name,
        token: prepared.token,
      });
    }

    revalidatePath("/panel", "layout");
    revalidatePath("/confirmar-email/pendente");
    return { ok: true };
  } catch (error) {
    console.error("Erro ao cadastrar e-mail do usuário", error);
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível cadastrar o e-mail.",
    };
  }
}

/**
 * Reenvia o e-mail de confirmação do endereço do usuário logado.
 * O usuário é identificado pela sessão, não por parâmetro.
 */
export async function resendUserConfirmationAction(
  userId: string,
): Promise<ResendUserConfirmationResult> {
  try {
    if (!isEmailConfigured()) {
      return {
        ok: false,
        error:
          "Envio de e-mail não configurado. Fale com um administrador do site.",
      };
    }

    const prepared = await prepareUserEmailConfirmation(userId);

    if (!prepared) {
      return {
        ok: false,
        error: "Não há e-mail cadastrado para confirmar.",
      };
    }

    if (prepared.status === "already_confirmed") {
      return { ok: false, error: "Este e-mail já está confirmado." };
    }

    // Reenvio explícito: o usuário pediu uma nova mensagem, então envia
    // mesmo que o token já exista.
    await sendUserEmailConfirmation({
      to: prepared.email,
      name: prepared.name,
      token: prepared.token,
    });

    revalidatePath("/panel", "layout");
    return { ok: true };
  } catch (error) {
    console.error("Erro ao reenviar confirmação de e-mail", error);
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível reenviar o e-mail de confirmação.",
    };
  }
}
