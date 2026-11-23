import type { Word } from '@ebn/contracts';

// `anchor` is `story-1`, `story-2`... for titled stories, the targets of the summary's links.
export type Story = { anchor: string | null; title: string | null; text: string };

// Splits the transcript at each story title. Words before the first title form a story with no title.
export function toStories(words: Word[]): Story[] {
  const stories: Story[] = [];
  let titleCount = 0;
  let titleWords: string[] = [];
  let textWords: string[] = [];

  function closeStory() {
    if (titleWords.length === 0 && textWords.length === 0) return;

    if (titleWords.length > 0) {
      titleCount += 1;
      stories.push({
        anchor: `story-${titleCount}`,
        title: titleWords.join(' '),
        text: textWords.join(' '),
      });
    } else {
      stories.push({ anchor: null, title: null, text: textWords.join(' ') });
    }

    titleWords = [];
    textWords = [];
  }

  for (const word of words) {
    // A title word after body text starts the next story.
    if (word.title && textWords.length > 0) closeStory();

    if (word.title) {
      titleWords.push(word.text);
    } else {
      textWords.push(word.text);
    }
  }
  closeStory();

  return stories;
}
