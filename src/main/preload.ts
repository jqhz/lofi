import { contextBridge, ipcRenderer } from 'electron';
import type { LofiAPI, StoreKey } from '../shared/types';

const lofiAPI: LofiAPI = {
  getStore: <K extends keyof StoreKey>(key: K) =>
    ipcRenderer.invoke('get-store', key) as Promise<StoreKey[K]>,

  setStore: <K extends keyof StoreKey>(key: K, value: StoreKey[K]) =>
    ipcRenderer.invoke('set-store', { key, value }),

  getAssetUrl: (relativePath: string) => `asset://${relativePath}`,

  onMediaPlayPause: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('media-play-pause', handler);
    return () => ipcRenderer.removeListener('media-play-pause', handler);
  },
};

contextBridge.exposeInMainWorld('lofi', lofiAPI);
