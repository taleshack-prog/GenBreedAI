/**
 * De onde veio quem se cadastrou (04/12/2026) — funções PURAS (recebem URL,
 * referrer e `Storage` por parâmetro), como `referral-capture.ts`.
 *
 * O Vercel Analytics conta visitas por UTM, mas visita e cadastro acontecem em
 * momentos diferentes: a pessoa lê um artigo de genética no blog da Hack Tech
 * Farm, chega ao GenBreed, volta dias depois e só então cria a conta. Sem guardar
 * a origem, o evento `cadastro` não diria se foi o blog, o Instagram ou um professor.
 *
 * Regra: PRIMEIRO toque, guardado por 90 dias. O plano Pro aceita 2 propriedades
 * por evento, então são duas:
 *   origem = "utm_source/utm_medium/utm_campaign", "ref/<domínio>" ou "direto"
 *   peca   = utm_content, ou a página de entrada (sem query, sem hash)
 * Nada além de `utm_*` sai do navegador: `?ref=` de indicação e tokens ficam de fora.
 */
import type { StorageLike } from "./referral-capture";

export const ORIGIN_STORAGE_KEY = "gb:origem";
export const ORIGIN_TTL_MS = 90 * 24 * 60 * 60 * 1000;

export interface VisitOrigin { origem: string; peca: string }

const cut = (s: string | null | undefined) => String(s ?? "").slice(0, 120);

/** Origem desta visita, ou `null` quando é navegação interna (a mesma visita andando pelo site). */
export function readVisitOrigin(href: string, referrer: string): VisitOrigin | null {
  const url = new URL(href);
  const p = url.searchParams;
  const source = p.get("utm_source");
  if (source) {
    return {
      origem: cut([source, p.get("utm_medium") || "-", p.get("utm_campaign") || "-"].join("/")),
      peca: cut(p.get("utm_content") || url.pathname),
    };
  }
  if (referrer) {
    let ref: URL | null = null;
    try { ref = new URL(referrer); } catch { ref = null; }
    if (ref && ref.host === url.host) return null;
    if (ref) return { origem: cut(`ref/${ref.host.replace(/^www\./, "")}`), peca: cut(url.pathname) };
  }
  return { origem: "direto", peca: cut(url.pathname) };
}

/** Guarda a origem da primeira visita, se ainda não houver uma válida. Devolve a que vale. */
export function captureVisitOrigin(href: string, referrer: string, storage: StorageLike, now: number = Date.now()): VisitOrigin | null {
  try {
    const raw = storage.getItem(ORIGIN_STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as { origem?: unknown; peca?: unknown; at?: unknown };
      if (typeof saved.origem === "string" && typeof saved.peca === "string"
        && typeof saved.at === "number" && now - saved.at <= ORIGIN_TTL_MS) {
        return { origem: saved.origem, peca: saved.peca };
      }
    }
    const read = readVisitOrigin(href, referrer);
    if (!read) return null;
    storage.setItem(ORIGIN_STORAGE_KEY, JSON.stringify({ ...read, at: now }));
    return read;
  } catch {
    return null; // storage bloqueado (modo privado): segue sem origem
  }
}
