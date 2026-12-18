import type {
  BbmdCounts,
  BbmdDocument,
  BbmdInspectionSection,
  BbmdPanel,
  BbmdResource,
  BbmdValidationResult,
} from './types.ts';

export const BBMD_FORMAT_ERROR =
  'B-box modules must be JSON documents with format b-box-module and version 1 (.bbmd).';

const ROOT_ALLOWED_KEYS = new Set([
  'format',
  'version',
  'name',
  'description',
  'dns',
  'route',
  'mitm',
  'http_rewrite',
  'scripts',
  'panels',
]);

const SECTION_ALLOWED_KEYS: Record<string, Set<string>> = {
  dns: new Set(['servers', 'rules']),
  route: new Set(['rule_set', 'rules']),
  mitm: new Set(['hosts']),
  http_rewrite: new Set([
    'url_rewrite',
    'header_rewrite',
    'body_rewrite',
    'map_local',
    'map_remote',
    'resources',
  ]),
  scripts: new Set(['http', 'stream', 'cron', 'event', 'generic', 'resources']),
};

const RESOURCE_ALLOWED_KEYS = new Set(['data_type', 'data', 'update_interval']);
const PANEL_ALLOWED_KEYS = new Set([
  'name',
  'title',
  'content',
  'style',
  'script',
  'update_interval',
]);
const PANEL_STYLES = new Set(['good', 'info', 'alert', 'error']);
const STORAGE_NAMESPACE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const MAX_DURATION_SECONDS = 9_223_372_036; // floor((2^63-1)/1e9)

export function emptyBbmdCounts(): BbmdCounts {
  return {
    dnsServers: 0,
    dnsRules: 0,
    ruleSets: 0,
    routeRules: 0,
    mitmHosts: 0,
    urlRewrite: 0,
    headerRewrite: 0,
    bodyRewrite: 0,
    mapLocal: 0,
    mapRemote: 0,
    scriptsHttp: 0,
    scriptsStream: 0,
    scriptsCron: 0,
    scriptsEvent: 0,
    scriptsGeneric: 0,
    panels: 0,
    resources: 0,
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Lightweight RFC 8259 scanner that detects duplicate keys inside any JSON object,
 * mirroring decodeModuleJSON() in B-box/core/experimental/libbox/ui_modules.go.
 */
function findDuplicateJsonKey(input: string): string | null {
  let i = 0;
  const len = input.length;

  function skipWs() {
    while (i < len) {
      const c = input.charCodeAt(i);
      if (c === 32 || c === 9 || c === 10 || c === 13) i++;
      else break;
    }
  }

  function readString(): string {
    const start = i;
    i++; // opening quote
    while (i < len) {
      const ch = input[i];
      if (ch === '\\') {
        i += 2;
      } else if (ch === '"') {
        i++;
        return JSON.parse(input.slice(start, i)) as string;
      } else {
        i++;
      }
    }
    throw new SyntaxError('Unterminated string');
  }

  function scanValue(): string | null {
    skipWs();
    if (i >= len) return null;
    const ch = input[i];
    if (ch === '{') {
      i++;
      const seen = new Set<string>();
      skipWs();
      if (input[i] === '}') {
        i++;
        return null;
      }
      while (i < len) {
        skipWs();
        if (input[i] !== '"') return null;
        const key = readString();
        if (seen.has(key)) return key;
        seen.add(key);
        skipWs();
        if (input[i] !== ':') return null;
        i++;
        const dup = scanValue();
        if (dup) return dup;
        skipWs();
        if (input[i] === ',') {
          i++;
        } else if (input[i] === '}') {
          i++;
          return null;
        } else {
          return null;
        }
      }
      return null;
    }
    if (ch === '[') {
      i++;
      skipWs();
      if (input[i] === ']') {
        i++;
        return null;
      }
      while (i < len) {
        const dup = scanValue();
        if (dup) return dup;
        skipWs();
        if (input[i] === ',') {
          i++;
        } else if (input[i] === ']') {
          i++;
          return null;
        } else {
          return null;
        }
      }
      return null;
    }
    if (ch === '"') {
      readString();
      return null;
    }
    // primitive: number, true, false, null
    while (i < len && !' \t\r\n,}]'.includes(input[i])) i++;
    return null;
  }

  return scanValue();
}

function checkAllowedKeys(
  obj: Record<string, unknown>,
  location: string,
  allowed: Set<string>,
  errors: string[],
) {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      errors.push(`unsupported ${location} field: ${key}`);
    }
  }
}

function checkNonNegativeInt(obj: Record<string, unknown>, key: string, location: string, errors: string[]) {
  if (!(key in obj)) return;
  const value = obj[key];
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > MAX_DURATION_SECONDS
  ) {
    errors.push(`${location}.${key} must be a non-negative integer representable as a duration`);
  }
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return (u.protocol === 'http:' || u.protocol === 'https:') && Boolean(u.hostname) && !u.username && !u.password;
  } catch {
    return false;
  }
}

function validateMitmHost(host: string): string | null {
  const trimmed = host.trim();
  if (!trimmed || /[\r\n\0\s/\\,;@]/.test(trimmed)) {
    return 'must be a valid host pattern without whitespace or path';
  }
  const body = trimmed.startsWith('-') ? trimmed.slice(1) : trimmed;
  if (!body) return 'exclusion entry is missing host pattern';
  let hostPart = body;
  if (body.startsWith('[')) {
    const end = body.indexOf(']');
    if (end < 0) return 'invalid bracketed IP address';
    const after = body.slice(end + 1);
    if (after && !/^:\d+$/.test(after)) return 'invalid port after IP address';
    return null;
  }
  const colonCount = (body.match(/:/g) ?? []).length;
  if (colonCount === 1) {
    const [h, p] = body.split(':');
    const portNum = Number(p);
    if (!/^\d+$/.test(p) || portNum < 0 || portNum > 65535) {
      return 'host port must be between 0 and 65535';
    }
    hostPart = h;
  } else if (colonCount > 1) {
    return 'IPv6 with port must use [address]:port';
  }
  const lower = hostPart.toLowerCase();
  if (['<ip-address>', '<ipv4-address>', '<ipv6-address>', '<simple-hostname>'].includes(lower)) {
    return null;
  }
  const testHost = lower.replace(/[*?]/g, 'a');
  if (!testHost || testHost.length > 253) return 'invalid host length';
  const labels = testHost.split('.');
  for (const label of labels) {
    if (
      !label ||
      label.length > 63 ||
      label.startsWith('-') ||
      label.endsWith('-') ||
      !/^[a-z0-9-]+$/.test(label)
    ) {
      return 'invalid host pattern';
    }
  }
  return null;
}

export function validateBbmd(rawInput: string): BbmdValidationResult {
  const counts = emptyBbmdCounts();
  const errors: string[] = [];
  const warnings: string[] = [];
  const sections: BbmdInspectionSection[] = [];
  const panels: BbmdPanel[] = [];

  const content = rawInput.replace(/^\uFEFF/, '').trim();
  if (!content) {
    return {
      valid: false,
      supported: false,
      errors: [BBMD_FORMAT_ERROR],
      warnings,
      name: '',
      description: '',
      counts,
      totalEntries: 0,
      hasScripts: false,
      hasPanel: false,
      hasMitm: false,
      sections,
      panels,
    };
  }

  // Reject non-JSON INI documents cleanly
  if (/^#!name\s*=|^\[(General|Rule|URL Rewrite|Header Rewrite|Body Rewrite|Map Local|MITM|Script|Panel)\]/im.test(content)) {
    return {
      valid: false,
      supported: false,
      errors: [BBMD_FORMAT_ERROR],
      warnings,
      name: '',
      description: '',
      counts,
      totalEntries: 0,
      hasScripts: false,
      hasPanel: false,
      hasMitm: false,
      sections,
      panels,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (err) {
    return {
      valid: false,
      supported: false,
      errors: [`invalid B-box module JSON: ${err instanceof Error ? err.message : String(err)}`],
      warnings,
      name: '',
      description: '',
      counts,
      totalEntries: 0,
      hasScripts: false,
      hasPanel: false,
      hasMitm: false,
      sections,
      panels,
    };
  }

  try {
    const dupKey = findDuplicateJsonKey(content);
    if (dupKey !== null) {
      return {
        valid: false,
        supported: false,
        errors: [`duplicate module JSON key: ${dupKey}`],
        warnings,
        name: '',
        description: '',
        counts,
        totalEntries: 0,
        hasScripts: false,
        hasPanel: false,
        hasMitm: false,
        sections,
        panels,
      };
    }
  } catch {
    // JSON.parse already succeeded; ignore scanner edge error
  }

  if (!isPlainObject(parsed) || parsed.format !== 'b-box-module') {
    return {
      valid: false,
      supported: false,
      errors: [BBMD_FORMAT_ERROR],
      warnings,
      name: '',
      description: '',
      counts,
      totalEntries: 0,
      hasScripts: false,
      hasPanel: false,
      hasMitm: false,
      sections,
      panels,
    };
  }

  if (parsed.version !== 1) {
    errors.push('unsupported B-box module version; expected version 1');
  }

  checkAllowedKeys(parsed, 'module', ROOT_ALLOWED_KEYS, errors);

  let name = '';
  let description = '';
  if ('name' in parsed) {
    if (typeof parsed.name !== 'string') errors.push('name must be a string');
    else name = parsed.name;
  }
  if ('description' in parsed) {
    if (typeof parsed.description !== 'string') errors.push('description must be a string');
    else description = parsed.description;
  }

  const pushSection = (
    key: BbmdInspectionSection['key'],
    label: string,
    items: string[],
  ) => {
    if (items.length > 0) sections.push({ key, label, items });
  };

  // Validate dns, route, mitm, http_rewrite, scripts
  for (const section of ['dns', 'route', 'mitm', 'http_rewrite', 'scripts'] as const) {
    if (!(section in parsed)) continue;
    const secVal = parsed[section];
    if (!isPlainObject(secVal)) {
      errors.push(`${section} must be an object`);
      continue;
    }
    checkAllowedKeys(secVal, section, SECTION_ALLOWED_KEYS[section], errors);

    const declaredResources = new Set<string>();
    if ((section === 'http_rewrite' || section === 'scripts') && 'resources' in secVal) {
      const resVal = secVal.resources;
      if (!isPlainObject(resVal)) {
        errors.push(`${section}.resources must be an object`);
      } else {
        for (const [resName, resEntry] of Object.entries(resVal)) {
          if (!resName.trim() || !isPlainObject(resEntry)) {
            errors.push(`${section}.resources must contain named resource objects`);
            continue;
          }
          checkAllowedKeys(resEntry, `${section}.resources`, RESOURCE_ALLOWED_KEYS, errors);
          checkNonNegativeInt(resEntry, 'update_interval', `${section}.resources.${resName}`, errors);
          if (typeof resEntry.data_type !== 'string' || !resEntry.data_type.trim()) {
            errors.push(`${section}.resources.${resName}.data_type must be a non-empty string`);
          }
          if (typeof resEntry.data !== 'string') {
            errors.push(`${section}.resources.${resName}.data must be a string`);
          }
          declaredResources.add(resName);
          counts.resources += 1;
        }
      }
    }

    if (section === 'dns') {
      if ('servers' in secVal) {
        if (!Array.isArray(secVal.servers)) errors.push('dns.servers must be an array');
        else {
          const items: string[] = [];
          secVal.servers.forEach((item, idx) => {
            if (!isPlainObject(item)) errors.push(`dns.servers[${idx}] must be a native JSON object`);
            else items.push(JSON.stringify(item));
          });
          counts.dnsServers = items.length;
          pushSection('dnsServers', 'DNS 服务器', items);
        }
      }
      if ('rules' in secVal) {
        if (!Array.isArray(secVal.rules)) errors.push('dns.rules must be an array');
        else {
          const items: string[] = [];
          secVal.rules.forEach((item, idx) => {
            if (!isPlainObject(item)) errors.push(`dns.rules[${idx}] must be a native JSON object`);
            else items.push(JSON.stringify(item));
          });
          counts.dnsRules = items.length;
          pushSection('dnsRules', 'DNS 规则', items);
        }
      }
    }

    if (section === 'route') {
      if ('rule_set' in secVal) {
        if (!Array.isArray(secVal.rule_set)) errors.push('route.rule_set must be an array');
        else {
          const items: string[] = [];
          secVal.rule_set.forEach((item, idx) => {
            if (!isPlainObject(item)) {
              errors.push(`route.rule_set[${idx}] must be a native JSON object`);
              return;
            }
            if (item.type === 'local' || item.initial_path !== undefined) {
              errors.push(
                `route.rule_set[${idx}]: module rule sets support inline rules or remote URLs; local paths and initial_path are unsupported`,
              );
            }
            if (item.type === 'remote' && typeof item.url === 'string' && !isValidHttpUrl(item.url)) {
              errors.push(`route.rule_set[${idx}]: remote rule_set url must be a valid HTTP(S) URL without credentials`);
            }
            items.push(JSON.stringify(item));
          });
          counts.ruleSets = items.length;
          pushSection('ruleSets', '规则集', items);
        }
      }
      if ('rules' in secVal) {
        if (!Array.isArray(secVal.rules)) errors.push('route.rules must be an array');
        else {
          const items: string[] = [];
          secVal.rules.forEach((item, idx) => {
            if (!isPlainObject(item)) errors.push(`route.rules[${idx}] must be a native JSON object`);
            else items.push(JSON.stringify(item));
          });
          counts.routeRules = items.length;
          pushSection('routeRules', '分流规则', items);
        }
      }
    }

    if (section === 'mitm' && 'hosts' in secVal) {
      if (!Array.isArray(secVal.hosts)) errors.push('mitm.hosts must be an array');
      else {
        const items: string[] = [];
        secVal.hosts.forEach((host, idx) => {
          if (typeof host !== 'string') {
            errors.push(`mitm.hosts[${idx}] must be a string`);
            return;
          }
          const hostErr = validateMitmHost(host);
          if (hostErr) errors.push(`mitm.hosts[${idx}]: ${hostErr}`);
          else items.push(host.trim());
        });
        counts.mitmHosts = items.length;
        pushSection('mitmHosts', 'MITM 主机', items);
      }
    }

    if (section === 'http_rewrite') {
      const mapping: [string, keyof BbmdCounts, BbmdInspectionSection['key'], string][] = [
        ['url_rewrite', 'urlRewrite', 'urlRewrite', 'URL 重写'],
        ['header_rewrite', 'headerRewrite', 'headerRewrite', '请求头改写'],
        ['body_rewrite', 'bodyRewrite', 'bodyRewrite', '响应体改写'],
        ['map_local', 'mapLocal', 'mapLocal', '本地映射'],
        ['map_remote', 'mapRemote', 'mapRemote', '远程映射'],
      ];
      for (const [field, countKey, secKey, label] of mapping) {
        if (!(field in secVal)) continue;
        const arr = secVal[field];
        if (!Array.isArray(arr)) {
          errors.push(`http_rewrite.${field} must be an array`);
          continue;
        }
        const items: string[] = [];
        arr.forEach((item, idx) => {
          if (!isPlainObject(item)) {
            errors.push(`http_rewrite.${field}[${idx}] must be a native JSON object`);
            return;
          }
          if (field === 'url_rewrite') {
            const validActions = new Set([
              'header',
              '302',
              '307',
              'reject',
              'reject-200',
              'reject-dict',
              'reject-tinygif',
            ]);
            if (typeof item.action !== 'string' || !validActions.has(item.action)) {
              errors.push(
                `http_rewrite.url_rewrite[${idx}].action must be header, 302, 307, reject, reject-200, reject-dict or reject-tinygif`,
              );
            } else if (item.action === 'header' || item.action === '302' || item.action === '307') {
              const rep = typeof item.replacement === 'string' ? item.replacement : '';
              const okPrefix =
                rep.startsWith('http://') ||
                rep.startsWith('https://') ||
                (item.action === 'header' && rep.startsWith('ws://'));
              if (!okPrefix || /[\r\n]/.test(rep)) {
                errors.push(
                  `http_rewrite.url_rewrite[${idx}].replacement must be an absolute http:// or https:// URL template`,
                );
              }
            }
          }
          if (field === 'header_rewrite') {
            if (item.phase !== 'request' && item.phase !== 'response') {
              errors.push(`http_rewrite.header_rewrite[${idx}].phase must be request or response`);
            }
            const validOps = new Set(['add', 'delete', 'replace', 'replace_regex']);
            if (typeof item.operation !== 'string' || !validOps.has(item.operation)) {
              errors.push(
                `http_rewrite.header_rewrite[${idx}].operation must be add, delete, replace or replace_regex`,
              );
            }
          }
          if (field === 'map_local') {
            checkNonNegativeInt(item, 'update_interval', `http_rewrite.map_local[${idx}]`, errors);
          }
          if ('resource' in item && item.resource !== undefined) {
            if (typeof item.resource !== 'string') {
              errors.push(`http_rewrite.${field}[${idx}].resource must be a string`);
            } else if (item.resource && !declaredResources.has(item.resource)) {
              errors.push(`unknown http_rewrite module resource "${item.resource}"`);
            }
          }
          items.push(JSON.stringify(item));
        });
        counts[countKey] = items.length;
        pushSection(secKey, label, items);
      }
    }

    if (section === 'scripts') {
      const mapping: [string, keyof BbmdCounts, BbmdInspectionSection['key'], string][] = [
        ['http', 'scriptsHttp', 'scriptsHttp', 'HTTP 脚本'],
        ['stream', 'scriptsStream', 'scriptsStream', '流消息脚本'],
        ['cron', 'scriptsCron', 'scriptsCron', 'Cron 定时脚本'],
        ['event', 'scriptsEvent', 'scriptsEvent', '事件脚本'],
        ['generic', 'scriptsGeneric', 'scriptsGeneric', '通用脚本'],
      ];
      for (const [field, countKey, secKey, label] of mapping) {
        if (!(field in secVal)) continue;
        const arr = secVal[field];
        if (!Array.isArray(arr)) {
          errors.push(`scripts.${field} must be an array`);
          continue;
        }
        const items: string[] = [];
        arr.forEach((item, idx) => {
          if (!isPlainObject(item)) {
            errors.push(`scripts.${field}[${idx}] must be a native JSON object`);
            return;
          }
          checkNonNegativeInt(item, 'script_update_interval', `scripts.${field}[${idx}]`, errors);
          const sourceModes = ['source', 'script_path', 'resource'].filter(
            (k) => typeof item[k] === 'string' && (item[k] as string).trim().length > 0,
          );
          if (sourceModes.length > 1) {
            errors.push(`scripts.${field}[${idx}]: use source, script_path or resource, not multiple sources`);
          }
          if (typeof item.resource === 'string' && item.resource && !declaredResources.has(item.resource)) {
            errors.push(`unknown scripts module resource "${item.resource}"`);
          }
          if ('storage_namespace' in item && item.storage_namespace !== undefined) {
            if (
              typeof item.storage_namespace !== 'string' ||
              (item.storage_namespace !== '' && !STORAGE_NAMESPACE_RE.test(item.storage_namespace))
            ) {
              errors.push(`scripts.${field}[${idx}].storage_namespace is invalid`);
            }
          }
          items.push(JSON.stringify(item));
        });
        counts[countKey] = items.length;
        pushSection(secKey, label, items);
      }
    }
  }

  // Validate panels & generic script bindings
  if ('panels' in parsed) {
    if (!Array.isArray(parsed.panels)) {
      errors.push('panels must be an array');
    } else {
      const genericScripts =
        isPlainObject(parsed.scripts) && Array.isArray(parsed.scripts.generic)
          ? parsed.scripts.generic.filter(isPlainObject)
          : [];
      const genericNameCount = new Map<string, number>();
      for (const g of genericScripts) {
        if (typeof g.name === 'string' && g.name.trim()) {
          genericNameCount.set(g.name, (genericNameCount.get(g.name) ?? 0) + 1);
        }
      }
      const seenPanels = new Set<string>();
      const panelLines: string[] = [];
      parsed.panels.forEach((p, idx) => {
        if (!isPlainObject(p)) {
          errors.push(`panels[${idx}] must be a native JSON object`);
          return;
        }
        checkAllowedKeys(p, `panels[${idx}]`, PANEL_ALLOWED_KEYS, errors);
        checkNonNegativeInt(p, 'update_interval', `panels[${idx}]`, errors);
        const panelName = typeof p.name === 'string' ? p.name.trim() : '';
        if (!panelName) {
          errors.push(`panels[${idx}].name must be a non-empty string`);
        } else if (seenPanels.has(panelName)) {
          errors.push(`duplicate panel name: ${panelName}`);
        } else {
          seenPanels.add(panelName);
        }
        if ('style' in p && p.style !== undefined && p.style !== '') {
          if (typeof p.style !== 'string' || !PANEL_STYLES.has(p.style)) {
            errors.push(`panels[${idx}].style must be one of good, info, alert, error`);
          }
        }
        if ('script' in p && p.script !== undefined && p.script !== '') {
          if (typeof p.script !== 'string') {
            errors.push(`panels[${idx}].script must be a string`);
          } else {
            const boundScript = p.script.trim();
            const matches = genericNameCount.get(boundScript) ?? 0;
            if (matches === 0) {
              errors.push(`panel "${panelName || idx}" references missing generic script "${boundScript}"`);
            } else if (matches > 1) {
              errors.push(`panel "${panelName || idx}" references duplicate generic script "${boundScript}"`);
            }
          }
        }
        panels.push(p as unknown as BbmdPanel);
        panelLines.push(JSON.stringify(p));
      });
      counts.panels = panels.length;
      pushSection('panels', '信息面板', panelLines);
    }
  }

  const hasScripts =
    counts.scriptsHttp +
      counts.scriptsStream +
      counts.scriptsCron +
      counts.scriptsEvent +
      counts.scriptsGeneric >
    0;
  const hasPanel = counts.panels > 0;
  const hasMitm = counts.mitmHosts > 0;

  const totalEntries =
    counts.dnsServers +
    counts.dnsRules +
    counts.ruleSets +
    counts.routeRules +
    counts.mitmHosts +
    counts.urlRewrite +
    counts.headerRewrite +
    counts.bodyRewrite +
    counts.mapLocal +
    counts.mapRemote +
    counts.scriptsHttp +
    counts.scriptsStream +
    counts.scriptsCron +
    counts.scriptsEvent +
    counts.scriptsGeneric +
    counts.panels;

  if (errors.length === 0 && totalEntries === 0) {
    warnings.push('This module has no configuration entries; B-box requires at least one applicable entry to install.');
  }
  if (hasScripts) {
    warnings.push('Contains scripts: B-box installs new or changed scripted modules disabled by default until manually enabled.');
  }

  return {
    valid: errors.length === 0,
    supported: true,
    errors,
    warnings,
    name,
    description,
    counts,
    totalEntries,
    hasScripts,
    hasPanel,
    hasMitm,
    sections,
    panels,
    document: errors.length === 0 ? (parsed as unknown as BbmdDocument) : undefined,
  };
}

export interface MergeSourceModule {
  slug: string;
  name: string;
  rawJson: string;
}

export interface MergeBbmdResult {
  document: BbmdDocument;
  json: string;
  warnings: string[];
  validation: BbmdValidationResult;
}

function deepClone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

function sanitizePrefix(slug: string): string {
  const cleaned = slug.replace(/[^A-Za-z0-9_-]/g, '_').replace(/^[^A-Za-z0-9]+/, '');
  return cleaned || 'mod';
}

/**
 * Merges multiple validated B-box .bbmd v1 documents into a single valid .bbmd v1 document,
 * resolving resource keys, script storage namespaces, and generic/panel name collisions cleanly.
 */
export function mergeBbmdModules(
  sources: MergeSourceModule[],
  options?: { name?: string; description?: string },
): MergeBbmdResult {
  if (sources.length === 0) {
    throw new Error('Select at least one .bbmd module to merge.');
  }

  const warnings: string[] = [];
  const merged: BbmdDocument = {
    format: 'b-box-module',
    version: 1,
    name:
      options?.name?.trim() ||
      `B-box Collection (${sources.length} ${sources.length === 1 ? 'module' : 'modules'})`,
    description:
      options?.description?.trim() ||
      `Merged .bbmd collection containing: ${sources.map((s) => s.name).join(', ')}`,
  };

  const dnsServers: Record<string, unknown>[] = [];
  const dnsRules: Record<string, unknown>[] = [];
  const ruleSets: Record<string, unknown>[] = [];
  const routeRules: Record<string, unknown>[] = [];
  const mitmHosts: string[] = [];
  const mitmSeen = new Set<string>();

  const urlRewrite: Record<string, unknown>[] = [];
  const headerRewrite: Record<string, unknown>[] = [];
  const bodyRewrite: Record<string, unknown>[] = [];
  const mapLocal: Record<string, unknown>[] = [];
  const mapRemote: Record<string, unknown>[] = [];
  const rewriteResources: Record<string, BbmdResource> = {};

  const scriptsHttp: Record<string, unknown>[] = [];
  const scriptsStream: Record<string, unknown>[] = [];
  const scriptsCron: Record<string, unknown>[] = [];
  const scriptsEvent: Record<string, unknown>[] = [];
  const scriptsGeneric: Record<string, unknown>[] = [];
  const scriptResources: Record<string, BbmdResource> = {};
  const panels: BbmdPanel[] = [];

  const seenDnsServerTags = new Set<string>();
  const seenRuleSetTags = new Set<string>();
  const seenGenericNames = new Set<string>();
  const seenPanelNames = new Set<string>();

  for (const src of sources) {
    const check = validateBbmd(src.rawJson);
    if (!check.valid || !check.document) {
      throw new Error(`Invalid .bbmd module "${src.name}": ${check.errors.join('; ')}`);
    }
    const doc = deepClone(check.document);
    const prefix = sanitizePrefix(src.slug);

    if (doc.dns?.servers) {
      for (const s of doc.dns.servers) {
        const tag = typeof s.tag === 'string' ? s.tag : '';
        if (tag && seenDnsServerTags.has(tag)) {
          warnings.push(`Skipped duplicate DNS server tag "${tag}" from ${src.name}.`);
          continue;
        }
        if (tag) seenDnsServerTags.add(tag);
        dnsServers.push(s);
      }
    }
    if (doc.dns?.rules) dnsRules.push(...doc.dns.rules);

    if (doc.route?.rule_set) {
      for (const rs of doc.route.rule_set) {
        const tag = typeof rs.tag === 'string' ? rs.tag : '';
        if (tag && seenRuleSetTags.has(tag)) {
          warnings.push(`Skipped duplicate route.rule_set tag "${tag}" from ${src.name}.`);
          continue;
        }
        if (tag) seenRuleSetTags.add(tag);
        ruleSets.push(rs);
      }
    }
    if (doc.route?.rules) routeRules.push(...doc.route.rules);

    if (doc.mitm?.hosts) {
      for (const host of doc.mitm.hosts) {
        const key = host.trim();
        if (!mitmSeen.has(key)) {
          mitmSeen.add(key);
          mitmHosts.push(key);
        }
      }
    }

    if (doc.http_rewrite) {
      const resourceMap = new Map<string, string>();
      if (doc.http_rewrite.resources) {
        for (const [rKey, rVal] of Object.entries(doc.http_rewrite.resources)) {
          let nextKey = rKey;
          if (nextKey in rewriteResources) {
            nextKey = `${prefix}_${rKey}`;
            let n = 2;
            while (nextKey in rewriteResources) nextKey = `${prefix}_${rKey}_${n++}`;
          }
          resourceMap.set(rKey, nextKey);
          rewriteResources[nextKey] = rVal;
        }
      }
      const remapResource = (arr?: Record<string, unknown>[]) =>
        (arr ?? []).map((entry) => {
          if (typeof entry.resource === 'string' && resourceMap.has(entry.resource)) {
            entry.resource = resourceMap.get(entry.resource);
          }
          return entry;
        });

      urlRewrite.push(...remapResource(doc.http_rewrite.url_rewrite));
      headerRewrite.push(...remapResource(doc.http_rewrite.header_rewrite));
      bodyRewrite.push(...remapResource(doc.http_rewrite.body_rewrite));
      mapLocal.push(...remapResource(doc.http_rewrite.map_local));
      mapRemote.push(...remapResource(doc.http_rewrite.map_remote));
    }

    const genericRenameMap = new Map<string, string>();
    if (doc.scripts) {
      const resourceMap = new Map<string, string>();
      if (doc.scripts.resources) {
        for (const [rKey, rVal] of Object.entries(doc.scripts.resources)) {
          let nextKey = rKey;
          if (nextKey in scriptResources) {
            nextKey = `${prefix}_${rKey}`;
            let n = 2;
            while (nextKey in scriptResources) nextKey = `${prefix}_${rKey}_${n++}`;
          }
          resourceMap.set(rKey, nextKey);
          scriptResources[nextKey] = rVal;
        }
      }
      const remapScript = (arr?: Record<string, unknown>[], isGeneric = false) =>
        (arr ?? []).map((entry) => {
          if (typeof entry.resource === 'string' && resourceMap.has(entry.resource)) {
            entry.resource = resourceMap.get(entry.resource);
          }
          if (isGeneric && typeof entry.name === 'string' && entry.name.trim()) {
            const orig = entry.name;
            let nextName = orig;
            if (seenGenericNames.has(nextName)) {
              nextName = `${prefix}-${orig}`;
              let n = 2;
              while (seenGenericNames.has(nextName)) nextName = `${prefix}-${orig}-${n++}`;
              warnings.push(`Renamed colliding generic script "${orig}" → "${nextName}" from ${src.name}.`);
            }
            seenGenericNames.add(nextName);
            genericRenameMap.set(orig, nextName);
            entry.name = nextName;
          }
          return entry;
        });

      scriptsHttp.push(...remapScript(doc.scripts.http));
      scriptsStream.push(...remapScript(doc.scripts.stream));
      scriptsCron.push(...remapScript(doc.scripts.cron));
      scriptsEvent.push(...remapScript(doc.scripts.event));
      scriptsGeneric.push(...remapScript(doc.scripts.generic, true));
    }

    if (doc.panels) {
      for (const panel of doc.panels) {
        let nextName = panel.name;
        if (seenPanelNames.has(nextName)) {
          nextName = `${panel.name} (${src.name})`;
          let n = 2;
          while (seenPanelNames.has(nextName)) nextName = `${panel.name} (${src.name} #${n++})`;
          warnings.push(`Renamed colliding panel "${panel.name}" → "${nextName}".`);
        }
        seenPanelNames.add(nextName);
        panel.name = nextName;
        if (panel.script && genericRenameMap.has(panel.script)) {
          panel.script = genericRenameMap.get(panel.script)!;
        }
        panels.push(panel);
      }
    }
  }

  if (dnsServers.length || dnsRules.length) {
    merged.dns = {};
    if (dnsServers.length) merged.dns.servers = dnsServers;
    if (dnsRules.length) merged.dns.rules = dnsRules;
  }
  if (ruleSets.length || routeRules.length) {
    merged.route = {};
    if (ruleSets.length) merged.route.rule_set = ruleSets;
    if (routeRules.length) merged.route.rules = routeRules;
  }
  if (mitmHosts.length) {
    merged.mitm = { hosts: mitmHosts };
  }
  if (
    urlRewrite.length ||
    headerRewrite.length ||
    bodyRewrite.length ||
    mapLocal.length ||
    mapRemote.length ||
    Object.keys(rewriteResources).length
  ) {
    merged.http_rewrite = {};
    if (urlRewrite.length) merged.http_rewrite.url_rewrite = urlRewrite;
    if (headerRewrite.length) merged.http_rewrite.header_rewrite = headerRewrite;
    if (bodyRewrite.length) merged.http_rewrite.body_rewrite = bodyRewrite;
    if (mapLocal.length) merged.http_rewrite.map_local = mapLocal;
    if (mapRemote.length) merged.http_rewrite.map_remote = mapRemote;
    if (Object.keys(rewriteResources).length) merged.http_rewrite.resources = rewriteResources;
  }
  if (
    scriptsHttp.length ||
    scriptsStream.length ||
    scriptsCron.length ||
    scriptsEvent.length ||
    scriptsGeneric.length ||
    Object.keys(scriptResources).length
  ) {
    merged.scripts = {};
    if (scriptsHttp.length) merged.scripts.http = scriptsHttp;
    if (scriptsStream.length) merged.scripts.stream = scriptsStream;
    if (scriptsCron.length) merged.scripts.cron = scriptsCron;
    if (scriptsEvent.length) merged.scripts.event = scriptsEvent;
    if (scriptsGeneric.length) merged.scripts.generic = scriptsGeneric;
    if (Object.keys(scriptResources).length) merged.scripts.resources = scriptResources;
  }
  if (panels.length) {
    merged.panels = panels;
  }

  const json = JSON.stringify(merged, null, 2) + '\n';
  const validation = validateBbmd(json);
  return { document: merged, json, warnings, validation };
}
