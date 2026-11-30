export type ThumbnailRequest = {
  // What to draw and in what style: colour, title, date.
  prompt: string;
  count: number;
};

/** One image provider. Returns PNGs; throws when the provider fails or returns fewer than asked. */
export interface ImageGenerator {
  generate(request: ThumbnailRequest): Promise<Buffer[]>;
}
