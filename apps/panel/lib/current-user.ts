import {
  prepareUserEmailConfirmation,
  upsertAuthUser,
} from "@workspace/db/users";
import { auth0 } from "@/lib/auth0";
import { sendUserEmailConfirmation } from "@/lib/email";

function optionalString(value: unknown) {
  return typeof value === "string" && value.trim() ? value : null;
}

function isEmailLike(value: string | null, email: string | null) {
  return !!value && !!email && value.toLowerCase() === email.toLowerCase();
}

function getCurrentUserName(user: Record<string, unknown>) {
  const email = optionalString(user.email);
  const givenName = optionalString(user.given_name);
  const familyName = optionalString(user.family_name);
  const fullName = [givenName, familyName].filter(Boolean).join(" ").trim();
  const name = optionalString(user.name);
  const nickname = optionalString(user.nickname);
  const username = optionalString(user.username);

  if (fullName) return fullName;
  if (name && !isEmailLike(name, email)) return name;
  if (nickname && !isEmailLike(nickname, email)) return nickname;
  if (username && !isEmailLike(username, email)) return username;

  return email?.split("@")[0] || "Usuário";
}

export async function getCurrentDatabaseUser() {
  const session = await auth0.getSession();
  const sessionUser = (session?.user ?? {}) as Record<string, unknown>;
  const auth0Id = optionalString(sessionUser.sub);

  if (!auth0Id) {
    throw new Error("Usuário não autenticado.");
  }

  const user = await upsertAuthUser({
    auth0_id: auth0Id,
    name: getCurrentUserName(sessionUser),
    email: optionalString(sessionUser.email),
    picture: optionalString(sessionUser.picture),
  });

  await sendConfirmationIfNeeded(user);

  return user;
}

/**
 * Envia o e-mail de confirmação no primeiro acesso (ou quando o cadastro
 * ainda não foi confirmado e não há token pendente).
 *
 * O envio só acontece na requisição que efetivamente criou o token
 * (`shouldSend`), evitando e-mails duplicados quando o painel renderiza
 * layout + página + actions em paralelo.
 *
 * Falhas aqui nunca interrompem o login: o banner do painel oferece o reenvio.
 */
async function sendConfirmationIfNeeded(user: {
  id: string;
  name: string;
  email: string | null;
  email_confirmed_at: Date | null;
}) {
  if (!user.email || user.email_confirmed_at) return;

  try {
    const prepared = await prepareUserEmailConfirmation(user.id, {
      claim: true,
    });
    if (!prepared || prepared.status !== "pending" || !prepared.shouldSend) {
      return;
    }

    await sendUserEmailConfirmation({
      to: prepared.email,
      name: prepared.name,
      token: prepared.token,
    });
  } catch (error) {
    console.error("Falha ao enviar e-mail de confirmação do cadastro", error);
  }
}
