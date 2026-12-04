import { prisma } from "./prisma";

export type UpsertAuthUserInput = {
  auth0_id: string;
  name: string;
  email?: string | null;
  picture?: string | null;
};

export type AuthorProfileInput = {
  bio: string | null;
  website: string | null;
  instagram: string | null;
  linkedin: string | null;
  youtube: string | null;
  tiktok: string | null;
  x: string | null;
  facebook: string | null;
  threads: string | null;
  lattes: string | null;
  academia: string | null;
};

export async function upsertAuthUser(input: UpsertAuthUserInput) {
  return prisma.user.upsert({
    where: {
      auth0_id: input.auth0_id,
    },
    create: {
      auth0_id: input.auth0_id,
      name: input.name,
      email: input.email,
      picture: input.picture,
      // Novos cadastros começam sem e-mail confirmado.
      email_confirmed_at: null,
    },
    update: {
      name: input.name,
      email: input.email,
    },
    include: {
      _count: {
        select: {
          articles: true,
        },
      },
    },
  });
}

export type PanelUserListItem = Awaited<ReturnType<typeof getUsers>>[number];

export async function getUsers() {
  return prisma.user.findMany({
    orderBy: [{ created_at: "desc" }, { name: "asc" }],
    include: {
      _count: {
        select: {
          articles: true,
        },
      },
    },
  });
}

export async function updateUserPicture(id: string, picture: string | null) {
  return prisma.user.update({
    where: { id },
    data: { picture },
    include: {
      _count: {
        select: {
          articles: true,
        },
      },
    },
  });
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({ where: { id } });
}

export async function deleteUser(id: string) {
  await prisma.user.delete({ where: { id } });
}

export type UserEmailConfirmationState = {
  /** `true` quando o e-mail já foi confirmado. */
  isConfirmed: boolean;
  /** `true` quando há e-mail cadastrado para confirmar. */
  hasEmail: boolean;
  email: string | null;
  confirmedAt: Date | null;
};

/**
 * Situação da confirmação de e-mail do usuário.
 * Usuários sem e-mail são tratados como confirmados (nada a validar).
 */
export async function getUserEmailConfirmationState(
  userId: string,
): Promise<UserEmailConfirmationState | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      email_confirmed_at: true,
      email_confirmation_token: true,
    },
  });

  if (!user) return null;

  return {
    isConfirmed: Boolean(user.email_confirmed_at),
    hasEmail: Boolean(user.email),
    email: user.email,
    confirmedAt: user.email_confirmed_at,
  };
}

/**
 * Gera (ou reutiliza) o token de confirmação de e-mail do usuário.
 * Retorna `null` quando o usuário não existe ou não tem e-mail.
 *
 * `claim` é usado pelo fluxo de envio: apenas a chamada que efetivamente
 * criou o token recebe `shouldSend: true`. Assim, renders concorrentes do
 * painel (layout + página + actions) não disparam e-mails duplicados.
 */
export async function prepareUserEmailConfirmation(
  userId: string,
  { claim = false }: { claim?: boolean } = {},
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      email_confirmed_at: true,
      email_confirmation_token: true,
    },
  });

  if (!user?.email) return null;
  if (user.email_confirmed_at) {
    return { status: "already_confirmed" as const, email: user.email };
  }

  const token = user.email_confirmation_token ?? crypto.randomUUID();

  if (!user.email_confirmation_token) {
    if (claim) {
      // Update condicional: só a requisição que de fato gravou o token deve
      // enviar o e-mail. Se outra já gravou, `count` é 0 e o envio é pulado.
      const { count } = await prisma.user.updateMany({
        where: { id: user.id, email_confirmation_token: null },
        data: { email_confirmation_token: token },
      });

      if (count === 0) {
        return {
          status: "pending" as const,
          email: user.email,
          name: user.name,
          token,
          shouldSend: false,
        };
      }

      return {
        status: "pending" as const,
        email: user.email,
        name: user.name,
        token,
        shouldSend: true,
      };
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { email_confirmation_token: token },
    });
  }

  return {
    status: "pending" as const,
    email: user.email,
    name: user.name,
    token,
    shouldSend: false,
  };
}

/**
 * Confirma o e-mail a partir do token recebido na mensagem.
 * Retorna o usuário confirmado ou `null` quando o token é inválido.
 */
export async function confirmUserEmail(token: string) {
  const user = await prisma.user.findUnique({
    where: { email_confirmation_token: token },
    select: { id: true, name: true, email: true },
  });

  if (!user) return null;

  await prisma.user.update({
    where: { id: user.id },
    data: {
      email_confirmed_at: new Date(),
      email_confirmation_token: null,
    },
  });

  return user;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Define o e-mail do usuário e reinicia a confirmação.
 *
 * O endereço anterior fica sem efeito: o novo precisa ser confirmado, e um
 * token pendente é descartado para que links antigos não confirmem o novo
 * endereço.
 */
export async function setUserEmail(userId: string, email: string) {
  const normalized = email.trim().toLowerCase();

  if (!EMAIL_PATTERN.test(normalized)) {
    throw new Error("Informe um e-mail válido.");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  if (!user) throw new Error("Usuário não encontrado.");

  if (user.email === normalized) {
    return { changed: false, email: normalized };
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      email: normalized,
      email_confirmed_at: null,
      email_confirmation_token: null,
    },
  });

  return { changed: true, email: normalized };
}

export async function updateAuthorProfile(
  id: string,
  profile: AuthorProfileInput,
) {
  return prisma.user.update({
    where: { id },
    data: profile,
    include: {
      _count: {
        select: {
          articles: true,
        },
      },
    },
  });
}
