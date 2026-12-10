# STORY OS — Backup & Restore Guide

STORY OS is a private, single-owner personal operating environment. All data is stored in your own Supabase PostgreSQL database. You are in full control of your data.

## How to Export

1. Sign in to STORY OS.
2. Go to **Settings**.
3. Under the **Data** section, click **Export all data (JSON)**.
4. A `.json` file will be downloaded containing every record from every table associated with your account.

## What the export contains

- Profile and preferences
- Tasks, Projects, and Milestones
- Calendar events
- Academic courses, modules, topics, lectures, and assessments
- Knowledge notes, tags, and sources
- Accountability (daily reviews, habits, habit logs, commitments)
- Spiritual (scripture bookmarks, prayers, reflections)
- Finance (categories, transactions, budgets, savings goals)
- Relationships (contacts, follow-ups, meetings)
- Notifications and activity logs

## How to Restore

Restoring data requires access to the Supabase project and a fresh database migration.

### Option A: Manual SQL Restore (Recommended for personal use)

1. Open the exported `.json` file in a text editor.
2. Go to the Supabase Dashboard for your project.
3. Navigate to **Table Editor**.
4. Select a table (e.g., `tasks`).
5. Choose **Insert** -> **Import data from CSV** (Note: Supabase Table Editor does not natively import JSON directly, so you will need to convert the JSON array for a specific table to CSV using a tool like [ConvertCSV](https://www.convertcsv.com/json-to-csv.htm), or use a script).
6. Repeat for every table in the export.

### Option B: Programmatic Restore (Advanced)

Since the export is a JSON map of `table_name` to an array of rows, you can write a quick script (e.g., Node.js or Python) using the Supabase REST API or the `@supabase/supabase-js` client to bulk-insert the rows into a new Supabase instance.

**Note**: Ensure you clear existing data or insert into an empty database to avoid conflicts with unique constraints.

## Retention Strategy

- **Weekly**: Download a fresh JSON export and store it in a secure, encrypted location (e.g., a password-protected ZIP on an encrypted drive or cloud storage).
- **Monthly**: Verify that the export is valid by opening it in a text editor and checking that all expected tables are present.