export const dashboardWidgetOptions = [
  { id: "current-time", label: "Current time" },
  { id: "tasks-completed", label: "Tasks completed" },
  { id: "weather", label: "Weather" },
  { id: "focus-timer", label: "Focus timer" },
  { id: "habits", label: "Today's habits" },
  { id: "due-today", label: "Tasks due today" },
  { id: "schedule", label: "Today's schedule" },
  { id: "active-projects", label: "Active projects" },
  { id: "assessments", label: "Assessments" },
  { id: "daily-review", label: "Daily review" },
  { id: "spiritual", label: "Spiritual" },
  { id: "relationships", label: "Relationships" },
] as const;

export type DashboardWidgetId = (typeof dashboardWidgetOptions)[number]["id"];
