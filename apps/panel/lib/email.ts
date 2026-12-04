import "server-only";

import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import {
  EMAIL_BRAND_DARK,
  EMAIL_BRAND_LIGHT,
  renderEmailLayout,
} from "@workspace/db/email-layout";
import { getPanelUrl } from "@/lib/panel-url";

const region = process.env.AWS_SES_REGION ?? "sa-east-1";

let client: SESClient | null = null;

function getClient() {
  if (!client) {
    client = new SESClient({
      region,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
      },
    });
  }

  return client;
}

export function isEmailConfigured() {
  return Boolean(
    process.env.AWS_SES_FROM_EMAIL &&
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY,
  );
}

type SendEmailParams = {
  to: string[];
  subject: string;
  html: string;
  text: string;
};

/**
 * Envia um e-mail em HTML e texto puro via AWS SES.
 */
export async function sendEmail({ to, subject, html, text }: SendEmailParams) {
  const from = process.env.AWS_SES_FROM_EMAIL;
  if (!from) {
    throw new Error(
      "AWS_SES_FROM_EMAIL não configurado: envio de e-mail indisponível.",
    );
  }

  await getClient().send(
    new SendEmailCommand({
      Source: from,
      Destination: { ToAddresses: to },
      Message: {
        Subject: { Data: subject, Charset: "UTF-8" },
        Body: {
          Text: { Data: text, Charset: "UTF-8" },
          Html: { Data: html, Charset: "UTF-8" },
        },
      },
    }),
  );
}

function getSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");

  const vercel = process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;

  return "http://localhost:3001";
}

/**
 * Envia o e-mail de confirmação de inscrição na newsletter.
 * Mesmo conteúdo do envio feito pelo site, para que o reenvio pelo painel
 * produza exatamente o mesmo e-mail.
 */
export async function sendNewsletterConfirmation({
  to,
  token,
}: {
  to: string;
  token: string;
}) {
  const siteUrl = getSiteUrl();
  const confirmUrl = `${siteUrl}/newsletter/confirmar?token=${encodeURIComponent(token)}`;

  const text = [
    "Oi! Falta só um passo para você receber as novidades da Kianda Diversidade.",
    "",
    `Confirme sua inscrição acessando: ${confirmUrl}`,
    "",
    "Se você não fez essa inscrição, basta ignorar este e-mail.",
    "",
    "Kianda Diversidade",
  ].join("\n");

  const bodyHtml = `
		<p style="margin: 0 0 16px; font-size: 15px; line-height: 1.65; color: #374151;">Oi!</p>
		<p style="margin: 0 0 16px; font-size: 15px; line-height: 1.65; color: #374151;">
			Falta só um passo para você receber as novidades da Kianda Diversidade.
		</p>
		<p style="margin: 0 0 16px;">
			<a href="${confirmUrl}" style="display: inline-block; background: ${EMAIL_BRAND_DARK}; color: ${EMAIL_BRAND_LIGHT}; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">
				Confirmar inscrição
			</a>
		</p>
		<p style="margin: 0; font-size: 15px; line-height: 1.65; color: #374151;">
			Se você não fez essa inscrição, basta ignorar este e-mail.
		</p>
	`;

  await sendEmail({
    to: [to],
    subject: "Confirme sua inscrição na Kianda Diversidade",
    html: renderEmailLayout({
      siteUrl,
      bodyHtml,
      title: "Confirme sua inscrição na Kianda Diversidade",
    }),
    text,
  });
}

/**
 * Envia o e-mail de confirmação do endereço cadastrado na conta do painel.
 * O link aponta para a rota pública do painel (`/confirmar-email`), no host
 * definido por `NEXT_PUBLIC_PANEL_URL`.
 */
export async function sendUserEmailConfirmation({
  to,
  name,
  token,
}: {
  to: string;
  name: string;
  token: string;
}) {
  const siteUrl = getSiteUrl();
  const panelUrl = getPanelUrl();
  const confirmUrl = `${panelUrl}/confirmar-email?token=${encodeURIComponent(token)}`;
  const firstName = name.trim().split(/\s+/)[0] || "";

  const text = [
    `Oi${firstName ? `, ${firstName}` : ""}!`,
    "",
    "Precisamos confirmar o seu e-mail para concluir o cadastro na Kianda Diversidade.",
    "",
    `Confirme acessando: ${confirmUrl}`,
    "",
    "Se você não fez esse cadastro, basta ignorar este e-mail.",
    "",
    "Kianda Diversidade",
  ].join("\n");

  const bodyHtml = `
		<p style="margin: 0 0 16px; font-size: 15px; line-height: 1.65; color: #374151;">Oi${firstName ? `, ${escapeHtml(firstName)}` : ""}!</p>
		<p style="margin: 0 0 16px; font-size: 15px; line-height: 1.65; color: #374151;">
			Precisamos confirmar o seu e-mail para concluir o cadastro na Kianda Diversidade.
		</p>
		<p style="margin: 0 0 16px;">
			<a href="${confirmUrl}" style="display: inline-block; background: ${EMAIL_BRAND_DARK}; color: ${EMAIL_BRAND_LIGHT}; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">
				Confirmar e-mail
			</a>
		</p>
		<p style="margin: 0; font-size: 15px; line-height: 1.65; color: #374151;">
			Se você não fez esse cadastro, basta ignorar este e-mail.
		</p>
	`;

  await sendEmail({
    to: [to],
    subject: "Confirme seu e-mail na Kianda Diversidade",
    html: renderEmailLayout({
      siteUrl,
      bodyHtml,
      title: "Confirme seu e-mail na Kianda Diversidade",
    }),
    text,
  });
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
