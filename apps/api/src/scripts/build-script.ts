// What the AI writes: plain text only. The markup the audio and video need is added here, so a
// model can't get a pause or a title marker wrong.
export type Story = { title: string; sentences: string[] };

// " -- " is a short pause between sentences; " -- -- --" a longer one after each part.
const PAUSE = ' -- ';
const LONG_PAUSE = ' -- -- --';

// "notícias" is feminine, so two is "duas".
const COUNT_WORDS: Record<number, string> = { 2: 'duas', 3: 'três', 4: 'quatro' };

const OUTRO = [
  'Por hoje é só.',
  'Obrigado por ouvir.',
  'Em easybraziliannews.com você encontra a transcrição e um resumo em inglês.',
  'Tudo grátis.',
].join(PAUSE);

function intro(storyCount: number) {
  const countWord = COUNT_WORDS[storyCount];
  if (!countWord) throw new Error(`No intro for ${storyCount} stories`);

  const sentences = [
    'Olá.',
    'Bem-vindos às notícias do Brasil em português fácil.',
    `Esta semana temos ${countWord} notícias para você.`,
  ];
  return sentences.join(PAUSE) + LONG_PAUSE;
}

// A "# " line is a title on screen. The title line ends in a pause too, before the story starts.
function storyBlock(story: Story) {
  return `# ${story.title}${PAUSE.trimEnd()}\n${story.sentences.join(PAUSE)}${LONG_PAUSE}`;
}

/** The whole script, in the format the audio and line breaks expect. */
export function buildScript(stories: Story[]): string {
  return [intro(stories.length), ...stories.map(storyBlock), OUTRO].join('\n\n');
}
