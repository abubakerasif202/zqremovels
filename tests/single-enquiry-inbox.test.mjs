import test from 'node:test';
import assert from 'node:assert/strict';
import { web3formsFields, clearanceWeb3FormsFields } from '../site-src/data/web3forms.mjs';

test('moving and clearance forms deliver to the same inbox', () => {
  const key = (fields) => fields.find((field) => field.name === 'access_key').value;
  const moving = key(web3formsFields('Quote request - ZQ Removals'));
  assert.equal(moving, key(clearanceWeb3FormsFields()));
  assert.equal(moving, '1cad3f4a-ccaf-4011-8f65-31efed937c79');
});
