import Dexie, { type Table } from "dexie";
import type { Task } from "@/lib/schemas/productivity";
import type { Note } from "@/lib/schemas/knowledge";
import type { FinanceCategory, Transaction, Budget, SavingsGoal } from "@/lib/schemas/finance";
import type { DailyReview, Habit, HabitLog, Commitment } from "@/lib/schemas/accountability";
import type { ScriptureBookmark, Prayer, SpiritualReflection } from "@/lib/schemas/spiritual";
import type { Contact, FollowUp, Meeting } from "@/lib/schemas/relationships";
import type { Project, Milestone } from "@/lib/schemas/projects";
import type { Course, Module, Topic, Lecture, Assessment } from "@/lib/schemas/academic";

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

export type SyncOperation = {
  id?: number;
  type: "CREATE" | "UPDATE" | "DELETE";
  table: 
    | "tasks" | "notes" 
    | "finance_categories" | "transactions" | "budgets" | "savings_goals"
    | "daily_reviews" | "habits" | "habit_logs" | "commitments"
    | "scripture_bookmarks" | "prayers" | "spiritual_reflections"
    | "contacts" | "follow_ups" | "meetings"
    | "projects" | "project_milestones"
    | "courses" | "modules" | "topics" | "lectures" | "assessments";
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
  sync_queue!: Table<SyncOperation, number>;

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
  }
}

export const db = new StoryOSDatabase();