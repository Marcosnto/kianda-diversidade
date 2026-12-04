/**
 * URL base do painel.
 *
 * O site público e o painel podem estar em hosts diferentes (por exemplo
 * `kiandadiversidade.com` para o site e `painel.kiandadiversidade.com` para o
 * painel). Links absolutos gerados no servidor — como o de confirmação de
 * e-mail — precisam apontar para o host do painel, senão caem no 404 do site.
 *
 * Defina `NEXT_PUBLIC_PANEL_URL` no ambiente do painel. Quando ausente, cai
 * para `NEXT_PUBLIC_SITE_URL`/`VERCEL_URL` (útil em setups de host único).
 */
export function getPanelUrl() {
  const explicit = process.env.NEXT_PUBLIC_PANEL_URL;
  if (explicit) return explicit.replace(/\/+$/, "");

  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) return site.replace(/\/+$/, "");

  const vercel = process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;

  return "http://localhost:3001";
}
