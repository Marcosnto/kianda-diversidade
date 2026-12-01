/**
 * Layout visual compartilhado por todos os e-mails do site.
 *
 * Todas as mensagens usam o mesmo cabeçalho (banner do site) e rodapé
 * (verde escuro, com o aviso de cancelamento da newsletter), garantindo
 * identidade visual consistente.
 *
 * Este arquivo não usa `server-only` porque também é importado pelo painel
 * (em `apps/panel/lib/newsletter-template.ts`).
 */

/** Verde escuro da marca (mesmo `--color-green-olive-dark-kianda`). */
export const EMAIL_BRAND_DARK = "#273618";
export const EMAIL_BRAND_DEEP = "#203012";
export const EMAIL_BRAND_LIGHT = "#f3f1e4";

/** Tons de cinza usados no rodapé (legibilidade sobre o verde escuro). */
export const EMAIL_FOOTER_TEXT = "#d4d4d4";
export const EMAIL_FOOTER_MUTED = "#a3a3a3";
/** Cinza bem discreto para os avisos legais do rodapé. */
export const EMAIL_FOOTER_SUBTLE = "#4a5440";

/** Caminho relativo à raiz do site. */
export const EMAIL_HEADER_IMAGE_PATH = "/imgs/email-header.jpg";

export const EMAIL_HEADER_ALT = "Kianda Diversidade";

/**
 * URL absoluta do banner. E-mails exigem URLs absolutas, então o host vem de
 * `NEXT_PUBLIC_SITE_URL` (ou `VERCEL_URL` em produção).
 */
export function getEmailHeaderImageUrl(siteUrl: string) {
	const base = siteUrl.replace(/\/+$/, "");
	return `${base}${EMAIL_HEADER_IMAGE_PATH}`;
}

function escapeHtml(value: string) {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

export function renderEmailHeader(siteUrl: string) {
	const imageUrl = escapeHtml(getEmailHeaderImageUrl(siteUrl));

	return `
		<tr>
			<td style="padding: 0; background: ${EMAIL_BRAND_DARK};">
				<a href="${escapeHtml(siteUrl)}" style="display: block; text-decoration: none;">
					<img
						src="${imageUrl}"
						alt="${escapeHtml(EMAIL_HEADER_ALT)}"
						width="600"
						height="225"
						style="display: block; width: 100%; max-width: 600px; height: auto; border: 0; outline: none; text-decoration: none;"
					/>
				</a>
			</td>
		</tr>
	`;
}

/**
 * Rodapé padrão: verde escuro com o aviso de cancelamento da newsletter.
 * Quando não há `unsubscribeUrl`, o texto é exibido sem link.
 */
export function renderEmailFooter({
	siteUrl,
	unsubscribeUrl,
}: {
	siteUrl: string;
	unsubscribeUrl?: string;
}) {
	const unsubscribe = unsubscribeUrl
		? `<a href="${escapeHtml(unsubscribeUrl)}" style="color: ${EMAIL_FOOTER_SUBTLE}; text-decoration: underline;">clique aqui</a>`
		: "acesse a página da newsletter no site";

	return `
		<tr>
			<td style="padding: 28px 32px; background: ${EMAIL_BRAND_DARK}; font-family: Arial, Helvetica, sans-serif;">
				<p style="margin: 0 0 8px; font-size: 12px; line-height: 1.6; color: ${EMAIL_FOOTER_SUBTLE};">
					Caso deseje cancelar a newsletter, ${unsubscribe}.
				</p>
				<p style="margin: 0 0 16px; font-size: 12px; line-height: 1.6; color: ${EMAIL_FOOTER_SUBTLE};">
					Você recebe este e-mail porque se inscreveu na newsletter da Kianda Diversidade.
				</p>
				<p style="margin: 0; font-size: 12px; line-height: 1.6; color: ${EMAIL_FOOTER_MUTED};">
					© ${new Date().getFullYear()} Kianda Diversidade ·
					<a href="${escapeHtml(siteUrl)}" style="color: ${EMAIL_FOOTER_MUTED}; text-decoration: underline;">kiandadiversidade.com</a>
				</p>
			</td>
		</tr>
	`;
}

/**
 * Monta o documento completo: header + conteúdo + footer, em uma tabela
 * de 600px (largura segura para clientes de e-mail).
 */
export function renderEmailLayout({
	siteUrl,
	bodyHtml,
	unsubscribeUrl,
	title,
}: {
	siteUrl: string;
	bodyHtml: string;
	unsubscribeUrl?: string;
	title: string;
}) {
	return `<!doctype html>
<html lang="pt-BR">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>${escapeHtml(title)}</title>
	</head>
	<body style="margin: 0; padding: 0; background: ${EMAIL_BRAND_LIGHT};">
		<div style="display: none; max-height: 0; overflow: hidden;">${escapeHtml(title)}</div>
		<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: ${EMAIL_BRAND_LIGHT}; padding: 24px 12px;">
			<tr>
				<td align="center">
					<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background: #ffffff; border-radius: 12px; overflow: hidden;">
						${renderEmailHeader(siteUrl)}
						<tr>
							<td style="padding: 32px; font-family: Arial, Helvetica, sans-serif;">
								${bodyHtml}
							</td>
						</tr>
						${renderEmailFooter({ siteUrl, unsubscribeUrl })}
					</table>
				</td>
			</tr>
		</table>
	</body>
</html>`;
}
