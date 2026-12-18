import test from 'node:test';
import assert from 'node:assert/strict';
import collectionHandler from '../api/collection.ts';
import moduleHandler from '../api/module.ts';
import validateHandler from '../api/validate.ts';
import healthHandler from '../api/health.ts';

function mockRes() {
  const headers = new Map();
  let statusCode = 200;
  let body;
  return {
    setHeader(k, v) {
      headers.set(k.toLowerCase(), v);
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json(data) {
      headers.set('content-type', 'application/json');
      body = data;
      return this;
    },
    send(data) {
      body = data;
      return this;
    },
    end() {
      return this;
    },
    get result() {
      return { statusCode, headers: Object.fromEntries(headers), body };
    },
  };
}

test('GET /api/health returns ok with full catalog module count', () => {
  const res = mockRes();
  healthHandler({ method: 'GET', query: {} }, res);
  assert.equal(res.result.statusCode, 200);
  assert.equal(res.result.body.status, 'ok');
  assert.equal(res.result.body.format, 'b-box-module');
  assert.ok(res.result.body.moduleCount >= 1300, `expected >=1300 modules, got ${res.result.body.moduleCount}`);
});

test('GET /api/module returns valid .bbmd with JSON header', () => {
  const res = mockRes();
  moduleHandler({ method: 'GET', query: { slug: 'bbox-native-example' } }, res);
  assert.equal(res.result.statusCode, 200);
  assert.match(res.result.headers['content-type'], /application\/json/);
  const parsed = JSON.parse(res.result.body);
  assert.equal(parsed.format, 'b-box-module');
  assert.equal(parsed.version, 1);
});

test('GET /api/collection merges multiple converted .bbmd modules', () => {
  const res = mockRes();
  collectionHandler(
    {
      method: 'GET',
      query: { ids: 'bbox-native-example,10010,12123', name: 'My B-box Pack' },
    },
    res,
  );
  assert.equal(res.result.statusCode, 200);
  const parsed = JSON.parse(res.result.body);
  assert.equal(parsed.format, 'b-box-module');
  assert.equal(parsed.version, 1);
  assert.equal(parsed.name, 'My B-box Pack');
  assert.ok(parsed.route?.rule_set?.length >= 2);
});

test('POST /api/validate accepts .bbmd and rejects Surge .sgmodule', () => {
  const okRes = mockRes();
  validateHandler(
    {
      method: 'POST',
      body: {
        content: JSON.stringify({
          format: 'b-box-module',
          version: 1,
          name: 'Test',
          mitm: { hosts: ['api.example.test'] },
        }),
      },
    },
    okRes,
  );
  assert.equal(okRes.result.statusCode, 200);
  assert.equal(okRes.result.body.valid, true);

  const badRes = mockRes();
  validateHandler(
    {
      method: 'POST',
      body: '#!name=Surge\n[Rule]\nDOMAIN,example.com,REJECT',
    },
    badRes,
  );
  assert.equal(badRes.result.statusCode, 422);
  assert.equal(badRes.result.body.valid, false);
});
