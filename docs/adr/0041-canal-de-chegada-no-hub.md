# ADR-0041 — Canal de chegada das conversões vai para o hub da HTF

Data: 2026-12-22 · Status: aceito

## Contexto
O evento `cadastro` com a origem da visita ia só para o Vercel Analytics, que no plano atual não deixa consultar
por propriedade de forma útil, e a compra não era contada com o canal. Sem isso não dá para saber qual canal traz
jogadores e assinantes. A seção 11 do `CLAUDE.md` exige privacidade coerente com o produto.

## Decisão
- `trackConversion` envia também ao hub (`hacktechfarm.com.br/api/entrada-app`) o app, o tipo (`cadastro` ou `compra`),
  a origem e a página de entrada. **Sem e-mail, nome, id de usuário ou hash.** Só no domínio `genbreed.com.br`.
- `compra` é contada na volta do Checkout (`?billing=success`), uma vez por `session_id`.
- "direto" dá lugar ao primeiro canal de verdade; navegador interno das redes conta como a rede; volta do Stripe e do
  login do Google não conta como origem.

## Consequências
- A compra é contada pelo navegador: quem fecha a aba antes de voltar do Stripe não entra. O valor oficial continua no Stripe.
- A chamada é melhor-esforço (`keepalive`, erro engolido): o hub fora do ar não afeta cadastro nem pagamento.

## Alternativas consideradas
- Enviar pela API com o e-mail: exigiria segredo novo no Railway e espalharia dado pessoal sem necessidade. Rejeitada.
- Gravar a origem na tabela de usuários: exige migração e não junta os apps numa tela só. Rejeitada por ora.
