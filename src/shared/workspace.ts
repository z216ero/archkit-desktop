export type SystemDetailsTab =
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

export type WorkspaceTab =
  | {
      id: string;
      type: 'landscape';
    }
  | {
      id: string;
      type: 'project';
    }
  | {
      id: string;
      type: 'system';
      systemId: string;
    };

export const LANDSCAPE_TAB_ID = 'landscape';
export const PROJECT_TAB_ID = 'project';

export function createLandscapeTab(): WorkspaceTab {
  return {
    id: LANDSCAPE_TAB_ID,
    type: 'landscape',
  };
}

export function createProjectTab(): WorkspaceTab {
  return {
    id: PROJECT_TAB_ID,
    type: 'project',
  };
}

export function createSystemTab(systemId: string): WorkspaceTab {
  return {
    id: `system:${systemId}`,
    type: 'system',
    systemId,
  };
}

export function getDefaultTabs(): WorkspaceTab[] {
  return [createLandscapeTab()];
}

export function findTabById(tabs: WorkspaceTab[], tabId: string | null | undefined): WorkspaceTab | null {
  if (!tabId) {
    return null;
  }

  return tabs.find((tab) => tab.id === tabId) ?? null;
}

export function findSystemTab(tabs: WorkspaceTab[], systemId: string): WorkspaceTab | null {
  return tabs.find((tab) => tab.type === 'system' && tab.systemId === systemId) ?? null;
}

export function openTab(tabs: WorkspaceTab[], candidate: WorkspaceTab) {
  const existing = candidate.type === 'system' ? findSystemTab(tabs, candidate.systemId) : findTabById(tabs, candidate.id);

  if (existing) {
    return {
      tabs,
      activeTabId: existing.id,
    };
  }

  return {
    tabs: [...tabs, candidate],
    activeTabId: candidate.id,
  };
}

export function closeTab(tabs: WorkspaceTab[], activeTabId: string, tabId: string) {
  const targetIndex = tabs.findIndex((tab) => tab.id === tabId);
  if (targetIndex === -1) {
    return {
      tabs,
      activeTabId,
    };
  }

  const nextTabs = tabs.filter((tab) => tab.id !== tabId);
  if (nextTabs.length === 0) {
    return {
      tabs: getDefaultTabs(),
      activeTabId: LANDSCAPE_TAB_ID,
    };
  }

  if (activeTabId !== tabId) {
    return {
      tabs: nextTabs,
      activeTabId,
    };
  }

  const nextActiveTab = nextTabs[targetIndex - 1] ?? nextTabs[targetIndex] ?? nextTabs[0];

  return {
    tabs: nextTabs,
    activeTabId: nextActiveTab.id,
  };
}

export function reorderTabs(tabs: WorkspaceTab[], activeTabId: string, fromTabId: string, toTabId: string) {
  const fromIndex = tabs.findIndex((tab) => tab.id === fromTabId);
  const toIndex = tabs.findIndex((tab) => tab.id === toTabId);

  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
    return {
      tabs,
      activeTabId,
    };
  }

  const nextTabs = [...tabs];
  const [movedTab] = nextTabs.splice(fromIndex, 1);
  nextTabs.splice(toIndex, 0, movedTab!);

  return {
    tabs: nextTabs,
    activeTabId,
  };
}
