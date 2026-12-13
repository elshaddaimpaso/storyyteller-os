import {
  LayoutDashboard,
  GraduationCap,
  ListChecks,
  Calendar,
  BookOpen,
  Activity,
  Church,
  Wallet,
  Users,
  FolderKanban,
  Bell,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  group: string;
};

export const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Command Centre",
        href: "/command-centre",
        icon: LayoutDashboard,
        group: "Workspace",
      },
      {
        label: "Study",
        href: "/study",
        icon: GraduationCap,
        group: "Workspace",
      },
      {
        label: "Insights",
        href: "/insights",
        icon: BarChart3,
        group: "Workspace",
      },
    ],
  },
  {
    label: "Apps",
    items: [
      { label: "Academic", href: "/academic", icon: GraduationCap, group: "Apps" },
      { label: "Tasks", href: "/tasks", icon: ListChecks, group: "Apps" },
      { label: "Calendar", href: "/calendar", icon: Calendar, group: "Apps" },
      { label: "Knowledge", href: "/knowledge", icon: BookOpen, group: "Apps" },
      { label: "Accountability", href: "/accountability", icon: Activity, group: "Apps" },
      { label: "Spiritual", href: "/spiritual", icon: Church, group: "Apps" },
      { label: "Finance", href: "/finance", icon: Wallet, group: "Apps" },
      { label: "Relationships", href: "/relationships", icon: Users, group: "Apps" },
      { label: "Projects", href: "/projects", icon: FolderKanban, group: "Apps" },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Notifications", href: "/notifications", icon: Bell, group: "System" },
      { label: "Settings", href: "/settings", icon: Settings, group: "System" },
    ],
  },
];

export const allNavItems: NavItem[] = navGroups.flatMap((g) => g.items);

export const dockItems: NavItem[] = [
  "/command-centre",
  "/study",
  "/tasks",
  "/calendar",
  "/knowledge",
]
  .map((href) => allNavItems.find((i) => i.href === href))
  .filter((i): i is NavItem => Boolean(i));