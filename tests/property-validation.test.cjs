const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

const schemaModule = { exports: {} };
new Function('exports', 'require', ts.transpileModule(
  fs.readFileSync('lib/validations/property.ts', 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } }
).outputText)(schemaModule.exports, require);
const { propertySchema, propertyOptions, propertyOptionLabel } = schemaModule.exports;

const keys = [
  'price', 'price_period', 'transaction_type', 'bedrooms', 'bathrooms', 'surface', 'floor',
  'title', 'description', 'property_type', 'availability', 'rental_type', 'hot_water', 'condition',
  'building_age', 'elevator', 'furnished', 'energy_class', 'emissions', 'address', 'district', 'sub_district', 'city',
];

test('exactly 23 fields, with empty, missing and unchecked values stored as null', () => {
  const expected = Object.fromEntries(keys.map((key) => [key, null]));
  for (const input of [
    {},
    { ...expected, slug: 'removed-field', elevator: false, furnished: false },
    Object.fromEntries(keys.map((key) => [key, '  '])),
  ]) {
    assert.deepEqual(propertySchema.parse(input), expected);
  }
});

test('optional fields keep the entered values, including explicit zero', () => {
  const input = {
    price: '1\u202f250,50', bedrooms: '0', bathrooms: '2', floor: '-1', surface: '45,5',
    emissions: '0', description: 'Description\nSaisie libre', elevator: true, furnished: false,
  };
  const result = propertySchema.parse(input);
  assert.deepEqual(
    Object.fromEntries(Object.keys(input).map((key) => [key, result[key]])),
    { ...input, price: 1250.5, bedrooms: 0, bathrooms: 2, floor: -1, surface: 45.5, emissions: 0, furnished: null }
  );
  assert.deepEqual(propertySchema.parse(result), result);
  assert.equal(propertySchema.parse({ price: '1.250,50' }).price, 1250.5);
  assert.equal(propertySchema.parse({ price: '12.500' }).price, 12500);
});

test('rejects invalid, non-empty values for each numeric or select field', () => {
  for (const [key, invalid] of Object.entries({
    price: ['1 2', '2.5555', Infinity, true], surface: ['abc', -1], bedrooms: ['1.1', -1],
    bathrooms: ['3.2'], floor: ['1.5'], emissions: [-1, 'NaN'],
    ...Object.fromEntries(Object.keys(propertyOptions).map((key) => [key, ['invalide']])),
  })) {
    for (const value of invalid) {
      assert.equal(propertySchema.safeParse({ [key]: value }).success, false, key);
    }
  }
});

test('Spanish labels preserve the stored option values and omit nulls', () => {
  assert.equal(propertyOptionLabel('price_period', 'mois'), 'mes');
  assert.equal(propertyOptionLabel('availability', 'Immédiate'), 'Inmediata');
  assert.equal(propertyOptionLabel('price_period', null), null);
  assert.equal(propertySchema.parse({ transaction_type: 'Location' }).transaction_type, 'Location');
});
