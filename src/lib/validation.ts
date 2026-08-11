import { z } from 'zod';

const optionalText = z.string().optional().or(z.literal(''));
const optionalUrl = z.string().url().optional().or(z.literal(''));

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const projectSchema = z.object({
  title: z.string().min(1),
  title_uz: optionalText,
  title_ru: optionalText,
  description: z.string().min(1),
  description_uz: optionalText,
  description_ru: optionalText,
  techStack: z.array(z.string()),
  githubLink: optionalUrl,
  liveLink: optionalUrl,
  imageUrl: optionalText,
});

export const commentSchema = z.object({
  text: z.string().min(1),
  author: z.string().optional().default('Anonymous'),
});

export const skillSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  category_uz: optionalText,
  category_ru: optionalText,
  percentage: z.number().min(0).max(100).optional().default(80),
});

export const socialLinkSchema = z.object({
  platform: z.string().min(1),
  url: z.string().url(),
});

export const articleCreateSchema = z.object({
  title: z.string().min(1),
  title_uz: optionalText,
  title_ru: optionalText,
  content: z.string().min(1),
  content_uz: optionalText,
  content_ru: optionalText,
  published: z.boolean().default(false),
});

export const articleUpdateSchema = z.object({
  title: z.string().min(1).optional(),
  title_uz: optionalText,
  title_ru: optionalText,
  content: z.string().min(1).optional(),
  content_uz: optionalText,
  content_ru: optionalText,
  published: z.boolean().optional(),
});

export const messageSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  message: z.string().min(1),
});

export const adminCredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).optional().or(z.literal('')),
});

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
