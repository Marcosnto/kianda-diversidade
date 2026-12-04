import { prisma } from "./prisma";

export type NewsletterSubscriptionResult =
	| { status: "created" }
	| { status: "already_confirmed" }
	| { status: "resent" };

/**
 * Cria (ou reaproveita) a inscrição de um e-mail na newsletter.
 * Retorna o token de confirmação para o envio do e-mail via SES.
 *
 * O token só é retornado quando esta chamada efetivamente o criou
 * (`shouldSend`). Inscrições repetidas do mesmo e-mail reaproveitam o token
 * pendente e não disparam novos e-mails.
 */
export async function subscribeToNewsletter(
	email: string,
): Promise<{ result: NewsletterSubscriptionResult; token: string | null }> {
	const normalizedEmail = email.trim().toLowerCase();

	const existing = await prisma.newsletterSubscriber.findUnique({
		where: { email: normalizedEmail },
	});

	if (existing?.is_confirmed) {
		return { result: { status: "already_confirmed" }, token: null };
	}

	if (existing) {
		// Já existe token pendente: reaproveita e não reenvia o e-mail.
		if (existing.confirmation_token) {
			return { result: { status: "resent" }, token: null };
		}

		const token = crypto.randomUUID();
		// Update condicional: só a requisição que gravou o token envia o e-mail.
		const { count } = await prisma.newsletterSubscriber.updateMany({
			where: { id: existing.id, confirmation_token: null },
			data: { confirmation_token: token },
		});

		return { result: { status: "resent" }, token: count === 1 ? token : null };
	}

	const token = crypto.randomUUID();
	try {
		await prisma.newsletterSubscriber.create({
			data: {
				email: normalizedEmail,
				confirmation_token: token,
			},
		});
	} catch {
		// Corrida: outra requisição criou o inscrito primeiro. Não envia e-mail.
		return { result: { status: "resent" }, token: null };
	}

	return { result: { status: "created" }, token };
}

/**
 * Confirma a inscrição a partir do token recebido por e-mail.
 * Retorna os dados do inscrito (ou `null` quando o token é inválido).
 *
 * `shouldSendWelcome` é `true` apenas para a chamada que efetivamente
 * confirmou a inscrição, evitando e-mails de boas-vindas duplicados quando a
 * página de confirmação é recarregada ou aberta mais de uma vez.
 */
export async function confirmNewsletterSubscription(token: string) {
	const subscriber = await prisma.newsletterSubscriber.findUnique({
		where: { confirmation_token: token },
	});

	if (!subscriber) return null;

	const unsubscribeToken = subscriber.unsubscribe_token ?? crypto.randomUUID();

	// Update condicional: se outra requisição já confirmou, `count` é 0.
	const { count } = await prisma.newsletterSubscriber.updateMany({
		where: { id: subscriber.id, is_confirmed: false },
		data: {
			is_confirmed: true,
			confirmed_at: new Date(),
			confirmation_token: null,
			unsubscribe_token: unsubscribeToken,
		},
	});

	if (count === 0) {
		const current = await prisma.newsletterSubscriber.findUnique({
			where: { id: subscriber.id },
			select: { email: true, unsubscribe_token: true },
		});

		if (!current) return null;

		return {
			email: current.email,
			unsubscribeToken: current.unsubscribe_token ?? unsubscribeToken,
			shouldSendWelcome: false,
		};
	}

	return { email: subscriber.email, unsubscribeToken, shouldSendWelcome: true };
}

/**
 * Cancela a inscrição a partir do token enviado no rodapé dos e-mails.
 */
export async function unsubscribeFromNewsletter(token: string) {
	const subscriber = await prisma.newsletterSubscriber.findUnique({
		where: { unsubscribe_token: token },
	});

	if (!subscriber) return false;

	await prisma.newsletterSubscriber.delete({ where: { id: subscriber.id } });

	return true;
}

export async function listConfirmedSubscribers() {
	return prisma.newsletterSubscriber.findMany({
		where: { is_confirmed: true },
		orderBy: { confirmed_at: "desc" },
		select: { id: true, email: true, confirmed_at: true },
	});
}

export type PanelSubscriberListItem = Awaited<
	ReturnType<typeof listAllSubscribers>
>[number];

/**
 * Lista todos os inscritos (confirmados ou não) para a tela do painel.
 */
export async function listAllSubscribers() {
	return prisma.newsletterSubscriber.findMany({
		orderBy: [{ confirmed_at: "desc" }, { created_at: "desc" }],
		select: {
			id: true,
			email: true,
			is_confirmed: true,
			confirmed_at: true,
			created_at: true,
		},
	});
}

export async function deleteSubscriber(id: string) {
	await prisma.newsletterSubscriber.delete({ where: { id } });
}

export type ResendConfirmationResult =
  | { status: "sent"; email: string; token: string }
  | { status: "already_confirmed"; email: string }
  | { status: "not_found" };

/**
 * Gera um novo token de confirmação para um inscrito ainda não confirmado.
 * Usado pelo painel para reenviar o e-mail quando ele não chegou.
 */
export async function prepareConfirmationResend(
  id: string,
): Promise<ResendConfirmationResult> {
  const subscriber = await prisma.newsletterSubscriber.findUnique({
    where: { id },
  });

  if (!subscriber) return { status: "not_found" };

  if (subscriber.is_confirmed) {
    return { status: "already_confirmed", email: subscriber.email };
  }

  const token = crypto.randomUUID();

  await prisma.newsletterSubscriber.update({
    where: { id: subscriber.id },
    data: { confirmation_token: token },
  });

  return { status: "sent", email: subscriber.email, token };
}

export async function listConfirmedSubscriberEmails() {
	const subscribers = await prisma.newsletterSubscriber.findMany({
		where: { is_confirmed: true },
		orderBy: { confirmed_at: "desc" },
		select: { email: true },
	});

	return subscribers.map((subscriber) => subscriber.email);
}

export type NewsletterRecipient = {
	email: string;
	unsubscribeToken: string | null;
};

/**
 * Lista os inscritos confirmados junto com o token de descadastro, para que
 * cada e-mail enviado tenha um link de cancelamento próprio.
 */
export async function listNewsletterRecipients(): Promise<
	NewsletterRecipient[]
> {
	const subscribers = await prisma.newsletterSubscriber.findMany({
		where: { is_confirmed: true },
		orderBy: { confirmed_at: "desc" },
		select: { id: true, email: true, unsubscribe_token: true },
	});

	const missingToken = subscribers.filter(
		(subscriber) => !subscriber.unsubscribe_token,
	);

	if (missingToken.length > 0) {
		await Promise.all(
			missingToken.map((subscriber) =>
				prisma.newsletterSubscriber.update({
					where: { id: subscriber.id },
					data: { unsubscribe_token: crypto.randomUUID() },
				}),
			),
		);
	}

	return subscribers.map((subscriber) => ({
		email: subscriber.email,
		unsubscribeToken: subscriber.unsubscribe_token ?? null,
	}));
}

export async function countConfirmedSubscribers() {
	return prisma.newsletterSubscriber.count({ where: { is_confirmed: true } });
}
