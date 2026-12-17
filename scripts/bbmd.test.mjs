import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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
  const m2 = await readFile(path.join(MODULES_DIR, 'ad-dns-shield.bbmd'), 'utf8');
  const m3 = await readFile(path.join(MODULES_DIR, 'network-egress-panel.bbmd'), 'utf8');

  const merged = mergeBbmdModules([
    { slug: 'bbox-native-example', name: 'Example', rawJson: m1 },
    { slug: 'ad-dns-shield', name: 'Ad Shield', rawJson: m2 },
    { slug: 'network-egress-panel', name: 'Egress Panel', rawJson: m3 },
  ]);

  assert.equal(merged.validation.valid, true, merged.validation.errors.join('; '));
  assert.equal(merged.validation.counts.panels, 2);
  assert.equal(merged.validation.counts.scriptsGeneric, 2);
  assert.equal(merged.validation.counts.ruleSets, 2);
});
