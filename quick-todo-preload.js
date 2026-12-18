const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('quickTodo', { submit: text => ipcRenderer.invoke('quick-todo-submit', text) });
