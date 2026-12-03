const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, dependencies) {
  const context = { exports: {}, require: (name) => {
    if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
    return dependencies[name];
  }};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017 },
  }).outputText, context);
  return context.exports;
}

test('admin actions reject duplicate clicks while awaiting the server and unlock after errors', async () => {
  const states = [];
  const errors = [];
  const { useAdminAction } = load('lib/hooks/use-admin-action.ts', {
    react: { useRef: () => ({ current: false }), useState: () => [false, (value) => states.push(value)] },
    sonner: { toast: { error: (message) => errors.push(message) } },
  });
  const [, run] = useAdminAction();
  let release;
  let calls = 0;
  const pending = run(() => { calls++; return new Promise((resolve) => { release = resolve; }); });
  await run(async () => { calls++; });
  assert.equal(calls, 1);
  assert.equal(states.at(-1), true);
  release();
  await pending;
  assert.equal(states.at(-1), false);
  await run(async () => { throw new Error('offline'); });
  assert.equal(errors.length, 1);
  assert.equal(states.at(-1), false);
  await run(async () => { calls++; });
  assert.equal(calls, 2);
});


test('the listing action rejects unauthenticated attempts before calling Supabase', async () => {
  const { saveProperty } = load('actions/admin-properties.ts', {
    zod: require('zod'),
    '@/lib/data/revalidate-status': {},
    '@/lib/supabase/admin': { createAdminClient: () => assert.fail('unauthenticated database call') },
    '@/lib/auth/require-admin': { hasAdminSession: async () => false },
    '@/lib/data/history': {},
    '@/lib/validations/property': {},
  });
  assert.equal((await saveProperty({}, {})).success, false);
});

test('the listing action sends an empty photo list and requests publication in one call', async () => {
  let args;
  const propertySchema = load('lib/validations/property.ts', { zod: require('zod') });
  const { saveProperty } = load('actions/admin-properties.ts', {
    zod: require('zod'),
    '@/lib/data/revalidate-status': { revalidateStatusViews: () => {} },
    '@/lib/supabase/admin': {
      createAdminClient: () => ({
        storage: { from: () => ({}) },
        rpc: async (name, options) => {
          assert.equal(name, 'save_property_listing');
          args = options;
          return { data: [] };
        },
      }),
    },
    '@/lib/auth/require-admin': { hasAdminSession: async () => true },
    '@/lib/data/history': { logAdminAction: async () => {} },
    '@/lib/validations/property': propertySchema,
  });
  const id = '93ec6b61-85dc-4dc6-b624-345805d73772';
  const result = await saveProperty({}, { id, revision: null, publish: true, photos: [], mainId: null });
  assert.equal(result.success, true);
  assert.equal(args.listing_id, id);
  assert.equal(args.publish, true);
  assert.equal(args.photos.length, 0);
  assert.equal(Object.values(args.listing).length, 23);
  assert(Object.values(args.listing).every((value) => value === null));
});
