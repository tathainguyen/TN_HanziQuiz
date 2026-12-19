const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronTTS', {
  fetchChineseAudio: (text) => ipcRenderer.invoke('tts:fetch-chinese-audio', text),
});
