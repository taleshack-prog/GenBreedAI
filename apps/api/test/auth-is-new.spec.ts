/**
 * `isNew` no resultado do login/cadastro (04/12/2026): a web conta o evento
 * `cadastro` no Vercel Analytics com a origem da visita. Só a chamada que CRIA a
 * conta pode dizer `isNew: true` — senão todo login com Google viraria cadastro.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { AuthService } from "../src/auth/auth.service";
import { InMemoryUserRepository } from "../src/auth/user.repository";
import { WalletService } from "../src/economy/wallet.service";
import { InMemoryWalletRepository } from "../src/economy/wallet.repository";
import { makeReferralStack } from "./helpers/referral";

describe("isNew no resultado da autenticação", () => {
  let auth: AuthService;
  let savedGoogleClientId: string | undefined;
  beforeEach(() => {
    process.env.AUTH_SECRET = "test-secret";
    savedGoogleClientId = process.env.GOOGLE_CLIENT_ID;
    const wallet = new WalletService(new InMemoryWalletRepository());
    const { referral } = makeReferralStack(wallet);
    auth = new AuthService(new InMemoryUserRepository(), referral);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    if (savedGoogleClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = savedGoogleClientId;
  });

  it("cadastro por e-mail é novo; login depois não é", async () => {
    const r = await auth.register("ana@exemplo.com", "senha12345", "Ana");
    expect(r.isNew).toBe(true);
    const l = await auth.login("ana@exemplo.com", "senha12345");
    expect(l.isNew).toBeUndefined();
  });

  it("Google: só a primeira entrada cria a conta", async () => {
    process.env.GOOGLE_CLIENT_ID = "cid";
    const verify = vi.fn().mockResolvedValue({ getPayload: () => ({ sub: "g-9", email: "gil@exemplo.com", name: "Gil" }) });
    (auth as unknown as { googleClient: { verifyIdToken: typeof verify } }).googleClient = { verifyIdToken: verify };
    expect((await auth.google("tok")).isNew).toBe(true);
    expect((await auth.google("tok")).isNew).toBeUndefined();
  });

  it("Google de quem já tem conta por e-mail não é cadastro", async () => {
    await auth.register("gil@exemplo.com", "senha12345", "Gil");
    process.env.GOOGLE_CLIENT_ID = "cid";
    const verify = vi.fn().mockResolvedValue({ getPayload: () => ({ sub: "g-10", email: "gil@exemplo.com", name: "Gil" }) });
    (auth as unknown as { googleClient: { verifyIdToken: typeof verify } }).googleClient = { verifyIdToken: verify };
    expect((await auth.google("tok")).isNew).toBeUndefined();
  });
});
