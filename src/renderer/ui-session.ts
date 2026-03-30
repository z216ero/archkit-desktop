import type { Project } from '../shared/domain';
import { createLandscapeTab, LANDSCAPE_TAB_ID, type Tab } from './tab-state';

type PersistedSystemDetailsTab =
  | 'overview'
  | 'docs'
  | 'backend'
  | 'api'
  | 'database'
  | 'procedures'
  | 'jobs'
  | 'configs'
  | 'integrations'
  | 'notes';

type ProjectUiSession = {
  tabs: Tab[];
  activeTabId: string;
  systemTabs: Record<string, PersistedSystemDetailsTab>;
};

const SESSION_PREFIX = 'archkit:ui-session:v1:';
const PROJECT_SESSION_PREFIX = 'archkit:ui-session:project:v1:';

const VALID_SYSTEM_TABS = new Set<PersistedSystemDetailsTab>([
  'overview',
  'docs',
  'backend',
  'api',
  'database',
  'procedures',
  'jobs',
  'configs',
  'integrations',
  'notes',
]);

function normalizeSessionPath(filePath: string) {
  return filePath.replace(/\\/g, '/').toLowerCase();
}

function getSessionKey(filePath: string) {
  return `${SESSION_PREFIX}${normalizeSessionPath(filePath)}`;
}

function getLegacySessionKey(filePath: string) {
  return `${SESSION_PREFIX}${filePath.toLowerCase()}`;
}

function getProjectSessionKey(projectId: string) {
  return `${PROJECT_SESSION_PREFIX}${projectId.toLowerCase()}`;
}

function canUseStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function normalizeTabs(tabs: Tab[], project: Project) {
  const knownSystems = new Set(project.systems.map((system) => system.id));
  const normalized: Tab[] = [];
  const seen = new Set<string>();
  let hasLandscape = false;
  let hasProject = false;

  for (const tab of tabs) {
    if (tab.type === 'landscape') {
      if (!hasLandscape) {
        normalized.push(createLandscapeTab());
        seen.add(LANDSCAPE_TAB_ID);
        hasLandscape = true;
      }
      continue;
    }

    if (tab.type === 'project') {
      if (!hasProject) {
        normalized.push(tab);
        seen.add(tab.id);
        hasProject = true;
      }
      continue;
    }

    if (!knownSystems.has(tab.systemId) || seen.has(tab.id)) {
      continue;
    }

    normalized.push(tab);
    seen.add(tab.id);
  }

  if (!hasLandscape) {
    normalized.unshift(createLandscapeTab());
  }

  return normalized;
}

function normalizeSystemTabs(systemTabs: Record<string, PersistedSystemDetailsTab>, project: Project) {
  const knownSystems = new Set(project.systems.map((system) => system.id));
  const normalized: Record<string, PersistedSystemDetailsTab> = {};

  for (const [systemId, tab] of Object.entries(systemTabs)) {
    if (!knownSystems.has(systemId) || !VALID_SYSTEM_TABS.has(tab)) {
      continue;
    }

    normalized[systemId] = tab;
  }

  return normalized;
}

export function loadProjectUiSession(filePath: string, project: Project): ProjectUiSession | null {
  if (!canUseStorage()) {
    return null;
  }

  try {
    const raw =
      window.localStorage.getItem(getSessionKey(filePath)) ??
      window.localStorage.getItem(getLegacySessionKey(filePath)) ??
      window.localStorage.getItem(getProjectSessionKey(project.id));
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<ProjectUiSession>;
    const tabs = normalizeTabs(Array.isArray(parsed.tabs) ? parsed.tabs : [], project);
    const activeTabId = tabs.some((tab) => tab.id === parsed.activeTabId) ? parsed.activeTabId ?? LANDSCAPE_TAB_ID : LANDSCAPE_TAB_ID;

    return {
      tabs,
      activeTabId,
      systemTabs: normalizeSystemTabs(parsed.systemTabs ?? {}, project),
    };
  } catch {
    return null;
  }
}

export function saveProjectUiSession(
  filePath: string,
  projectId: string,
  session: {
    tabs: Tab[];
    activeTabId: string;
    systemTabs: Record<string, PersistedSystemDetailsTab>;
  },
) {
  if (!canUseStorage()) {
    return;
  }

  try {
    const serialized = JSON.stringify(session);
    window.localStorage.setItem(getSessionKey(filePath), serialized);
    window.localStorage.setItem(getProjectSessionKey(projectId), serialized);
  } catch {
    // Ignore UI-session persistence failures.
  }
}
