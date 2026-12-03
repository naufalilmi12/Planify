export type NavModuleKey =
  | 'dashboard'
  | 'planner'
  | 'personal-development'
  | 'health-fitness'
  | 'organization'
  | 'insights-review'
  | 'settings-profile';

export interface SubModuleInfo {
  id: string;
  label: string;
  collectionName: string;
  summary: string;
}

export interface ModuleConfig {
  key: NavModuleKey;
  label: string;
  shortLabel: string;
  path: string;
  description: string;
  phaseStatus: 'active-phase-1' | 'foundation-phase-2';
  subModules: SubModuleInfo[];
}
