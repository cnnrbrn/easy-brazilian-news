import { toFile } from 'openai';
import type OpenAI from 'openai';

import type { ImageGenerator, ThumbnailRequest } from './image-generator';

// Added to the prompt when examples are sent, so the model copies their style, not their content.
const EXAMPLES_NOTE =
  'The attached images are earlier thumbnails. Match their style: layout, type, colours and line drawing. Draw new content for this story; do not copy their subjects or text.';

const SETTINGS = {
  // Flare takes ~30 seconds, Sunburst ~2 minutes, at the same price. The admin waits for it.
  model: 'gpt-image-2.6-flare',
  // YouTube's thumbnail size. Custom sizes must divide by 16.
  size: '1280x720',
  output_format: 'png',
  // The title has to be readable.
  quality: 'high',
} as const;

export class OpenAiImageGenerator implements ImageGenerator {
  // examples: PNGs of past thumbnails, used as style references when there are any.
  constructor(
    private readonly client: OpenAI,
    private readonly examples: Buffer[] = [],
  ) {}

  async generate({ prompt, count }: ThumbnailRequest): Promise<Buffer[]> {
    const response = await this.request(prompt, count);

    const thumbnails: Buffer[] = [];
    for (const image of response.data ?? []) {
      if (image.b64_json) thumbnails.push(Buffer.from(image.b64_json, 'base64'));
    }

    if (thumbnails.length < count) {
      throw new Error(`OpenAI returned ${thumbnails.length} of ${count} images`);
    }
    return thumbnails;
  }

  // Only the edit endpoint takes reference images, so it's used whenever there are examples.
  private async request(prompt: string, count: number) {
    if (this.examples.length === 0) {
      return this.client.images.generate({ ...SETTINGS, prompt, n: count });
    }

    const exampleFiles = await Promise.all(
      this.examples.map((png, index) =>
        toFile(png, `example-${index + 1}.png`, { type: 'image/png' }),
      ),
    );

    return this.client.images.edit({
      ...SETTINGS,
      image: exampleFiles,
      prompt: `${EXAMPLES_NOTE}\n${prompt}`,
      n: count,
    });
  }
}
