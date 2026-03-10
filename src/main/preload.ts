// ============================================================
// Electron Preload — Secure IPC bridge
// ============================================================
import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electronAPI", {
  // File dialogs
  openFile: () => ipcRenderer.invoke("dialog:openFile"),

  // App info
  getVersion: () => ipcRenderer.invoke("app:getVersion"),

  // Platform info
  platform: process.platform,
});
