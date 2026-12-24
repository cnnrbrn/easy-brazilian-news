import type { CopyField } from '@ebn/contracts';

import type { Prompt } from './text-generator';

const ABOUT_THE_SCRIPT =
  'The input is the script of one episode of Easy Brazilian News: short news stories from ' +
  'Brazil, read slowly in Brazilian Portuguese for English speakers learning the language. ' +
  'Lines starting with "# " are story titles.';

const BRITISH_SPELLING = 'Use British spelling, for example "colour", "organise" and "centre".';

const INSTRUCTIONS: Record<CopyField, string> = {
  title: [
    ABOUT_THE_SCRIPT,
    'Write the episode title in English, shown on the site and in search results.',
    'One line, at most 60 characters, in sentence case.',
    'Name the main stories in plain words, for example "Two days off a week, a deadly storm and racism in Brazil".',
    'Use only what the script says: add no names, numbers or details it does not contain.',
    'Plain text only: no quotation marks, Markdown or full stop at the end.',
    BRITISH_SPELLING,
    'Reply with the title and nothing else.',
  ].join('\n'),
  summary: [
    ABOUT_THE_SCRIPT,
    'Write a summary of the episode in English, shown next to the video.',
    'One short paragraph per story, in order, 25 to 35 words each, separated by blank lines.',
    'Use plain words a learner would follow.',
    'Say what each decision or conflict is about and who wants what, using the facts in the script. Never leave a vague word like "rules" or "changes" without saying rules or changes to what.',
    'Use only what the script says: add no background, names, numbers or details it does not contain.',
    'Plain text only: no headings, lists, Markdown or quotation marks.',
    BRITISH_SPELLING,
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
    BRITISH_SPELLING,
    'Reply with the meta description and nothing else.',
  ].join('\n'),
};

export function copyPrompt(field: CopyField, script: string): Prompt {
  return { instructions: INSTRUCTIONS[field], input: script };
}

const ENGLISH_TITLES_INSTRUCTIONS = [
  ABOUT_THE_SCRIPT,
  'Write a short English title for each story, used in the YouTube title and its chapters.',
  'One title per line, in script order, one line for every "# " line in the script.',
  'Two to four words each, in Title Case, saying what the story is about, for example "New Rules for Big Tech".',
  'Use only what the script says: add no names, numbers or details it does not contain.',
  'Plain text only: no numbering, bullets, quotation marks or Markdown.',
  BRITISH_SPELLING,
  'Reply with the titles and nothing else.',
].join('\n');

export function englishTitlesPrompt(script: string): Prompt {
  return { instructions: ENGLISH_TITLES_INSTRUCTIONS, input: script };
}
