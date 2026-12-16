import { create } from "zustand";

type ShellState = {
  launcherOpen: boolean;
  captureOpen: boolean;
  sidebarCollapsed: boolean;
  setLauncherOpen: (open: boolean) => void;
  setCaptureOpen: (open: boolean) => void;
  toggleLauncher: () => void;
  toggleSidebar: () => void;
};

export const useShell = create<ShellState>((set) => ({
  launcherOpen: false,
  captureOpen: false,
  sidebarCollapsed: false,
  setLauncherOpen: (launcherOpen) => set({ launcherOpen }),
  setCaptureOpen: (captureOpen) => set({ captureOpen }),
  toggleLauncher: () => set((s) => ({ launcherOpen: !s.launcherOpen })),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
}));