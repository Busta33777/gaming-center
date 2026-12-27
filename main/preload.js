const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('gc', {
  call: async (name, ...args) => {
    const r = await ipcRenderer.invoke('gc', name, ...args);
    if (r.error) throw new Error(r.error);
    return r.ok;
  },
  on: (ch, fn) => {
    if (
      ['library', 'running', 'stuck', 'update', 'me', 'ach', 'share', 'phone', 'profile', 'chat', 'acct', 'xbox', 'over', 'web'].includes(
        ch,
      )
    )
      ipcRenderer.on(ch, (_, d) => fn(d));
  },
});
