// "urnas," becomes "urnas". Only the ends, so "segunda-feira" keeps its hyphen, and "%" stays.
export function withoutPunctuation(word: string) {
  return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%]+$/gu, '');
}
