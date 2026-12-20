const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronTTS', {
  fetchChineseAudio: (text) => ipcRenderer.invoke('tts:fetch-chinese-audio', text),
});

contextBridge.exposeInMainWorld('electronApp', {
  readStrokeBucket: (bucketIndex) => ipcRenderer.invoke('hanzi:read-stroke-bucket', bucketIndex),
  readHskDictionary: () => ipcRenderer.invoke('dict:read-hsk3-dictionary'),
  translateZhToVi: (text) => ipcRenderer.invoke('dict:translate-zh-vi', text),
  fetchTatoebaExample: (hanzi) => ipcRenderer.invoke('dict:fetch-tatoeba-example', hanzi),
});
