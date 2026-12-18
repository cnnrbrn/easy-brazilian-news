import type { Word } from '@ebn/contracts';

// `index` is the word's place in the whole transcript, the number spokenWordIndex returns.
export type TranscriptWord = { text: string; index: number };

// `anchor` is `story-1`, `story-2`... for titled stories, the targets of the summary's links.
// `titleWords` is empty for a story with no title.
export type Story = {
  anchor: string | null;
  titleWords: TranscriptWord[];
  bodyWords: TranscriptWord[];
};

// Splits the transcript at each story title. Words before the first title form a story with no title.
export function toStories(words: Word[]): Story[] {
  const stories: Story[] = [];
  let titleCount = 0;
  let titleWords: TranscriptWord[] = [];
  let bodyWords: TranscriptWord[] = [];

  function closeStory() {
    if (titleWords.length === 0 && bodyWords.length === 0) return;

    if (titleWords.length > 0) {
      titleCount += 1;
      stories.push({ anchor: `story-${titleCount}`, titleWords, bodyWords });
    } else {
      stories.push({ anchor: null, titleWords, bodyWords });
    }

    titleWords = [];
    bodyWords = [];
  }

  for (const [index, word] of words.entries()) {
    // A title word after body text starts the next story.
    if (word.title && bodyWords.length > 0) closeStory();

    if (word.title) {
      titleWords.push({ text: word.text, index });
    } else {
      bodyWords.push({ text: word.text, index });
    }
  }
  closeStory();

  return stories;
}
