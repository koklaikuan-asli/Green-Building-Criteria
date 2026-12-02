// Draft storage (issue #9). The React provider is in ./StorageProvider (client only).
export * from './storage';
export { LocalStorageAdapter, DRAFT_KEY_PREFIX, isQuotaError, type WebStorage } from './localStorageAdapter';
export { MemoryAdapter } from './memoryAdapter';
