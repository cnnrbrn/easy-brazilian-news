import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// apps/api/assets locally; /app/assets in the Docker image. Same depth from src/ and dist/.
const EXAMPLES_DIR = join(__dirname, '..', '..', 'assets', 'thumbnail-examples');

// OpenAI's limit on reference images per request.
const MAX_EXAMPLES = 16;

/** Past thumbnails we liked, sent to OpenAI as style references. Read once at startup. */
export function loadThumbnailExamples(): Buffer[] {
  if (!existsSync(EXAMPLES_DIR)) return [];

  return readdirSync(EXAMPLES_DIR)
    .filter((name) => name.endsWith('.png'))
    .sort()
    .slice(0, MAX_EXAMPLES)
    .map((name) => readFileSync(join(EXAMPLES_DIR, name)));
}
