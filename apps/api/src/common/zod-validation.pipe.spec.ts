import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { ZodValidationPipe } from './zod-validation.pipe';

const schema = z
  .object({
    title: z.string().min(1),
    count: z.number().int().optional(),
  })
  .strict();

const pipe = new ZodValidationPipe(schema);

describe('ZodValidationPipe', () => {
  it('returns the parsed value', () => {
    expect(pipe.transform({ title: 'Cheia no Rio', count: 2 })).toEqual({
      title: 'Cheia no Rio',
      count: 2,
    });
  });

  it('rejects an unknown key rather than dropping it', () => {
    expect(() => pipe.transform({ title: 'ok', slug: 'mine' })).toThrow(
      BadRequestException,
    );
  });

  it('names the offending field', () => {
    try {
      pipe.transform({ title: '' });
      expect.unreachable('should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        errors: [{ field: 'title' }],
      });
    }
  });

  it('reports every issue at once', () => {
    try {
      pipe.transform({ title: '', count: 1.5 });
      expect.unreachable('should have thrown');
    } catch (error) {
      const response = (error as BadRequestException).getResponse() as {
        errors: unknown[];
      };

      expect(response.errors).toHaveLength(2);
    }
  });

  it('rejects a payload that is not an object', () => {
    expect(() => pipe.transform('nope')).toThrow(BadRequestException);
  });
});
