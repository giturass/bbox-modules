import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateBbmd } from '../shared/bbmd.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'content');
const MODULES_DIR = path.join(CONTENT_DIR, 'modules');
const PUBLIC_DATA = path.join(ROOT, 'public', 'data');
const PUBLIC_DETAILS = path.join(PUBLIC_DATA, 'details');
const PUBLIC_RAW = path.join(ROOT, 'public', 'raw');

async function main() {
  const registryRaw = await readFile(path.join(CONTENT_DIR, 'registry.json'), 'utf8');
  const registry = JSON.parse(registryRaw);

  await rm(PUBLIC_DATA, { recursive: true, force: true });
  await rm(PUBLIC_RAW, { recursive: true, force: true });
  await mkdir(PUBLIC_DETAILS, { recursive: true });
  await mkdir(PUBLIC_RAW, { recursive: true });

  const categoryMap = new Map(registry.categories.map((c) => [c.slug, { ...c, moduleCount: 0 }]));
  const builtModules = [];
  const rawIndex = {};
  let totalVersions = 0;
  let brokenCount = 0;

  // Process in batches to stay fast and low-memory on Termux & CI
  const BATCH = 64;
  for (let i = 0; i < registry.modules.length; i += BATCH) {
    const slice = registry.modules.slice(i, i + BATCH);
    await Promise.all(
      slice.map(async (entry) => {
        if (!entry.file.endsWith('.bbmd')) {
          throw new Error(`Module "${entry.slug}" must use .bbmd extension, got: ${entry.file}`);
        }
        const rawPath = path.join(MODULES_DIR, entry.file);
        const rawText = await readFile(rawPath, 'utf8');
        const validation = validateBbmd(rawText);

        if (!validation.valid || !validation.document) {
          throw new Error(
            `Invalid .bbmd module "${entry.file}":\n  - ${validation.errors.join('\n  - ')}`,
          );
        }

        const cat = categoryMap.get(entry.categorySlug);
        if (!cat) {
          throw new Error(`Unknown categorySlug "${entry.categorySlug}" on module "${entry.slug}"`);
        }
        cat.moduleCount += 1;

        const normalizedJson = JSON.stringify(validation.document, null, 2) + '\n';
        const compactJson = JSON.stringify(validation.document);

        const versions = (entry.versions ?? []).map((v, idx) => ({
          id: `${entry.id}-${v.version}-${idx}`,
          ...v,
        }));
        totalVersions += versions.length;
        if (entry.health === 'broken') brokenCount += 1;

        const moduleItem = {
          id: entry.id,
          slug: entry.slug,
          name: validation.name || entry.slug,
          description: validation.description || '',
          author: entry.author,
          category: {
            id: cat.id,
            name: cat.name,
            slug: cat.slug,
            icon: cat.icon,
          },
          tags: entry.tags ?? [],
          version: entry.version,
          updatedAt: entry.updatedAt,
          rawUrl: `/raw/${entry.slug}.bbmd`,
          repositoryUrl: entry.repositoryUrl,
          isFeatured: Boolean(entry.isFeatured),
          hasScripts: validation.hasScripts,
          hasPanel: validation.hasPanel,
          hasMitm: validation.hasMitm,
          counts: validation.counts,
          health: entry.health === 'broken' ? 'broken' : 'ok',
          ...(entry.healthReason ? { healthReason: entry.healthReason } : {}),
          lastChange: versions[0] ?? null,
        };

        builtModules.push(moduleItem);
        rawIndex[entry.slug] = {
          slug: entry.slug,
          name: moduleItem.name,
          rawJson: compactJson,
        };

        const detailPayload = {
          ...moduleItem,
          rawJson: normalizedJson,
          sections: validation.sections,
          panels: validation.panels,
          versions,
          warnings: validation.warnings,
        };

        await Promise.all([
          writeFile(path.join(PUBLIC_RAW, `${entry.slug}.bbmd`), normalizedJson, 'utf8'),
          writeFile(
            path.join(PUBLIC_DETAILS, `${entry.slug}.json`),
            JSON.stringify(detailPayload),
            'utf8',
          ),
        ]);
      }),
    );
  }

  // Sort newest first
  builtModules.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  // Detect duplicate module names
  const nameCounts = new Map();
  for (const m of builtModules) {
    const key = m.name.trim().toLowerCase();
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  for (const m of builtModules) {
    const dupes = (nameCounts.get(m.name.trim().toLowerCase()) ?? 1) - 1;
    if (dupes > 0) m.dupe = dupes;
  }

  const categories = [...categoryMap.values()]
    .filter((c) => c.moduleCount > 0)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const authors = new Set(builtModules.map((m) => m.author).filter(Boolean));
  const rulesetSources = new Set(
    (registry.rulesets ?? []).map((r) => `${r.sourceOwner}/${r.sourceRepo}`),
  );
  const latestUpdatedAt = builtModules[0]?.updatedAt ?? null;
  const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

  const stats = {
    modules: builtModules.length,
    categories: categories.length,
    authors: authors.size,
    versions: totalVersions,
    lastUpdatedAt: latestUpdatedAt,
  };

  const home = {
    stats,
    rulesets: {
      count: (registry.rulesets ?? []).length,
      sources: rulesetSources.size,
    },
    recent: builtModules.slice(0, 8),
    preview: builtModules.slice(0, 9),
    total: builtModules.length,
  };

  const status = {
    schemaVersion: 1,
    upstream: {
      attemptedAt: nowIso,
      hadErrors: false,
      lastSuccess: {
        completedAt: nowIso,
        added: builtModules.length,
        updated: 0,
        removed: 0,
      },
    },
    links: {
      completedAt: nowIso,
      checked: builtModules.length,
      missing: brokenCount,
      inconclusive: 0,
      relativeRefs: 0,
      missingFiles: 0,
      hiddenMissing: 0,
    },
  };

  const settings = {
    sourceCount: authors.size,
    totalVersions,
    generatedAt: nowIso,
    format: 'b-box-module',
    formatVersion: 1,
  };

  await Promise.all([
    writeFile(path.join(PUBLIC_DATA, 'modules.json'), JSON.stringify(builtModules)),
    writeFile(path.join(PUBLIC_DATA, 'categories.json'), JSON.stringify(categories, null, 2) + '\n'),
    writeFile(path.join(PUBLIC_DATA, 'home.json'), JSON.stringify(home)),
    writeFile(path.join(PUBLIC_DATA, 'rulesets.json'), JSON.stringify(registry.rulesets ?? [])),
    writeFile(
      path.join(PUBLIC_DATA, 'ruleset-updates.json'),
      JSON.stringify(registry.rulesetUpdates ?? []),
    ),
    writeFile(
      path.join(PUBLIC_DATA, 'announcements.json'),
      JSON.stringify(registry.announcements ?? []),
    ),
    writeFile(path.join(PUBLIC_DATA, 'status.json'), JSON.stringify(status, null, 2) + '\n'),
    writeFile(path.join(PUBLIC_DATA, 'settings.json'), JSON.stringify(settings, null, 2) + '\n'),
    writeFile(
      path.join(PUBLIC_DATA, 'avatars.json'),
      JSON.stringify(registry.avatars ?? {}, null, 2) + '\n',
    ),
    // Compact bundle for Serverless API routes (Vercel Functions)
    writeFile(path.join(ROOT, 'api', '_modules.generated.json'), JSON.stringify(rawIndex)),
  ]);

  console.log(
    `[build-index] Validated and indexed ${builtModules.length} .bbmd modules (${brokenCount} broken upstream script warnings), ${categories.length} categories, ${(registry.rulesets ?? []).length} rule sets.`,
  );
}

main().catch((err) => {
  console.error('[build-index] FAILED:', err);
  process.exit(1);
});
