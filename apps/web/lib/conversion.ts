import { track } from "@vercel/analytics";
import { captureVisitOrigin } from "./visit-origin";

/**
 * Conta uma conversão (`cadastro`) no Vercel Analytics com a origem da primeira
 * visita (lib/visit-origin.ts). Melhor-esforço: analytics nunca impede o cadastro.
 */
export function trackConversion(name: "cadastro"): void {
  if (typeof window === "undefined") return;
  try {
    const o = captureVisitOrigin(window.location.href, document.referrer, window.localStorage);
    track(name, { origem: o?.origem ?? "desconhecida", peca: o?.peca ?? "-" });
  } catch { /* nunca quebra a tela */ }
}
