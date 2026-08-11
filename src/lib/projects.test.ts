import { describe, expect, it } from 'vitest';
import { serializeTechStack, withParsedTechStack } from './projects';

describe('serializeTechStack', () => {
  it('stores the tech stack as a JSON string', () => {
    expect(serializeTechStack(['react', 'node'])).toBe('["react","node"]');
  });

  it('handles an empty stack', () => {
    expect(serializeTechStack([])).toBe('[]');
  });
});

describe('withParsedTechStack', () => {
  it('parses the stored tech stack and preserves other fields', () => {
    expect(withParsedTechStack({ id: '1', title: 'P', techStack: '["react"]' })).toEqual({
      id: '1',
      title: 'P',
      techStack: ['react'],
    });
  });

  it('round-trips through serializeTechStack', () => {
    const stack = ['react', 'prisma', 'express'];
    expect(withParsedTechStack({ techStack: serializeTechStack(stack) }).techStack).toEqual(stack);
  });

  it('throws on malformed stored JSON', () => {
    expect(() => withParsedTechStack({ techStack: 'not json' })).toThrow();
  });
});
