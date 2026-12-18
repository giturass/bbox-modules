import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateBbmd, mergeBbmdModules, BBMD_FORMAT_ERROR } from '../shared/bbmd.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODULES_DIR = path.resolve(__dirname, '../content/modules');

test('accepts official B-box example.bbmd', async () => {
  const raw = await readFile(path.join(MODULES_DIR, 'bbox-native-example.bbmd'), 'utf8');
  const res = validateBbmd(raw);
  assert.equal(res.valid, true, res.errors.join('; '));
  assert.equal(res.name, 'B-box native example');
  assert.equal(res.counts.dnsRules, 1);
  assert.equal(res.counts.ruleSets, 1);
  assert.equal(res.counts.routeRules, 1);
  assert.equal(res.counts.mapLocal, 1);
  assert.equal(res.counts.scriptsGeneric, 1);
  assert.equal(res.counts.panels, 1);
  assert.equal(res.hasScripts, true);
  assert.equal(res.hasPanel, true);
});

test('rejects Surge .sgmodule INI format', () => {
  const surge = `#!name=AdBlock\n#!desc=Surge module\n[Rule]\nDOMAIN-SUFFIX,ads.example.com,REJECT\n`;
  const res = validateBbmd(surge);
  assert.equal(res.valid, false);
  assert.equal(res.supported, false);
  assert.equal(res.errors[0], BBMD_FORMAT_ERROR);
});

test('rejects unknown root keys, duplicate keys, local rule_set, and unbound panels', () => {
  const unknownKey = JSON.stringify({ format: 'b-box-module', version: 1, arguments: { a: '1' } });
  assert.equal(validateBbmd(unknownKey).valid, false);

  const dupKey = '{"format":"b-box-module","version":1,"name":"a","name":"b"}';
  const dupRes = validateBbmd(dupKey);
  assert.equal(dupRes.valid, false);
  assert.match(dupRes.errors[0], /duplicate module JSON key/);

  const localRuleSet = JSON.stringify({
    format: 'b-box-module',
    version: 1,
    route: { rule_set: [{ type: 'local', tag: 'bad', path: '/etc/hosts' }] },
  });
  assert.equal(validateBbmd(localRuleSet).valid, false);

  const badPanel = JSON.stringify({
    format: 'b-box-module',
    version: 1,
    panels: [{ name: 'P1', script: 'missing-task', style: 'info' }],
  });
  assert.equal(validateBbmd(badPanel).valid, false);
});

test('merges multiple .bbmd modules with resource and panel collision resolution', async () => {
  const m1 = await readFile(path.join(MODULES_DIR, 'bbox-native-example.bbmd'), 'utf8');
  const m2 = await readFile(path.join(MODULES_DIR, '12123.bbmd'), 'utf8');
  const m3 = await readFile(path.join(MODULES_DIR, '95598.bbmd'), 'utf8');

  const merged = mergeBbmdModules([
    { slug: 'bbox-native-example', name: 'Example', rawJson: m1 },
    { slug: '12123', name: '12123', rawJson: m2 },
    { slug: '95598', name: '95598', rawJson: m3 },
  ]);

  assert.equal(merged.validation.valid, true, merged.validation.errors.join('; '));
  assert.ok(merged.validation.counts.panels >= 2);
  assert.ok(merged.validation.counts.ruleSets >= 2);
});

test('every .bbmd file in content/modules passes strict B-box v1 validation with zero Surge mentions', async () => {
  const files = (await readdir(MODULES_DIR)).filter((f) => f.endsWith('.bbmd'));
  assert.ok(files.length >= 1300, `expected >=1300 .bbmd files, found ${files.length}`);
  let failed = 0;
  let surgeMentions = 0;
  const samples = [];
  for (const file of files) {
    const raw = await readFile(path.join(MODULES_DIR, file), 'utf8');
    const res = validateBbmd(raw);
    if (!res.valid || res.totalEntries === 0) {
      failed++;
      if (samples.length < 5) samples.push(`${file}: ${res.errors.join('; ') || 'empty'}`);
    }
    if (/surge|sgmodule/i.test(`${res.name} ${res.description}`)) {
      surgeMentions++;
      if (samples.length < 5) samples.push(`${file}: surge mention in metadata`);
    }
  }
  assert.equal(failed, 0, `Invalid .bbmd files: ${samples.join(' | ')}`);
  assert.equal(surgeMentions, 0, `Surge mentions found: ${samples.join(' | ')}`);
});
