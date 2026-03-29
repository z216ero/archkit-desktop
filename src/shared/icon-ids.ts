import type { SystemType } from './domain';
import type { SystemDetailsTab } from './workspace';

export type IconName =
  | 'app-logo'
  | 'project'
  | 'systems'
  | 'system'
  | 'backend'
  | 'frontend'
  | 'database'
  | 'external'
  | 'job'
  | 'file-storage'
  | 'stack'
  | 'docs'
  | 'jobs'
  | 'configs'
  | 'integrations'
  | 'notes'
  | 'api'
  | 'procedures'
  | 'overview'
  | 'landscape'
  | 'close'
  | 'chevron-right'
  | 'chevron-down';

export function getSystemIconName(systemType: SystemType): IconName {
  switch (systemType) {
    case 'backend':
      return 'backend';
    case 'frontend':
      return 'frontend';
    case 'database':
      return 'database';
    case 'external':
      return 'external';
    case 'job':
      return 'job';
    case 'file-storage':
      return 'file-storage';
    default:
      return 'system';
  }
}

export function getSystemDetailsTabIconName(tab: SystemDetailsTab): IconName {
  switch (tab) {
    case 'overview':
      return 'overview';
    case 'docs':
      return 'docs';
    case 'backend':
      return 'backend';
    case 'api':
      return 'api';
    case 'database':
      return 'database';
    case 'procedures':
      return 'procedures';
    case 'jobs':
      return 'jobs';
    case 'configs':
      return 'configs';
    case 'integrations':
      return 'integrations';
    case 'notes':
      return 'notes';
    default:
      return 'system';
  }
}
