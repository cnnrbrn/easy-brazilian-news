import type { CopyField } from '@ebn/contracts';

import type { Prompt } from './text-generator';

const ABOUT_THE_SCRIPT =
  'The input is the script of one episode of Easy Brazilian News: short news stories from ' +
  'Brazil, read slowly in Brazilian Portuguese for English speakers learning the language. ' +
  'Lines starting with "# " are story titles.';

const INSTRUCTIONS: Record<CopyField, string> = {
  summary: [
    ABOUT_THE_SCRIPT,
    'Write a summary of the episode in English, shown next to the video.',
    'One short paragraph per story, in order, 25 to 35 words each, separated by blank lines.',
    'Use plain words a learner would follow.',
    'Say what each decision or conflict is about and who wants what, using the facts in the script. Never leave a vague word like "rules" or "changes" without saying rules or changes to what.',
    'Use only what the script says: add no background, names, numbers or details it does not contain.',
    'Plain text only: no headings, lists, Markdown or quotation marks.',
    'Reply with the summary and nothing else.',
  ].join('\n'),
  metaDescription: [
    ABOUT_THE_SCRIPT,
    'Write the meta description for the episode page, shown under its title in search results.',
    'English, one sentence, at most 155 characters.',
    'Name the main stories, and say it is Brazilian news in slow, easy Portuguese.',
    'Always use the word "slow": learners search for slow Portuguese news.',
    'Use only what the script says: add no background, names, numbers or details it does not contain.',
    'Plain text only: no quotation marks or Markdown.',
    'Reply with the meta description and nothing else.',
  ].join('\n'),
};

export function copyPrompt(field: CopyField, script: string): Prompt {
  return { instructions: INSTRUCTIONS[field], input: script };
}
