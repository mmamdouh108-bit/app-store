// Lets the page ask the Mac to speak (used for the "new update" announcement).
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('elrayes', {
  say: (ar, en) => ipcRenderer.send('say', String(ar || ''), String(en || ''))
});
