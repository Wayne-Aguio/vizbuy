import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateBudgetRemaining,
  colorsMatch,
  findOutfitMatches,
  getAvailableStock,
  hasCompatibilityMatch,
} from '../src/lib/business-rules.ts';

test('budget remaining subtracts purchased and planned amounts', () => {
  assert.equal(calculateBudgetRemaining(1000, 250, 300), 450);
  assert.equal(calculateBudgetRemaining(1000, 900, 200), -100);
});

test('size inventory takes priority over general stock', () => {
  assert.equal(getAvailableStock(10, { S: 2, M: 0 }, 'S'), 2);
  assert.equal(getAvailableStock(10, { S: 2, M: 0 }, 'M'), 0);
  assert.equal(getAvailableStock(10, {}, 'One size'), 10);
});

test('outfit matching suggests a complementary category and color', () => {
  const shirt = { id: 'shirt', name: 'Blue T-Shirt', category: 'Clothing', color: 'blue' };
  const bag = { id: 'bag', name: 'Black Shoulder Bag', category: 'Accessories', color: 'black' };
  const lamp = { id: 'lamp', name: 'Desk Lamp', category: 'Furniture', color: 'white' };
  assert.deepEqual(findOutfitMatches([shirt, bag, lamp], [shirt]).map((product) => product.id), ['bag']);
  assert.equal(colorsMatch('blue', 'orange'), true);
});

test('compatibility matching accepts a matching word but rejects unrelated items', () => {
  assert.equal(hasCompatibilityMatch('Android phone', ['Android phones', 'USB-C accessories']), true);
  assert.equal(hasCompatibilityMatch('gaming console', ['Android phones', 'USB-C accessories']), false);
  assert.equal(hasCompatibilityMatch('', ['Anything']), false);
});
