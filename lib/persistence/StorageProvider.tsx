'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { LocalStorageAdapter } from './localStorageAdapter';
import type { StorageAdapter } from './storage';

// One adapter for the whole app. Screens get it with useStorage(); wrap them in
// <StorageProvider adapter={...}> to use another store (tests, a database later).

let browserAdapter: StorageAdapter | null = null;

/** The app's default store: this browser's localStorage, created on first use. */
export function browserStorage(): StorageAdapter {
  browserAdapter ??= new LocalStorageAdapter();
  return browserAdapter;
}

const StorageContext = createContext<StorageAdapter | null>(null);

export function StorageProvider({ adapter, children }: { adapter: StorageAdapter; children: ReactNode }) {
  return <StorageContext.Provider value={adapter}>{children}</StorageContext.Provider>;
}

/** The adapter from the nearest StorageProvider, or browser storage if there is none. */
export function useStorage(): StorageAdapter {
  return useContext(StorageContext) ?? browserStorage();
}
