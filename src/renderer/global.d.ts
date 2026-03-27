import type { ArchkitPreloadApi } from '../shared/bridge';

declare global {
  interface Window {
    archkit: ArchkitPreloadApi;
  }
}

export {};
