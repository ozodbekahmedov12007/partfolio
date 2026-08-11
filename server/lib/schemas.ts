import { z } from 'zod';

/** Optional free text that also accepts an empty string. */
export const optionalText = z.string().optional().or(z.literal(''));

/** Optional URL that also accepts an empty string. */
export const optionalUrl = z.string().url().optional().or(z.literal(''));

/**
 * Builds the `field`, `field_uz` and `field_ru` shape used by every
 * translatable model, with the base field required or optional.
 */
type Translations<F extends string> = { [K in `${F}_uz` | `${F}_ru`]: typeof optionalText };

export function localizedText<F extends string>(field: F): { [K in F]: z.ZodString } & Translations<F>;
export function localizedText<F extends string>(
  field: F,
  options: { required: false }
): { [K in F]: z.ZodOptional<z.ZodString> } & Translations<F>;
export function localizedText<F extends string>(
  field: F,
  { required = true }: { required?: boolean } = {}
): { [K in F]: z.ZodString | z.ZodOptional<z.ZodString> } & Translations<F> {
  const base = z.string().min(1);
  return {
    [field]: required ? base : base.optional(),
    [`${field}_uz`]: optionalText,
    [`${field}_ru`]: optionalText,
  } as { [K in F]: z.ZodString | z.ZodOptional<z.ZodString> } & Translations<F>;
}
