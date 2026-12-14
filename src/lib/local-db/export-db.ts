import { exportDB } from "dexie-export-import";
import { db } from "./db";

export async function exportLocalDatabase() {
  try {
    // Export the entire Dexie database to a Blob
    const blob = await exportDB(db, {
      // Optional: you can filter tables or format the data
      prettyJson: true,
    });

    // Create a download link
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `story-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Failed to export database:", error);
    alert("Failed to export data. Please try again.");
  }
}