"use server";

import {
  deleteSubscriber,
  prepareConfirmationResend,
} from "@workspace/db/newsletter";
import { revalidatePath } from "next/cache";
import { PERMISSIONS, requirePermission } from "@/lib/authorization";
import { isEmailConfigured, sendNewsletterConfirmation } from "@/lib/email";

export type DeleteSubscriberResult = {
  ok: boolean;
  error?: string;
};

export type ResendConfirmationResult = {
  ok: boolean;
  error?: string;
};

export async function deleteSubscriberAction(
  id: string,
): Promise<DeleteSubscriberResult> {
  try {
    await requirePermission(PERMISSIONS.manageSite);

    if (!id) {
      return { ok: false, error: "Inscrito inválido." };
    }

    await deleteSubscriber(id);
  } catch (error) {
    console.error("Erro ao excluir inscrito da newsletter", error);
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível excluir o inscrito.",
    };
  }

  revalidatePath("/panel/blog/newsletter/subscribers");
  revalidatePath("/panel/blog/newsletter");
  return { ok: true };
}

/**
 * Reenvia o e-mail de confirmação de inscrição para um inscrito pendente.
 * Gera um token novo, invalidando o link do e-mail anterior.
 */
export async function resendConfirmationAction(
  id: string,
): Promise<ResendConfirmationResult> {
  try {
    await requirePermission(PERMISSIONS.manageSite);

    if (!id) {
      return { ok: false, error: "Inscrito inválido." };
    }

    if (!isEmailConfigured()) {
      return {
        ok: false,
        error:
          "Envio de e-mail não configurado. Defina AWS_SES_FROM_EMAIL, AWS_ACCESS_KEY_ID e AWS_SECRET_ACCESS_KEY no painel.",
      };
    }

    const prepared = await prepareConfirmationResend(id);

    if (prepared.status === "not_found") {
      return { ok: false, error: "Inscrito não encontrado." };
    }

    if (prepared.status === "already_confirmed") {
      return {
        ok: false,
        error: "Este e-mail já confirmou a inscrição.",
      };
    }

    await sendNewsletterConfirmation({
      to: prepared.email,
      token: prepared.token,
    });
  } catch (error) {
    console.error("Erro ao reenviar confirmação da newsletter", error);
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Não foi possível reenviar o e-mail de confirmação.",
    };
  }

  revalidatePath("/panel/blog/newsletter/subscribers");
  return { ok: true };
}
