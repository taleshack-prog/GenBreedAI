/**
 * Perguntas frequentes da landing (`/`) — FONTE ÚNICA da seção visível (`components/LandingPage.tsx`), do `FAQPage` no
 * JSON-LD da home (`buildHomeJsonLd`) e do trecho do `/llms.txt`.
 *
 * 09/12/2026: o monitor de citação do SEOHack acompanha três perguntas de compra para o GenBreedAI ("simulador de genética
 * de gatos online", "simulador de cruzamento genético para aula de biologia", "calculadora de coeficiente de endogamia para
 * criadores") e a página que o robô de IA encontra é a home, não `/o-que-e`. As respostas reaproveitam fatos que já têm fonte:
 * catálogo de raças (`@genbreedai/shared`), roteiros de `lib/teachers.ts` (ADR-0040), `lib/plans.ts`, o limiar F > 0,15 de
 * `fertility.ts` (o mesmo de `/o-que-e`) e as telas do laboratório (InbreedingGauge) e do genoma (decomposição do F).
 *
 * Fica em arquivo próprio (e não em `about.ts`) porque `teachers.ts` importa `about.ts`: importar `teachers.ts` de lá criaria
 * um ciclo.
 */
import { catBreedIds } from "@genbreedai/shared";
import { ABOUT_LEAD, aboutSections, type AboutFaq } from "./about";
import { LESSONS, TEACHERS_LEAD } from "./teachers";

export function homeFaq(): AboutFaq[] {
  const preco = aboutSections().find((s) => s.id === "preco")!;
  return [
    {
      question: "Existe simulador de genética de gatos online?",
      answer:
        `Sim. ${ABOUT_LEAD} No plano gratuito você cruza gatos domésticos (Felis catus), com ${catBreedIds().length} raças, e vê ` +
        "os genótipos e as cores possíveis dos filhotes, inclusive o laranja ligado ao cromossomo X que dá a gata tartaruga.",
    },
    {
      question: "Dá para usar um simulador de cruzamento genético em aula de biologia?",
      answer:
        `Sim. ${TEACHERS_LEAD} A página para professores traz ${LESSONS.length} roteiros prontos no plano gratuito: ` +
        `${LESSONS.map((l) => l.title).join("; ")}.`,
    },
    {
      question: "O GenBreedAI calcula o coeficiente de endogamia?",
      answer:
        "Sim, para os animais do jogo. Ao escolher o casal, o laboratório mostra o coeficiente de Wright (F) do filhote, calculado a " +
        "partir da genealogia, com uma barra de risco; a ficha de cada animal decompõe o F pelos ancestrais em comum. Acima de " +
        "F = 0,15 a fertilidade sofre penalidade. Não é uma calculadora para o pedigree de animais reais: o cálculo vale para os " +
        "animais criados no jogo.",
    },
    {
      question: "Quanto custa o GenBreedAI?",
      answer: `${preco.paragraphs![0]} ${preco.items!.map((i) => `${i.title}: ${i.text}`).join(" ")}`,
    },
  ];
}
