import type { DraftedStory, ScriptSource } from '@ebn/contracts';

import type { CheckedStory } from './check-stories';
import { quoteProblems } from './quote-check';
import type { SourceArticle, WrittenStory } from './write-stories';

/**
 * Joins the writer's story, the checker's version and the code checks. Changes are found by
 * comparing the text, not by trusting the checker's word.
 */
export function draftedStory(
  written: WrittenStory,
  checked: CheckedStory | null,
  articleFor: (id: string) => SourceArticle,
): DraftedStory {
  return {
    title: checked?.title ?? written.title,
    sentences: written.sentences.map((sentence, index) => {
      const checkedSentence = checked?.sentences[index];
      const text = checkedSentence?.text ?? sentence.text;
      // The checker can rewrite a sentence, so it gives the quote for its own version.
      const quote = checkedSentence?.quote ?? sentence.quote;
      const article = articleFor(checkedSentence?.article ?? sentence.article);

      // The code checks the final text and quote, not the checker's word.
      const flags = quoteProblems(text, quote, `${article.title}\n${article.text}`);
      // "partial" often means two true facts from different lines of the article: fine for learners.
      if (checkedSentence?.support === 'none') {
        flags.push(`The checker says the articles don't back this. ${checkedSentence.note}`.trim());
      }

      return {
        text,
        writtenText: text === sentence.text ? null : sentence.text,
        quote,
        source: { title: article.title, url: article.url },
        flags,
      };
    }),
  };
}

// Several sentences, and stories, can use the same article.
export function uniqueSources(stories: DraftedStory[]): ScriptSource[] {
  const byUrl = new Map<string, ScriptSource>();
  for (const story of stories) {
    for (const sentence of story.sentences) byUrl.set(sentence.source.url, sentence.source);
  }
  return [...byUrl.values()];
}
