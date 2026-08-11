import { describe, expect, it } from 'vitest';
import {
  adminCredentialsSchema,
  articleCreateSchema,
  articleUpdateSchema,
  commentSchema,
  loginSchema,
  messageSchema,
  normalizeEmail,
  projectSchema,
  skillSchema,
  socialLinkSchema,
} from './validation';

describe('loginSchema', () => {
  it('accepts a valid email and password', () => {
    expect(loginSchema.parse({ email: 'a@b.com', password: 'secret' })).toEqual({
      email: 'a@b.com',
      password: 'secret',
    });
  });

  it('rejects a malformed email', () => {
    expect(loginSchema.safeParse({ email: 'not-an-email', password: 'secret' }).success).toBe(false);
  });

  it('rejects passwords shorter than 6 characters', () => {
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'short' }).success).toBe(false);
  });
});

describe('normalizeEmail', () => {
  it('trims whitespace and lowercases', () => {
    expect(normalizeEmail('  Admin@Example.COM ')).toBe('admin@example.com');
  });
});

describe('projectSchema', () => {
  const valid = {
    title: 'Portfolio',
    description: 'A site',
    techStack: ['react', 'node'],
  };

  it('accepts the minimal required fields', () => {
    expect(projectSchema.parse(valid).techStack).toEqual(['react', 'node']);
  });

  it('accepts empty strings for optional links', () => {
    expect(projectSchema.safeParse({ ...valid, githubLink: '', liveLink: '' }).success).toBe(true);
  });

  it('accepts valid URLs for links', () => {
    expect(
      projectSchema.safeParse({ ...valid, githubLink: 'https://github.com/x/y' }).success,
    ).toBe(true);
  });

  it('rejects a non-URL link', () => {
    expect(projectSchema.safeParse({ ...valid, liveLink: 'nope' }).success).toBe(false);
  });

  it('rejects an empty title and a non-array techStack', () => {
    expect(projectSchema.safeParse({ ...valid, title: '' }).success).toBe(false);
    expect(projectSchema.safeParse({ ...valid, techStack: 'react' }).success).toBe(false);
  });
});

describe('commentSchema', () => {
  it('defaults the author to Anonymous', () => {
    expect(commentSchema.parse({ text: 'nice' })).toEqual({ text: 'nice', author: 'Anonymous' });
  });

  it('keeps a provided author', () => {
    expect(commentSchema.parse({ text: 'nice', author: 'Ozodbek' }).author).toBe('Ozodbek');
  });

  it('rejects empty text', () => {
    expect(commentSchema.safeParse({ text: '' }).success).toBe(false);
  });
});

describe('skillSchema', () => {
  it('defaults percentage to 80', () => {
    expect(skillSchema.parse({ name: 'TS', category: 'Lang' }).percentage).toBe(80);
  });

  it('accepts percentages at the boundaries', () => {
    expect(skillSchema.parse({ name: 'TS', category: 'Lang', percentage: 0 }).percentage).toBe(0);
    expect(skillSchema.parse({ name: 'TS', category: 'Lang', percentage: 100 }).percentage).toBe(100);
  });

  it('rejects out-of-range percentages', () => {
    expect(skillSchema.safeParse({ name: 'TS', category: 'Lang', percentage: 101 }).success).toBe(false);
    expect(skillSchema.safeParse({ name: 'TS', category: 'Lang', percentage: -1 }).success).toBe(false);
  });

  it('rejects a missing category', () => {
    expect(skillSchema.safeParse({ name: 'TS' }).success).toBe(false);
  });
});

describe('socialLinkSchema', () => {
  it('accepts a platform with a valid URL', () => {
    expect(socialLinkSchema.parse({ platform: 'github', url: 'https://github.com/ozodbek' })).toEqual({
      platform: 'github',
      url: 'https://github.com/ozodbek',
    });
  });

  it('rejects an invalid URL', () => {
    expect(socialLinkSchema.safeParse({ platform: 'github', url: 'github' }).success).toBe(false);
  });
});

describe('articleCreateSchema', () => {
  it('defaults published to false', () => {
    expect(articleCreateSchema.parse({ title: 'T', content: 'C' }).published).toBe(false);
  });

  it('requires title and content', () => {
    expect(articleCreateSchema.safeParse({ title: 'T' }).success).toBe(false);
    expect(articleCreateSchema.safeParse({ content: 'C' }).success).toBe(false);
  });
});

describe('articleUpdateSchema', () => {
  it('allows partial updates', () => {
    expect(articleUpdateSchema.parse({ published: true })).toEqual({ published: true });
  });

  it('rejects an empty title when provided', () => {
    expect(articleUpdateSchema.safeParse({ title: '' }).success).toBe(false);
  });
});

describe('messageSchema', () => {
  it('accepts a complete contact message', () => {
    const data = { name: 'Ozodbek', email: 'a@b.com', message: 'Hello' };
    expect(messageSchema.parse(data)).toEqual(data);
  });

  it('rejects a bad email or empty message', () => {
    expect(messageSchema.safeParse({ name: 'A', email: 'x', message: 'Hi' }).success).toBe(false);
    expect(messageSchema.safeParse({ name: 'A', email: 'a@b.com', message: '' }).success).toBe(false);
  });
});

describe('adminCredentialsSchema', () => {
  it('allows an empty password (meaning unchanged)', () => {
    expect(adminCredentialsSchema.parse({ email: 'a@b.com', password: '' }).password).toBe('');
  });

  it('rejects a short non-empty password', () => {
    expect(adminCredentialsSchema.safeParse({ email: 'a@b.com', password: 'abc' }).success).toBe(false);
  });
});
