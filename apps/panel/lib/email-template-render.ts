/**
 * Renderização dos modelos de e-mail editáveis no painel.
 *
 * O corpo do modelo é texto simples com marcadores `{{...}}` substituídos no
 * momento do envio. Parágrafos são separados por linha em branco.
 */

import {
  EMAIL_BRAND_DARK,
  renderEmailLayout,
} from "@workspace/db/email-layout";

export type EmailTemplateData = {
  siteName: string;
  siteUrl: string;
  year: number;
  unsubscribeUrl?: string;
  /** Assunto do e-mail, usado no título do documento e na pré-visualização. */
  subject?: string;
};

export const EMAIL_TEMPLATE_PLACEHOLDERS = [
  { token: "{{nome}}", description: "Nome do site (Kianda Diversidade)" },
  { token: "{{site}}", description: "URL do site" },
  { token: "{{ano}}", description: "Ano atual" },
  { token: "{{descadastro}}", description: "Link para cancelar a inscrição" },
] as const;

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fillPlaceholders(template: string, data: EmailTemplateData) {
  return template
    .replaceAll("{{nome}}", data.siteName)
    .replaceAll("{{site}}", data.siteUrl)
    .replaceAll("{{ano}}", String(data.year))
    .replaceAll(
      "{{descadastro}}",
      data.unsubscribeUrl ?? `${data.siteUrl}/newsletter/descadastrar`,
    );
}

export function renderEmailText(template: string, data: EmailTemplateData) {
  return fillPlaceholders(template, data).trim();
}

/**
 * Converte o texto do modelo em HTML simples, preservando parágrafos e
 * transformando URLs em links clicáveis.
 */
export function renderEmailHtml(template: string, data: EmailTemplateData) {
  const filled = fillPlaceholders(template, data).trim();

  const paragraphs = filled
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const html = block
        .split("\n")
        .map((line) => escapeHtml(line))
        .join("<br />")
        .replace(
          /(https?:\/\/[^\s<]+)/g,
          (url) =>
            `<a href="${url}" style="color: ${EMAIL_BRAND_DARK}; text-decoration: underline;">${url}</a>`,
        );

      return `<p style="margin: 0 0 16px; font-size: 15px; line-height: 1.65; color: #374151;">${html}</p>`;
    })
    .join("");

  return renderEmailLayout({
    siteUrl: data.siteUrl,
    bodyHtml: paragraphs,
    unsubscribeUrl: data.unsubscribeUrl,
    title: data.subject ?? data.siteName,
  });
}

export function renderEmail(
  template: string,
  data: EmailTemplateData,
): { html: string; text: string } {
  return {
    html: renderEmailHtml(template, data),
    text: renderEmailText(template, data),
  };
}
