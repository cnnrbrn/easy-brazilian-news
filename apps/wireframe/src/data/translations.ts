// Canned answers standing in for the gloss service (DeepL) and the context translation (an AI
// model), with fuller explanations for some words and phrases. Keys are lower case, without
// punctuation.

import type { Word } from './episodes';

export type Translation = { gloss: string; context: string[] };

const words: Record<string, Translation> = {
  ônibus: {
    gloss: 'bus, buses',
    context: [
      '"Ônibus" is the same in the singular and the plural. Here it is plural: twenty buses.',
      'The city of São Paulo started testing twenty electric buses this week.',
    ],
  },
  elétricos: {
    gloss: 'electric',
    context: [
      'Masculine plural, to match "ônibus". Like most adjectives, it comes after the noun.',
      'The city of São Paulo started testing twenty electric buses this week.',
    ],
  },
  barulho: {
    gloss: 'noise',
    context: [
      '"Fazer barulho" is "to make noise", so "fazem menos barulho" means the buses are quieter.',
      "The new buses make less noise and don't give off smoke.",
    ],
  },
  fumaça: {
    gloss: 'smoke',
    context: [
      "Here it means the exhaust from a bus's engine.",
      "The new buses make less noise and don't give off smoke.",
    ],
  },
  prefeitura: {
    gloss: 'city hall, city council',
    context: [
      'The city government, run by the "prefeito" (mayor). Not a prefecture.',
      'The city council wants to replace half of its fleet by 2030.',
    ],
  },
  frota: {
    gloss: 'fleet',
    context: [
      'All the buses the city runs. Used for buses, cars, ships and planes.',
      'The city council wants to replace half of its fleet by 2030.',
    ],
  },
  motoristas: {
    gloss: 'drivers',
    context: [
      'Anyone who drives a car, bus or lorry for work or not. The same word for men and women.',
      'Some drivers said the electric buses are easier to drive.',
    ],
  },
  reclamaram: {
    gloss: 'complained',
    context: [
      'Past tense of "reclamar". "Reclamar de" is "to complain about".',
      'The passengers liked them, but complained about the price of the fare.',
    ],
  },
  passagem: {
    gloss: 'fare, ticket',
    context: [
      'On buses, trains and planes, "passagem" is the ticket or its price. Elsewhere it can mean a passage.',
      'The passengers liked them, but complained about the price of the fare.',
    ],
  },
  biblioteca: {
    gloss: 'library',
    context: [
      'A false friend for some learners: a bookshop is a "livraria".',
      'In Recife, a public library now stays open until midnight.',
    ],
  },
  'meia-noite': {
    gloss: 'midnight',
    context: [
      'Literally "half night". Noon is "meio-dia", "half day".',
      'In Recife, a public library now stays open until midnight.',
    ],
  },
  gratuitas: {
    gloss: 'free (of charge)',
    context: [
      'Feminine plural, to match "aulas". "Grátis" means the same and never changes.',
      'It also offers free English and computer classes.',
    ],
  },
  informática: {
    gloss: 'computing, IT',
    context: [
      'The usual word for computer skills. "Aulas de informática" are computer classes.',
      'It also offers free English and computer classes.',
    ],
  },
  horário: {
    gloss: 'opening hours',
    context: [
      "Here, the library's opening hours. It can also be a timetable, such as a bus's.",
      'According to the director, the new opening hours worked out.',
    ],
  },
  tartarugas: {
    gloss: 'turtles',
    context: [
      '"Tartarugas marinhas" are sea turtles. On their own, "tartarugas" can also be tortoises.',
      'In Bahia, sea turtles came back to a beach that had been empty for years.',
    ],
  },
  praia: {
    gloss: 'beach',
    context: [
      'Feminine: "uma praia", "a praia".',
      'In Bahia, sea turtles came back to a beach that had been empty for years.',
    ],
  },
  vazia: {
    gloss: 'empty',
    context: [
      'Feminine, to match "praia". The masculine is "vazio".',
      'In Bahia, sea turtles came back to a beach that had been empty for years.',
    ],
  },
  voluntários: {
    gloss: 'volunteers',
    context: [
      'People who help without pay. With no article, it means "some volunteers".',
      'Volunteers cleaned the sand and turned off the lights near the sea.',
    ],
  },
  areia: {
    gloss: 'sand',
    context: [
      'Here, the sand of the beach where the turtles lay their eggs.',
      'Volunteers cleaned the sand and turned off the lights near the sea.',
    ],
  },
  filhotes: {
    gloss: 'hatchlings, young',
    context: [
      'The young of any animal: puppies, kittens, or here, baby turtles.',
      'Now the hatchlings can find their way to the water.',
    ],
  },
  ninhos: {
    gloss: 'nests',
    context: [
      'Plural of "ninho". Turtles dig their nests in the sand.',
      'The researchers counted more than two hundred nests this year.',
    ],
  },
  toquem: {
    gloss: 'touch',
    context: [
      'From "tocar". After "pedir que", Portuguese uses the subjunctive: "pedem que não toquem".',
      'They ask tourists not to touch the eggs.',
    ],
  },
  ovos: {
    gloss: 'eggs',
    context: [
      'Plural of "ovo". The first "o" opens in the plural: "ôvo", "óvos".',
      'They ask tourists not to touch the eggs.',
    ],
  },
};

const phrases: Record<string, Translation> = {
  'fazem menos barulho': {
    gloss: 'are quieter',
    context: [
      'Literally "make less noise". Portuguese uses "fazer" with noise, as English uses "make".',
      "The new buses are quieter and don't give off smoke.",
    ],
  },
  'havia anos': {
    gloss: 'for years',
    context: [
      '"Havia" with a length of time means "for" that long, up to a moment in the past. In speech, "fazia anos" is common too.',
      'In Bahia, sea turtles came back to a beach that had been empty for years.',
    ],
  },
  'deu certo': {
    gloss: 'worked out',
    context: [
      'From "dar certo", very common in Brazil: "it worked", "it went well". The opposite is "deu errado".',
      'According to the director, the new opening hours worked out.',
    ],
  },
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,;:!?"“”()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// The fuller canned answer when there is one. Otherwise each word's own gloss, and the
// sentence's translation as the context.
export function findTranslation(
  selectedWords: readonly Word[],
  sentenceTranslations: readonly string[],
): Translation {
  const key = normalize(selectedWords.map((word) => word.text).join(' '));
  const canned = phrases[key] ?? words[key];
  if (canned !== undefined) return canned;

  const firstWord = selectedWords[0];
  const sentence =
    firstWord === undefined ? undefined : sentenceTranslations[firstWord.sentenceIndex];
  return {
    gloss: selectedWords.map((word) => word.gloss).join(' '),
    context: sentence === undefined ? [] : [sentence],
  };
}
