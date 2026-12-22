import { describe, it, expect } from "vitest";
import { readVisitOrigin, captureVisitOrigin, ORIGIN_STORAGE_KEY, ORIGIN_TTL_MS } from "../visit-origin";
import type { StorageLike } from "../referral-capture";

function mem(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); }, removeItem: (k) => { data.delete(k); } };
}

describe("origem da visita (evento cadastro)", () => {
  it("UTM do blog do hub vira origem e peça", () => {
    expect(readVisitOrigin("https://genbreed.com.br/?utm_source=hub&utm_medium=organic&utm_campaign=genbreed&utm_content=blog-wright", ""))
      .toEqual({ origem: "hub/organic/genbreed", peca: "blog-wright" });
  });
  it("sem utm_content usa a página de entrada, sem query", () => {
    expect(readVisitOrigin("https://genbreed.com.br/professores?utm_source=instagram&ref=abc", ""))
      .toEqual({ origem: "instagram/-/-", peca: "/professores" });
  });
  it("outro site é ref/<domínio>; sem referrer é direto", () => {
    expect(readVisitOrigin("https://genbreed.com.br/", "https://www.google.com/")).toEqual({ origem: "ref/google.com", peca: "/" });
    expect(readVisitOrigin("https://genbreed.com.br/", "")).toEqual({ origem: "direto", peca: "/" });
  });
  it("navegação interna não é origem", () => {
    expect(readVisitOrigin("https://genbreed.com.br/signup", "https://genbreed.com.br/")).toBeNull();
  });
  it("código de indicação e tokens não vazam", () => {
    const o = readVisitOrigin("https://genbreed.com.br/f/x?ref=segredo&token=abc", "");
    expect(JSON.stringify(o)).not.toMatch(/segredo|abc/);
  });
  it("primeiro toque vence por 90 dias, depois renova", () => {
    const s = mem();
    const t0 = 1_000;
    captureVisitOrigin("https://genbreed.com.br/?utm_source=hub&utm_campaign=genbreed", "", s, t0);
    expect(captureVisitOrigin("https://genbreed.com.br/?utm_source=instagram", "", s, t0 + 10))
      .toEqual({ origem: "hub/-/genbreed", peca: "/" });
    expect(captureVisitOrigin("https://genbreed.com.br/?utm_source=instagram", "", s, t0 + ORIGIN_TTL_MS + 1))
      .toEqual({ origem: "instagram/-/-", peca: "/" });
    expect(s.data.has(ORIGIN_STORAGE_KEY)).toBe(true);
  });
  it("navegador interno das redes não vira direto; volta do Stripe não é origem", () => {
    expect(readVisitOrigin("https://genbreed.com.br/", "", "Mozilla/5.0 (iPhone) Instagram 300.0")).toEqual({ origem: "instagram/app/-", peca: "/" });
    expect(readVisitOrigin("https://genbreed.com.br/?igsh=x", "")).toEqual({ origem: "instagram/link/-", peca: "/" });
    expect(readVisitOrigin("https://genbreed.com.br/app/profile?billing=success", "https://checkout.stripe.com/")).toBeNull();
  });
  it("direto dá lugar ao primeiro canal de verdade, e só a ele", () => {
    const s = mem();
    captureVisitOrigin("https://genbreed.com.br/", "", s, 1_000);
    expect(captureVisitOrigin("https://genbreed.com.br/signup", "https://genbreed.com.br/", s, 1_001)).toEqual({ origem: "direto", peca: "/" });
    expect(captureVisitOrigin("https://genbreed.com.br/", "https://l.instagram.com/", s, 1_002)).toEqual({ origem: "ref/l.instagram.com", peca: "/" });
    expect(captureVisitOrigin("https://genbreed.com.br/", "https://www.google.com/", s, 1_003)).toEqual({ origem: "ref/l.instagram.com", peca: "/" });
  });
  it("storage quebrado não derruba nada", () => {
    const ruim: StorageLike = { getItem: () => { throw new Error("x"); }, setItem: () => {}, removeItem: () => {} };
    expect(captureVisitOrigin("https://genbreed.com.br/", "", ruim)).toBeNull();
  });
});
