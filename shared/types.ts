export type BbmdPanelStyle = 'good' | 'info' | 'alert' | 'error';

export interface BbmdResource {
  data_type: 'text' | 'base64' | 'file' | string;
  data: string;
  update_interval?: number;
}

export interface BbmdPanel {
  name: string;
  title?: string;
  content?: string;
  style?: BbmdPanelStyle;
  script?: string;
  update_interval?: number;
}

export interface BbmdDocument {
  format: 'b-box-module';
  version: 1;
  name?: string;
  description?: string;
  dns?: {
    servers?: Record<string, unknown>[];
    rules?: Record<string, unknown>[];
  };
  route?: {
    rule_set?: Record<string, unknown>[];
    rules?: Record<string, unknown>[];
  };
  mitm?: {
    hosts?: string[];
  };
  http_rewrite?: {
    url_rewrite?: Record<string, unknown>[];
    header_rewrite?: Record<string, unknown>[];
    body_rewrite?: Record<string, unknown>[];
    map_local?: Record<string, unknown>[];
    map_remote?: Record<string, unknown>[];
    resources?: Record<string, BbmdResource>;
  };
  scripts?: {
    http?: Record<string, unknown>[];
    stream?: Record<string, unknown>[];
    cron?: Record<string, unknown>[];
    event?: Record<string, unknown>[];
    generic?: Record<string, unknown>[];
    resources?: Record<string, BbmdResource>;
  };
  panels?: BbmdPanel[];
}

export type BbmdContributionGroupKey =
  | 'dnsServers'
  | 'dnsRules'
  | 'ruleSets'
  | 'routeRules'
  | 'mitmHosts'
  | 'urlRewrite'
  | 'headerRewrite'
  | 'bodyRewrite'
  | 'mapLocal'
  | 'mapRemote'
  | 'scriptsHttp'
  | 'scriptsStream'
  | 'scriptsCron'
  | 'scriptsEvent'
  | 'scriptsGeneric'
  | 'panels';

export interface BbmdCounts {
  dnsServers: number;
  dnsRules: number;
  ruleSets: number;
  routeRules: number;
  mitmHosts: number;
  urlRewrite: number;
  headerRewrite: number;
  bodyRewrite: number;
  mapLocal: number;
  mapRemote: number;
  scriptsHttp: number;
  scriptsStream: number;
  scriptsCron: number;
  scriptsEvent: number;
  scriptsGeneric: number;
  panels: number;
  resources: number;
}

export interface BbmdInspectionSection {
  key: BbmdContributionGroupKey;
  label: string;
  items: string[];
}

export interface BbmdValidationResult {
  valid: boolean;
  supported: boolean;
  errors: string[];
  warnings: string[];
  name: string;
  description: string;
  counts: BbmdCounts;
  totalEntries: number;
  hasScripts: boolean;
  hasPanel: boolean;
  hasMitm: boolean;
  sections: BbmdInspectionSection[];
  panels: BbmdPanel[];
  document?: BbmdDocument;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  sortOrder: number;
  moduleCount: number;
}

export interface ModuleSectionDiff {
  added: number;
  removed: number;
}

export interface ModuleVersionEntry {
  id: string;
  version: string;
  changelog: string;
  releasedAt: string;
  kind?: 'added' | 'version-only' | 'script-updated' | 'no-visible-change' | 'content';
  fromVersion?: string;
  sections?: Record<string, ModuleSectionDiff>;
  scripts?: { name: string }[];
}

export interface ModuleItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  author: string;
  category: {
    id: string;
    name: string;
    slug: string;
    icon?: string;
  };
  tags: string[];
  version: string;
  updatedAt: string;
  rawUrl: string;
  repositoryUrl?: string;
  isFeatured: boolean;
  hasScripts: boolean;
  hasPanel: boolean;
  hasMitm: boolean;
  counts: BbmdCounts;
  health?: 'ok' | 'broken';
  healthReason?: 'file-removed' | 'repo-removed' | 'external-host' | 'relative-path' | 'partial';
  dupe?: number;
  lastChange?: ModuleVersionEntry | null;
}

export interface ModuleDetail extends ModuleItem {
  rawJson: string;
  sections: BbmdInspectionSection[];
  panels: BbmdPanel[];
  versions: ModuleVersionEntry[];
  warnings: string[];
}

export interface RuleSetItem {
  id: string;
  tag: string;
  name: string;
  description: string;
  format: 'binary' | 'source';
  url: string;
  sourceOwner: string;
  sourceRepo: string;
  repositoryUrl: string;
  ruleCount: number;
  updatedAt: string;
  category: string;
}

export interface RuleSetUpdateEntry {
  id: string;
  tag: string;
  name: string;
  type: 'added' | 'updated' | 'removed';
  fromCount?: number;
  toCount?: number;
  updatedAt: string;
  sourceOwner: string;
  sourceRepo: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
  isPinned: boolean;
}

export interface SiteStats {
  modules: number;
  categories: number;
  authors: number;
  versions: number;
  lastUpdatedAt: string | null;
}

export interface HomeData {
  stats: SiteStats;
  rulesets: {
    count: number;
    sources: number;
  };
  recent: ModuleItem[];
  preview: ModuleItem[];
  total: number;
}

export interface SiteStatus {
  schemaVersion: 1;
  upstream: {
    attemptedAt: string;
    hadErrors: boolean;
    lastSuccess: {
      completedAt: string;
      added: number;
      updated: number;
      removed: number;
    } | null;
  } | null;
  links: {
    completedAt: string;
    checked: number;
    missing: number;
    inconclusive: number;
    relativeRefs: number;
    missingFiles: number;
    hiddenMissing?: number;
  } | null;
}
