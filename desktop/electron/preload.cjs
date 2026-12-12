// Exposes a tiny, read-only bridge so the web app can tell it is running inside the desktop app.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('rrugoDesktop', {
  isDesktop: true,
  platform: process.platform,
});
