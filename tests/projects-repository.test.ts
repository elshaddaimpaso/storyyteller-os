import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "../src/lib/local-db/db";
import {
  reorderMilestones,
  updateMilestone,
  updateProject,
} from "../src/lib/local-db/projects-repository";

vi.mock("../src/lib/local-db/sync", () => ({
  syncNow: vi.fn().mockResolvedValue(undefined),
}));

describe("project repository", () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    await db.projects.add({
      id: "project-1",
      user_id: "user-1",
      name: "Draft",
      description: null,
      objective: null,
      status: "active",
      start_date: null,
      target_date: null,
      completed_at: null,
      deleted_at: null,
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
      _sync_status: "synced",
    });
    await db.project_milestones.bulkAdd([
      {
        id: "milestone-1",
        user_id: "user-1",
        project_id: "project-1",
        title: "First",
        description: null,
        due_on: null,
        completed_at: null,
        order_index: 0,
        deleted_at: null,
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
        _sync_status: "synced",
      },
      {
        id: "milestone-2",
        user_id: "user-1",
        project_id: "project-1",
        title: "Second",
        description: null,
        due_on: null,
        completed_at: null,
        order_index: 1,
        deleted_at: null,
        created_at: "2026-01-02T00:00:00.000Z",
        updated_at: "2026-01-02T00:00:00.000Z",
        _sync_status: "synced",
      },
    ]);
  });

  it("persists project and milestone edits to IndexedDB and the sync queue", async () => {
    await updateProject("user-1", "project-1", {
      name: "Revised",
      description: null,
      objective: "Ship the first version",
      status: "completed",
      start_date: null,
      target_date: "2026-06-01",
    });
    await updateMilestone("user-1", "milestone-1", {
      title: "Revised milestone",
      description: null,
      due_on: "2026-05-01",
      order_index: 0,
    });

    expect(await db.projects.get("project-1")).toMatchObject({
      name: "Revised",
      status: "completed",
      completed_at: expect.any(String),
      _sync_status: "pending",
    });
    expect(await db.project_milestones.get("milestone-1")).toMatchObject({
      title: "Revised milestone",
      due_on: "2026-05-01",
      _sync_status: "pending",
    });
    expect(await db.sync_queue.where("type").equals("UPDATE").count()).toBe(2);
  });

  it("persists milestone drag order", async () => {
    await reorderMilestones("user-1", "project-1", ["milestone-2", "milestone-1"]);

    expect(await db.project_milestones.get("milestone-2")).toMatchObject({ order_index: 0 });
    expect(await db.project_milestones.get("milestone-1")).toMatchObject({ order_index: 1 });
    expect(await db.sync_queue.where("type").equals("UPDATE").count()).toBe(2);
  });
});
