import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "../src/lib/local-db/db";

vi.mock("../src/lib/local-db/sync", () => ({
  syncNow: vi.fn().mockResolvedValue(undefined),
}));

import { createFlashcard } from "../src/lib/local-db/flashcard-repository";

describe("flashcard repository", () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it("creates a standalone card and queues it for sync", async () => {
    const card = await createFlashcard("user-1", {
      front: "  What is recall? ",
      back: "  Retrieving knowledge from memory.  ",
    });

    expect(card).toMatchObject({
      user_id: "user-1",
      note_id: null,
      front: "What is recall?",
      back: "Retrieving knowledge from memory.",
      _sync_status: "pending",
    });
    expect(await db.flashcards.get(card.id)).toEqual(card);
    expect(await db.sync_queue.where("table").equals("flashcards").count()).toBe(1);
  });

  it("rejects a card without a question or answer", async () => {
    await expect(
      createFlashcard("user-1", { front: "   ", back: "Answer" })
    ).rejects.toThrow("Question and answer are required");
    expect(await db.flashcards.count()).toBe(0);
    expect(await db.sync_queue.count()).toBe(0);
  });
});
