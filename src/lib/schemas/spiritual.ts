import { z } from "zod";

export const memorizationStatusSchema = z.enum([
  "not_started",
  "learning",
  "memorized",
]);
export type MemorizationStatus = z.infer<typeof memorizationStatusSchema>;

export const prayerCategorySchema = z.enum([
  "praise",
  "thanksgiving",
  "confession",
  "supplication",
  "intercession",
  "other",
]);
export type PrayerCategory = z.infer<typeof prayerCategorySchema>;

export const bookmarkInputSchema = z.object({
  reference: z.string().min(1, "Reference required").max(200),
  translation: z.string().max(50).optional().nullable(),
  scripture_text: z.string().max(10000).optional().nullable(),
  interpretation: z.string().max(10000).optional().nullable(),
  questions: z.string().max(10000).optional().nullable(),
  conclusions: z.string().max(10000).optional().nullable(),
  memorization_status: memorizationStatusSchema.default("not_started"),
});
export type BookmarkInput = z.infer<typeof bookmarkInputSchema>;

export const prayerInputSchema = z.object({
  title: z.string().min(1, "Title required").max(200),
  body: z.string().max(20000).optional().nullable(),
  category: prayerCategorySchema.default("other"),
  answered: z.boolean().default(false),
  answered_note: z.string().max(5000).optional().nullable(),
});
export type PrayerInput = z.infer<typeof prayerInputSchema>;

export const reflectionInputSchema = z.object({
  reflection_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  title: z.string().min(1, "Title required").max(200),
  content: z.string().max(50000).default(""),
  scripture_reference: z.string().max(200).optional().nullable(),
});
export type ReflectionInput = z.infer<typeof reflectionInputSchema>;

export type ScriptureBookmark = {
  id: string;
  user_id: string;
  reference: string;
  translation: string | null;
  scripture_text: string | null;
  interpretation: string | null;
  questions: string | null;
  conclusions: string | null;
  memorization_status: MemorizationStatus;
  memorized_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Prayer = {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  category: PrayerCategory;
  answered: boolean;
  answered_at: string | null;
  answered_note: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type SpiritualReflection = {
  id: string;
  user_id: string;
  reflection_date: string;
  title: string;
  content: string;
  scripture_reference: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};