// Fake data for the prototype. The news is made up.

export type Word = {
  index: number;
  text: string;
  storyId: string;
  // Sentences number across the whole episode; the video shows one at a time.
  sentenceIndex: number;
  // This word's meaning here. Set per position, as the real site caches by position.
  gloss: string;
  startMs: number;
  endMs: number;
};

export type Story = { id: string; title: string; words: Word[] };

export type Episode = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  stories: Story[];
  words: Word[];
  // English for each sentence, by Word.sentenceIndex.
  sentenceTranslations: string[];
  durationMs: number;
  // Only the latest episode has its own transcript; the rest reuse it.
  hasOwnTranscript: boolean;
};

type RawSentence = {
  text: string;
  // One per word, in order, separated by " / ".
  glosses: string;
  translation: string;
};

type RawStory = { title: string; sentences: RawSentence[] };

const rawStories: RawStory[] = [
  {
    title: 'São Paulo testa ônibus elétricos',
    sentences: [
      {
        text: 'A cidade de São Paulo começou a testar vinte ônibus elétricos nesta semana.',
        glosses:
          'the / city / of / São / Paulo / started / to / test / twenty / buses / electric / this / week',
        translation: 'The city of São Paulo started testing twenty electric buses this week.',
      },
      {
        text: 'Os novos ônibus fazem menos barulho e não soltam fumaça.',
        glosses: 'the / new / buses / make / less / noise / and / not / give off / smoke',
        translation: "The new buses make less noise and don't give off smoke.",
      },
      {
        text: 'A prefeitura quer trocar metade da frota até 2030.',
        glosses: 'the / city council / wants / to replace / half / of the / fleet / by / 2030',
        translation: 'The city council wants to replace half of its fleet by 2030.',
      },
      {
        text: 'Alguns motoristas disseram que os ônibus elétricos são mais fáceis de dirigir.',
        glosses:
          'some / drivers / said / that / the / buses / electric / are / more / easy / to / drive',
        translation: 'Some drivers said the electric buses are easier to drive.',
      },
      {
        text: 'Os passageiros gostaram, mas reclamaram do preço da passagem.',
        glosses:
          'the / passengers / liked it / but / complained / about the / price / of the / fare',
        translation: 'The passengers liked them, but complained about the price of the fare.',
      },
    ],
  },
  {
    title: 'Uma biblioteca aberta até a meia-noite',
    sentences: [
      {
        text: 'No Recife, uma biblioteca pública agora fica aberta até a meia-noite.',
        glosses: 'in / Recife / a / library / public / now / stays / open / until / the / midnight',
        translation: 'In Recife, a public library now stays open until midnight.',
      },
      {
        text: 'A ideia veio de estudantes que trabalham durante o dia.',
        glosses: 'the / idea / came / from / students / who / work / during / the / day',
        translation: 'The idea came from students who work during the day.',
      },
      {
        text: 'Na primeira semana, mais de mil pessoas visitaram a biblioteca.',
        glosses:
          'in the / first / week / more / than / thousand / people / visited / the / library',
        translation: 'In the first week, more than a thousand people visited the library.',
      },
      {
        text: 'Ela também oferece aulas gratuitas de inglês e de informática.',
        glosses: 'it / also / offers / classes / free / of / English / and / of / computing',
        translation: 'It also offers free English and computer classes.',
      },
      {
        text: 'Segundo a diretora, o novo horário deu certo.',
        glosses: 'according to / the / director / the / new / opening hours / gave / right',
        translation: 'According to the director, the new opening hours worked out.',
      },
    ],
  },
  {
    title: 'Tartarugas voltam a uma praia da Bahia',
    sentences: [
      {
        text: 'Na Bahia, as tartarugas marinhas voltaram a uma praia que estava vazia havia anos.',
        glosses:
          'in / Bahia / the / turtles / sea / came back / to / a / beach / that / was / empty / for / years',
        translation: 'In Bahia, sea turtles came back to a beach that had been empty for years.',
      },
      {
        text: 'Voluntários limparam a areia e apagaram as luzes perto do mar.',
        glosses:
          'volunteers / cleaned / the / sand / and / turned off / the / lights / near / the / sea',
        translation: 'Volunteers cleaned the sand and turned off the lights near the sea.',
      },
      {
        text: 'Agora, os filhotes conseguem encontrar o caminho até a água.',
        glosses: 'now / the / hatchlings / can / find / the / way / to / the / water',
        translation: 'Now the hatchlings can find their way to the water.',
      },
      {
        text: 'Os pesquisadores contaram mais de duzentos ninhos este ano.',
        glosses: 'the / researchers / counted / more / than / two hundred / nests / this / year',
        translation: 'The researchers counted more than two hundred nests this year.',
      },
      {
        text: 'Eles pedem que os turistas não toquem nos ovos.',
        glosses: 'they / ask / that / the / tourists / not / touch / on the / eggs',
        translation: 'They ask tourists not to touch the eggs.',
      },
    ],
  },
];

// Fake timings: longer words take longer, with pauses at punctuation and between stories.
// Real timings come from the audio.
function pauseAfterMs(text: string): number {
  if (/[.!?]$/.test(text)) return 500;
  if (/[,;:]$/.test(text)) return 250;
  return 60;
}

function buildTranscript() {
  const words: Word[] = [];
  const stories: Story[] = [];
  const sentenceTranslations: string[] = [];
  let timeMs = 800;

  rawStories.forEach((rawStory, storyNumber) => {
    const storyId = `story-${storyNumber + 1}`;
    const storyWords: Word[] = [];

    for (const sentence of rawStory.sentences) {
      const sentenceIndex = sentenceTranslations.length;
      sentenceTranslations.push(sentence.translation);

      const texts = sentence.text.split(/\s+/);
      const glosses = sentence.glosses.split(' / ');
      // A gloss list one short shifts every gloss after it, so fail loudly instead.
      if (texts.length !== glosses.length) {
        throw new Error(
          `"${sentence.text}" has ${texts.length} words but ${glosses.length} glosses`,
        );
      }

      texts.forEach((text, position) => {
        const durationMs = 200 + 55 * text.length;
        const word: Word = {
          index: words.length,
          text,
          storyId,
          sentenceIndex,
          gloss: glosses[position] ?? '',
          startMs: timeMs,
          endMs: timeMs + durationMs,
        };
        words.push(word);
        storyWords.push(word);
        timeMs = word.endMs + pauseAfterMs(text);
      });
    }

    stories.push({ id: storyId, title: rawStory.title, words: storyWords });
    timeMs += 1200;
  });

  return { words, stories, sentenceTranslations, durationMs: timeMs };
}

const transcript = buildTranscript();

export const latestEpisode: Episode = {
  slug: '2026-11-12',
  title: 'Ônibus elétricos, uma biblioteca à noite e tartarugas na Bahia',
  date: '2026-11-12',
  summary:
    'Three short stories: São Paulo tests electric buses, a library in Recife stays open until midnight, and sea turtles come back to a beach in Bahia.',
  ...transcript,
  hasOwnTranscript: true,
};

const loremTitles = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit',
  'Sed do eiusmod tempor incididunt ut labore',
  'Ut enim ad minim veniam, quis nostrud exercitation',
  'Duis aute irure dolor in reprehenderit in voluptate',
  'Excepteur sint occaecat cupidatat non proident',
  'Sunt in culpa qui officia deserunt mollit',
  'Nemo enim ipsam voluptatem quia voluptas sit',
  'Neque porro quisquam est, qui dolorem ipsum',
];

const DAY_MS = 24 * 60 * 60 * 1000;

// Two a week, on Thursdays and Sundays, going back from the latest.
function buildOlderEpisodes(count: number): Episode[] {
  const episodes: Episode[] = [];
  let timeMs = Date.UTC(2026, 10, 12);

  for (let number = 1; number <= count; number += 1) {
    const daysBack = number % 2 === 1 ? 4 : 3;
    timeMs -= daysBack * DAY_MS;
    const date = new Date(timeMs).toISOString().slice(0, 10);

    episodes.push({
      ...latestEpisode,
      slug: date,
      date,
      title: loremTitles[number % loremTitles.length] ?? 'Lorem ipsum',
      summary: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.',
      hasOwnTranscript: false,
    });
  }

  return episodes;
}

// Newest first.
export const episodes: Episode[] = [latestEpisode, ...buildOlderEpisodes(47)];

export function findEpisode(slug: string): Episode | undefined {
  return episodes.find((episode) => episode.slug === slug);
}
