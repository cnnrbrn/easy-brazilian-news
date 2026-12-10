import { type CoverColour, coverColourSchema } from '@ebn/contracts';

// The colour after the latest episode's, so two episodes in a row never match.
export function nextCoverColour(latest: CoverColour | null): CoverColour {
  const rotation = coverColourSchema.options;
  if (latest === null) return rotation[0];

  const nextIndex = (rotation.indexOf(latest) + 1) % rotation.length;
  // The remainder is always a valid index; the fallback only satisfies the type checker.
  return rotation[nextIndex] ?? rotation[0];
}
