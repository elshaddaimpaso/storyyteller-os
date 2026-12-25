import Dexie, { type Table } from "dexie";
import type { Task } from "@/lib/schemas/productivity";
import type { Note } from "@/lib/schemas/knowledge";
import type { FinanceCategory, Transaction, Budget, SavingsGoal } from "@/lib/schemas/finance";
import type { DailyReview, Habit, HabitLog, Commitment } from "@/lib/schemas/accountability";
import type { ScriptureBookmark, Prayer, SpiritualReflection } from "@/lib/schemas/spiritual";
import type { Contact, FollowUp, Meeting } from "@/lib/schemas/relationships";
import type { Project, Milestone } from "@/lib/schemas/projects";
import type { Course, Module, Topic, Lecture, Assessment } from "@/lib/schemas/academic";
import type { StudySession, StudyGoal } from "@/lib/schemas/study";
import type { Tag, Source } from "@/lib/schemas/knowledge";
import type { Notification } from "@/lib/schemas/notifications";

export type CalendarEvent = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type NoteTag = {
  note_id: string;
  tag_id: string;
  user_id: string;
  deleted_at: string | null;
};

export type WithSync<T> = T & { _sync_status: "synced" | "pending" | "deleted" };

export type LocalTask = WithSync<Task>;
export type LocalNote = WithSync<Note>;
export type LocalCategory = WithSync<FinanceCategory>;
export type LocalTransaction = WithSync<Transaction>;
export type LocalBudget = WithSync<Budget>;
export type LocalGoal = WithSync<SavingsGoal>;
export type LocalReview = WithSync<DailyReview>;
export type LocalHabit = WithSync<Habit>;
export type LocalHabitLog = WithSync<HabitLog>;
export type LocalCommitment = WithSync<Commitment>;
export type LocalBookmark = WithSync<ScriptureBookmark>;
export type LocalPrayer = WithSync<Prayer>;
export type LocalReflection = WithSync<SpiritualReflection>;
export type LocalContact = WithSync<Contact>;
export type LocalFollowUp = WithSync<FollowUp>;
export type LocalMeeting = WithSync<Meeting>;
export type LocalProject = WithSync<Project>;
export type LocalMilestone = WithSync<Milestone>;
export type LocalCourse = WithSync<Course>;
export type LocalModule = WithSync<Module>;
export type LocalTopic = WithSync<Topic>;
export type LocalLecture = WithSync<Lecture>;
export type LocalAssessment = WithSync<Assessment>;
export type LocalStudySession = WithSync<StudySession & { updated_at?: string }>;
export type LocalStudyGoal = WithSync<StudyGoal>;
export type LocalCalendarEvent = WithSync<CalendarEvent>;
export type LocalTag = WithSync<Tag>;
export type LocalSource = WithSync<Source>;
export type LocalNoteTag = NoteTag & { _sync_status: "synced" | "pending" | "deleted" };
export type LocalNotification = WithSync<Notification>;
export type Flashcard = {
  id: string;
  user_id: string;
  note_id: string | null;
  front: string;
  back: string;
  interval_days: number;
  ease_factor: number;
  repetitions: number;
  due_at: string;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
};
export type LocalFlashcard = WithSync<Flashcard>;

export type SyncOperation = {
  id?: number;
  type: "CREATE" | "UPDATE" | "DELETE";
  status?: "pending" | "retry" | "failed";
  attempts?: number;
  last_error?: string | null;
  next_attempt_at?: number | null;
  uploaded_version?: string | null;
  table: 
    | "tasks" | "notes" 
    | "finance_categories" | "transactions" | "budgets" | "savings_goals"
    | "daily_reviews" | "habits" | "habit_logs" | "commitments"
    | "scripture_bookmarks" | "prayers" | "spiritual_reflections"
    | "contacts" | "follow_ups" | "meetings"
    | "projects" | "project_milestones"
    | "courses" | "modules" | "topics" | "lectures" | "assessments"
    | "study_sessions" | "study_goals" | "calendar_events" | "tags" | "sources"
    | "note_tags" | "notifications" | "flashcards";
  payload: Record<string, unknown> | { id: string }; 
  timestamp: number;
};

export class StoryOSDatabase extends Dexie {
  tasks!: Table<LocalTask, string>;
  notes!: Table<LocalNote, string>;
  finance_categories!: Table<LocalCategory, string>;
  transactions!: Table<LocalTransaction, string>;
  budgets!: Table<LocalBudget, string>;
  savings_goals!: Table<LocalGoal, string>;
  daily_reviews!: Table<LocalReview, string>;
  habits!: Table<LocalHabit, string>;
  habit_logs!: Table<LocalHabitLog, string>;
  commitments!: Table<LocalCommitment, string>;
  scripture_bookmarks!: Table<LocalBookmark, string>;
  prayers!: Table<LocalPrayer, string>;
  spiritual_reflections!: Table<LocalReflection, string>;
  contacts!: Table<LocalContact, string>;
  follow_ups!: Table<LocalFollowUp, string>;
  meetings!: Table<LocalMeeting, string>;
  projects!: Table<LocalProject, string>;
  project_milestones!: Table<LocalMilestone, string>;
  courses!: Table<LocalCourse, string>;
  modules!: Table<LocalModule, string>;
  topics!: Table<LocalTopic, string>;
  lectures!: Table<LocalLecture, string>;
  assessments!: Table<LocalAssessment, string>;
  study_sessions!: Table<LocalStudySession, string>;
  study_goals!: Table<LocalStudyGoal, string>;
  calendar_events!: Table<LocalCalendarEvent, string>;
  tags!: Table<LocalTag, string>;
  sources!: Table<LocalSource, string>;
  note_tags!: Table<LocalNoteTag, [string, string]>;
  notifications!: Table<LocalNotification, string>;
  flashcards!: Table<LocalFlashcard, string>;
  sync_queue!: Table<SyncOperation, number>;
  sync_metadata!: Table<{ table: string; last_pulled_at: string }, string>;
  conflict_copies!: Table<{ id: string; source_table: string; source_id: string; record: Record<string, unknown>; created_at: string }, string>;

  constructor() {
    super("story-os-local");
    this.version(5).stores({
      tasks: "id, user_id, status, _sync_status, updated_at",
      notes: "id, user_id, collection, _sync_status, updated_at",
      finance_categories: "id, user_id, kind, _sync_status",
      transactions: "id, user_id, kind, occurred_on, _sync_status",
      budgets: "id, user_id, month, _sync_status",
      savings_goals: "id, user_id, _sync_status",
      daily_reviews: "id, user_id, review_date, _sync_status",
      habits: "id, user_id, _sync_status",
      habit_logs: "id, user_id, habit_id, log_date, _sync_status",
      commitments: "id, user_id, status, _sync_status",
      scripture_bookmarks: "id, user_id, _sync_status",
      prayers: "id, user_id, answered, _sync_status",
      spiritual_reflections: "id, user_id, reflection_date, _sync_status",
      contacts: "id, user_id, _sync_status",
      follow_ups: "id, user_id, status, _sync_status",
      meetings: "id, user_id, _sync_status",
      projects: "id, user_id, status, _sync_status",
      project_milestones: "id, user_id, project_id, _sync_status",
      courses: "id, user_id, _sync_status",
      modules: "id, user_id, course_id, _sync_status",
      topics: "id, user_id, module_id, _sync_status",
      lectures: "id, user_id, course_id, _sync_status",
      assessments: "id, user_id, course_id, _sync_status",
      sync_queue: "++id, type, table, timestamp",
    });
    this.version(6).stores({
      study_sessions: "id, user_id, start_time, _sync_status",
      study_goals: "id, user_id, is_active, _sync_status",
      calendar_events: "id, user_id, starts_at, _sync_status",
      tags: "id, user_id, name, _sync_status",
      sources: "id, user_id, note_id, _sync_status",
      note_tags: "[note_id+tag_id], user_id, note_id, tag_id, _sync_status",
      notifications: "id, user_id, read_at, dismissed_at, _sync_status",
      sync_queue: "++id, type, table, timestamp, status, next_attempt_at",
    });
    this.version(7).stores({
      sync_metadata: "table",
      conflict_copies: "id, source_table, source_id, created_at",
      sync_queue: "++id, type, table, timestamp, status, next_attempt_at",
    });
    this.version(8).stores({
      flashcards: "id, user_id, note_id, due_at, _sync_status",
      sync_queue: "++id, type, table, timestamp, status, next_attempt_at",
    });
  }
}

export const db = new StoryOSDatabase();