import { z } from "zod";

export const noteCollectionSchema = z.enum([
  "inbox",
  "medicine",
  "theology",
  "philosophy",
  "psychology",
  "technology",
  "reflections",
]);
export type NoteCollection = z.infer<typeof noteCollectionSchema>;

export const sourceKindSchema = z.enum([
  "book",
  "article",
  "video",
  "website",
  "other",
]);
export type SourceKind = z.infer<typeof sourceKindSchema>;

export const noteInputSchema = z.object({
  title: z.string().min(1, "Title required").max(200),
  content: z.string().max(200_000).default(""),
  collection: noteCollectionSchema.default("inbox"),
  is_pinned: z.boolean().default(false),
  topic_id: z.string().uuid().nullable().default(null),
  lecture_id: z.string().uuid().nullable().default(null),
});
export type NoteInput = z.infer<typeof noteInputSchema>;

export const sourceInputSchema = z.object({
  title: z.string().min(1, "Title required").max(200),
  url: z.string().url().max(2000).optional().nullable().or(z.literal("")),
  kind: sourceKindSchema.default("website"),
  author: z.string().max(200).optional().nullable(),
});
export type SourceInput = z.infer<typeof sourceInputSchema>;

export type Note = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  collection: NoteCollection;
  is_pinned: boolean;
  topic_id: string | null;
  lecture_id: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Tag = {
  id: string;
  user_id: string;
  name: string;
  deleted_at: string | null;
  created_at: string;
};

export type Source = {
  id: string;
  user_id: string;
  note_id: string;
  title: string;
  url: string | null;
  kind: SourceKind;
  author: string | null;
  created_at: string;
};