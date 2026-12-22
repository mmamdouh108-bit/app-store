// Lets the page ask the Mac to speak (the "new update" announcement) and tell it the chosen language.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('elrayes', {
  say: (ar, text, lang) => ipcRenderer.send('say', String(ar || ''), String(text || ''), String(lang || 'ar')),
  lang: l => ipcRenderer.send('lang', String(l))
});
