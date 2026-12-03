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

test('publishing from the list makes a draft visible without resetting other statuses', async () => {
  let listing = { id: 'listing', status: 'draft', is_published: false };
  const { togglePropertyPublish, updatePropertyStatus } = load('actions/admin-properties.ts', {
    zod: require('zod'),
    '@/lib/data/revalidate-status': { revalidateStatusViews: () => {} },
    '@/lib/auth/require-admin': { hasAdminSession: async () => true },
    '@/lib/data/history': { logAdminAction: async () => {} },
    '@/lib/validations/property': {},
    '@/lib/supabase/admin': {
      createAdminClient: () => ({
        from: () => ({
          update: (patch) => {
            const filters = [];
            const apply = async () => {
              if (!filters.every((matches) => matches(listing))) return { data: null };
              listing = { ...listing, ...patch };
              return { data: { id: listing.id } };
            };
            return {
              eq(key, value) { filters.push((row) => row[key] === value); return this; },
              neq(key, value) { filters.push((row) => row[key] !== value); return this; },
              select() { return { single: apply, maybeSingle: apply }; },
            };
          },
        }),
      }),
    },
  });

  assert.equal((await togglePropertyPublish(listing.id, true)).success, true);
  assert.deepEqual(listing, { id: 'listing', status: 'available', is_published: true });
  await updatePropertyStatus(listing.id, 'reserved');
  await togglePropertyPublish(listing.id, false);
  await togglePropertyPublish(listing.id, true);
  assert.equal(listing.status, 'reserved');
  await updatePropertyStatus(listing.id, 'draft');
  assert.equal(listing.is_published, false);
});

test('listing prices retain cents and Spanish separators', () => {
  const { formatPrice } = load('lib/utils/format.ts', {});
  assert.equal(formatPrice(1250.5).replace(/\s/g, ' '), '1.250,50 €');
  assert.equal(formatPrice(1250).replace(/\s/g, ' '), '1.250 €');
});
