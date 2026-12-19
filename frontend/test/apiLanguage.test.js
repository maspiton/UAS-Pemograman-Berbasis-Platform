import { test } from 'node:test';
import assert from 'node:assert/strict';
import { api } from '../src/services/api.js';

function stubBrowser({ language, response }) {
  const calls = [];
  const previousFetch = globalThis.fetch;
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: key => (key === 'portfolio_language' ? language : null),
    setItem: () => {},
  };
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return response;
  };
  return {
    calls,
    restore() {
      globalThis.fetch = previousFetch;
      if (previousStorage === undefined) delete globalThis.localStorage;
      else globalThis.localStorage = previousStorage;
    },
  };
}

const jsonResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

test('api sends Accept-Language from the stored UI language', async () => {
  const stub = stubBrowser({ language: 'en', response: jsonResponse(200, { ok: true }) });
  try {
    await api('auth/me', null, 'GET');
    assert.equal(stub.calls[0].options.headers['Accept-Language'], 'en');
    assert.equal(stub.calls[0].options.headers['Content-Type'], undefined);
    assert.equal(stub.calls[0].options.credentials, 'include');
  } finally {
    stub.restore();
  }
});

test('api keeps Indonesian as the default request language', async () => {
  for (const language of [null, 'id', 'fr']) {
    const stub = stubBrowser({ language, response: jsonResponse(200, { ok: true }) });
    try {
      await api('auth/me', null, 'GET');
      assert.equal(stub.calls[0].options.headers['Accept-Language'], 'id');
    } finally {
      stub.restore();
    }
  }
});

test('api keeps JSON content type and body for write requests', async () => {
  const stub = stubBrowser({ language: 'en', response: jsonResponse(200, { ok: true }) });
  try {
    await api('auth/login', { email: 'a@b.c' }, 'POST');
    assert.equal(stub.calls[0].options.headers['Accept-Language'], 'en');
    assert.equal(stub.calls[0].options.headers['Content-Type'], 'application/json');
    assert.equal(stub.calls[0].options.body, JSON.stringify({ email: 'a@b.c' }));
  } finally {
    stub.restore();
  }
});

test('api translates exhausted-connection fallbacks with the active language', async () => {
  const offline = { ok: false, status: 503, json: async () => { throw new Error('offline'); } };
  const english = stubBrowser({ language: 'en', response: offline });
  try {
    await assert.rejects(api('auth/me', null, 'GET'), /Unable to reach the server/);
  } finally {
    english.restore();
  }

  const indonesian = stubBrowser({ language: 'id', response: offline });
  try {
    await assert.rejects(api('auth/me', null, 'GET'), /Server tidak dapat dihubungi/);
  } finally {
    indonesian.restore();
  }
});

test('api translates the generic failure fallback with the active language', async () => {
  const english = stubBrowser({ language: 'en', response: jsonResponse(400, {}) });
  try {
    await assert.rejects(api('auth/me', null, 'GET'), /Request failed\. Please try again\./);
  } finally {
    english.restore();
  }
});
