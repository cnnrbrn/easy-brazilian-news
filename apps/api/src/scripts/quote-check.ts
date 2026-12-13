// Checks in code, for free, that the quote is real and the sentence's numbers are in the article.
// A model can still misread a real quote; the checker model judges that.

// Lower case, letters and digits only, single spaces: so curly quotes, dashes and line breaks
// don't hide a real match.
function normalize(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

// Scripts round on purpose: 1.720 can be "mais de mil e quinhentos". 17 mil can't.
const ROUNDING = 0.25;

const WORD_VALUES: Record<string, number> = {
  zero: 0,
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  três: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
  dez: 10,
  onze: 11,
  doze: 12,
  treze: 13,
  catorze: 14,
  quatorze: 14,
  quinze: 15,
  dezesseis: 16,
  dezessete: 17,
  dezoito: 18,
  dezenove: 19,
  vinte: 20,
  trinta: 30,
  quarenta: 40,
  cinquenta: 50,
  sessenta: 60,
  setenta: 70,
  oitenta: 80,
  noventa: 90,
  cem: 100,
  cento: 100,
  duzentos: 200,
  duzentas: 200,
  trezentos: 300,
  trezentas: 300,
  quatrocentos: 400,
  quatrocentas: 400,
  quinhentos: 500,
  quinhentas: 500,
  seiscentos: 600,
  seiscentas: 600,
  setecentos: 700,
  setecentas: 700,
  oitocentos: 800,
  oitocentas: 800,
  novecentos: 900,
  novecentas: 900,
};

const SCALES: Record<string, number> = {
  mil: 1_000,
  milhão: 1_000_000,
  milhões: 1_000_000,
  bilhão: 1_000_000_000,
  bilhões: 1_000_000_000,
  trilhão: 1_000_000_000_000,
  trilhões: 1_000_000_000_000,
};

type FoundNumber = { text: string; value: number; isYear: boolean };

// "e" adds a smaller part: "vinte e sete", "mil e setecentos". In "vinte e sete e dois mil",
// nothing is smaller than "sete", so "dois mil" is a new number.
function isSmallerPart(previous: string | undefined, next: string | undefined): boolean {
  const previousValue = WORD_VALUES[previous ?? ''] ?? SCALES[previous ?? ''];
  const nextValue = WORD_VALUES[next ?? ''];
  if (previousValue === undefined || nextValue === undefined) return false;
  // 1 for "sete", 10 for "vinte", 1000 for "mil".
  const place = 10 ** Math.floor(Math.log10(previousValue));
  return nextValue < place;
}

// "1.720" is 1720 and "9,3" is 9.3, the Portuguese way. "1.5" stays 1.5.
function digitValue(token: string): number {
  return Number(token.replace(/\.(?=\d{3}(?!\d))/g, '').replace(',', '.'));
}

function readDigits(tokens: string[], start: number): { found: FoundNumber; next: number } {
  const token = tokens[start] ?? '';
  const scale = SCALES[tokens[start + 1] ?? ''];
  const value = digitValue(token) * (scale ?? 1);
  const isYear = !scale && /^\d{4}$/.test(token) && value >= 1900 && value <= 2100;
  const next = scale ? start + 2 : start + 1;
  return { found: { text: tokens.slice(start, next).join(' '), value, isYear }, next };
}

// "cento e quarenta mil": 100 + 40, times 1000. "mil e setecentos": 1000, then + 700.
function readWords(tokens: string[], start: number): { found: FoundNumber; next: number } | null {
  // The "cento" of "nove por cento" isn't 100.
  if (tokens[start] === 'cento' && tokens[start - 1] === 'por') return null;

  let total = 0;
  let current = 0;
  let end = start;
  let index = start;
  while (index < tokens.length) {
    const token = tokens[index] ?? '';
    const scale = SCALES[token];
    const value = WORD_VALUES[token];
    const half = tokens[index + 1] === 'meio' || tokens[index + 1] === 'meia';
    if (token === 'e' && end > start && half) {
      // "um milhão e meio" is 1,500,000. "dois e meio" is 2.5.
      const previousScale = SCALES[tokens[index - 1] ?? ''];
      total += previousScale ? previousScale / 2 : 0.5;
      index += 2;
      end = index;
      continue;
    }
    if (scale !== undefined) {
      total += (current || 1) * scale;
      current = 0;
    } else if (value !== undefined) {
      current += value;
    } else if (
      token === 'e' &&
      end > start &&
      isSmallerPart(tokens[index - 1], tokens[index + 1])
    ) {
      index += 1;
      continue;
    } else {
      break;
    }
    index += 1;
    end = index;
  }
  if (end === start) return null;

  let value = total + current;
  // "quatro vírgula oitenta e dois" is 4.82.
  const decimals = tokens[end] === 'vírgula' ? readWords(tokens, end + 1) : null;
  if (decimals) {
    value += decimals.found.value / 10 ** String(decimals.found.value).length;
    end = decimals.next;
  }

  const words = tokens.slice(start, end);
  // "uma pessoa" is an article, not a count.
  if (words.length === 1 && (words[0] === 'um' || words[0] === 'uma')) return null;
  return { found: { text: words.join(' '), value, isYear: false }, next: end };
}

// Numbers in digits, in words, or both: "1.200", "mil e duzentos", "1,5 milhão".
function numbersIn(text: string): FoundNumber[] {
  const tokens =
    text
      .normalize('NFC')
      .toLowerCase()
      .match(/\d+(?:[.,]\d+)*|\p{L}+/gu) ?? [];
  const found: FoundNumber[] = [];
  let index = 0;
  while (index < tokens.length) {
    const read = /^\d/.test(tokens[index] ?? '')
      ? readDigits(tokens, index)
      : readWords(tokens, index);
    if (read) {
      found.push(read.found);
      index = read.next;
    } else {
      index += 1;
    }
  }
  return found;
}

function matches(number: FoundNumber, quoteNumber: FoundNumber): boolean {
  if (number.isYear) return number.value === quoteNumber.value;
  return Math.abs(number.value - quoteNumber.value) <= ROUNDING * quoteNumber.value;
}

function describeNumber(number: FoundNumber): string {
  return /^\d/.test(number.text) ? number.text : `${number.text} (${number.value})`;
}

/** What's wrong with a sentence's quote, in words. Empty when the quote checks out. articleText includes the title. */
export function quoteProblems(sentence: string, quote: string, articleText: string): string[] {
  const normalizedQuote = normalize(quote);
  if (normalizedQuote === '') return ['No quote given.'];

  const problems: string[] = [];
  if (!normalize(articleText).includes(normalizedQuote)) {
    problems.push("The quote isn't in the article.");
  }

  // Numbers are checked against the whole article: a sentence can join two facts from different lines.
  const articleNumbers = numbersIn(articleText);
  for (const number of numbersIn(sentence)) {
    if (!articleNumbers.some((articleNumber) => matches(number, articleNumber))) {
      problems.push(`${describeNumber(number)} isn't in the article.`);
    }
  }
  return problems;
}
