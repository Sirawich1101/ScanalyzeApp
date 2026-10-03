const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const path = require('node:path');

function load({ authError = null, profileFails = false, saveFails = false } = {}) {
  let saved = false;
  const mocks = {
    './supabase': { getSupabase: () => ({ auth: {
      signInWithIdToken: async ({ nonce }) => {
        assert.equal(nonce, 'raw-nonce');
        return { error: authError };
      },
    } }) },
    './api': {
      getMyProfile: async () => { if (profileFails) throw Error('offline'); return null; },
      putMyProfile: async () => { saved = true; if (saveFails) throw Error('offline'); return {}; },
    },
    './profile': { clearCurrentUserCache() {}, resolveOnboardingDestination: () => '/health-goal' },
    'expo-crypto': { randomUUID: () => 'raw-nonce', CryptoDigestAlgorithm: { SHA256: 'SHA256' }, digestStringAsync: async () => 'hashed-nonce' },
    'expo-apple-authentication': {
      AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
      signInAsync: async ({ nonce }) => {
        assert.equal(nonce, 'hashed-nonce');
        return { identityToken: 'test-token', fullName: { givenName: 'Tester' } };
      },
    },
  };
  const source = fs.readFileSync(path.join(__dirname, '../lib/appleAuth.ts'), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, require: name => { if (!mocks[name]) throw Error(name); return mocks[name]; } });
  return { signIn: exports.signInWithApple, saved: () => saved };
}

test('successful Apple auth survives backend profile failure', async () => {
  assert.equal(await load({ profileFails: true }).signIn(), '/home');
});
test('optional name write cannot fail successful Apple login', async () => {
  const flow = load({ saveFails: true });
  assert.equal(await flow.signIn(), '/health-goal');
  assert.equal(flow.saved(), true);
});
test('real authentication failure is still rejected', async () => {
  const error = Error('invalid token');
  await assert.rejects(load({ authError: error }).signIn(), error);
});
test('successful Apple login resolves onboarding', async () => {
  assert.equal(await load().signIn(), '/health-goal');
});
