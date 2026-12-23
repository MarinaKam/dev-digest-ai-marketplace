import test from 'node:test';
import assert from 'node:assert/strict';
import { label } from './label.mjs';
test('preserves ordinary labels', () => assert.equal(label('Hello'), 'Hello'));
