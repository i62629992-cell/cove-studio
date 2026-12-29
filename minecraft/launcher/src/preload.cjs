const { contextBridge, ipcRenderer, webUtils } = require('electron');

const EVENTS = ['progress', 'busy', 'game', 'crash', 'log', 'toast', 'account', 'loginError', 'settings'];
contextBridge.exposeInMainWorld('cove', {
  call: async (name, ...args) => {
    const r = await ipcRenderer.invoke('call', name, ...args);
    if (r.error) throw new Error(r.error);
    return r.value;
  },
  on: (event, fn) => { if (EVENTS.includes(event)) ipcRenderer.on(event, (_e, data) => fn(data)); },
  filePath: (file) => webUtils.getPathForFile(file)
});
