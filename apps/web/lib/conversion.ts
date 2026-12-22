import { track } from "@vercel/analytics";
import { captureVisitOrigin } from "./visit-origin";

/** Hub da Hack Tech Farm: mostra as conversões por canal na aba "Origem" do dashboard. */
const HUB_URL = "https://hacktechfarm.com.br/api/entrada-app";

/**
 * Conta uma conversão com a origem da primeira visita (lib/visit-origin.ts), no Vercel
 * Analytics e no hub. Vai só o canal e a página de entrada: nome e e-mail não saem daqui.
 * Melhor-esforço: nunca impede o cadastro nem a volta do pagamento.
 */
export function trackConversion(name: "cadastro" | "compra"): void {
  if (typeof window === "undefined") return;
  try {
    const o = captureVisitOrigin(window.location.href, document.referrer, window.localStorage, Date.now(), navigator.userAgent);
    const data = { origem: o?.origem ?? "desconhecida", peca: o?.peca ?? "-" };
    track(name, data);
    if (!/(^|\.)genbreed\.com\.br$/.test(window.location.hostname)) return; // só em produção
    void fetch(HUB_URL, {
      method: "POST",
      keepalive: true, // termina mesmo se a página mudar logo em seguida
      credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ app: "genbreed", tipo: name, ...data }),
    }).catch(() => {});
  } catch { /* nunca quebra a tela */ }
}

/** Volta do Stripe com pagamento feito (`?billing=success`): conta uma vez por sessão de checkout. */
export function trackCheckoutReturn(): void {
  if (typeof window === "undefined") return;
  try {
    const p = new URLSearchParams(window.location.search);
    if (p.get("billing") !== "success") return;
    const key = `gb:compra:${p.get("session_id") ?? "1"}`;
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, "1");
    trackConversion("compra");
  } catch { /* storage bloqueado: não conta */ }
}
