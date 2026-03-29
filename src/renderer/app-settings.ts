export type CloseUnsavedBehavior = 'ask' | 'save' | 'discard';

export interface AppSettings {
  autoOpenLastProject: boolean;
  closeUnsavedBehavior: CloseUnsavedBehavior;
  lastProjectPath: string | null;
}

const SETTINGS_KEY = 'archkit:app-settings:v1';

const DEFAULT_SETTINGS: AppSettings = {
  autoOpenLastProject: true,
  closeUnsavedBehavior: 'ask',
  lastProjectPath: null,
};

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function normalizeSettings(value: Partial<AppSettings> | null | undefined): AppSettings {
  return {
    autoOpenLastProject: value?.autoOpenLastProject ?? DEFAULT_SETTINGS.autoOpenLastProject,
    closeUnsavedBehavior:
      value?.closeUnsavedBehavior === 'save' || value?.closeUnsavedBehavior === 'discard'
        ? value.closeUnsavedBehavior
        : DEFAULT_SETTINGS.closeUnsavedBehavior,
    lastProjectPath: typeof value?.lastProjectPath === 'string' && value.lastProjectPath.trim().length > 0 ? value.lastProjectPath : null,
  };
}

export function loadAppSettings(): AppSettings {
  if (!canUseStorage()) {
    return DEFAULT_SETTINGS;
  }

  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return DEFAULT_SETTINGS;
    }

    return normalizeSettings(JSON.parse(raw) as Partial<AppSettings>);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveAppSettings(settings: AppSettings) {
  if (!canUseStorage()) {
    return;
  }

  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore local settings persistence errors.
  }
}

export function mergeAppSettings(current: AppSettings, patch: Partial<AppSettings>): AppSettings {
  return normalizeSettings({
    ...current,
    ...patch,
  });
}
