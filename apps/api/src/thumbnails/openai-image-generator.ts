import type OpenAI from 'openai';

import type { ImageGenerator, ThumbnailRequest } from './image-generator';

export class OpenAiImageGenerator implements ImageGenerator {
  constructor(private readonly client: OpenAI) {}

  async generate({ prompt, count }: ThumbnailRequest): Promise<Buffer[]> {
    const response = await this.client.images.generate({
      // Flare takes ~30 seconds, Sunburst ~2 minutes, at the same price. The admin waits for it.
      model: 'gpt-image-2.6-flare',
      prompt,
      n: count,
      // YouTube's thumbnail size. Custom sizes must divide by 16.
      size: '1280x720',
      output_format: 'png',
      // The title has to be readable.
      quality: 'high',
    });

    const thumbnails: Buffer[] = [];
    for (const image of response.data ?? []) {
      if (image.b64_json) thumbnails.push(Buffer.from(image.b64_json, 'base64'));
    }

    if (thumbnails.length < count) {
      throw new Error(`OpenAI returned ${thumbnails.length} of ${count} images`);
    }
    return thumbnails;
  }
}
