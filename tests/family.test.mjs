import test from 'node:test';
import assert from 'node:assert/strict';
import { FISH_TYPES } from '../src/models/FishData.js';
import { holdRate, arithmetic } from '../src/utils/FamilyPlay.js';

test('hold from zero with no tap bonus for every fish and boss scaling', () => {
    for (const fish of FISH_TYPES) {
        for (const max of [fish.catchMax, fish.catchMax * 3]) {
            assert.ok(holdRate(max, 1, 0) * 9 >= max && max > 0, fish.name);
        }
    }
});

test('both arithmetic levels including carry and borrow', () => {
    for (const hard of [false, true]) {
        for (const sign of [0, 1]) {
            for (let a = 0; a < (hard ? 81 : 9); a++) {
                for (let b = 0; b < 9; b++) {
                    const seq = [sign, (a + .5) / (hard ? 81 : 9), (b + .5) / 9];
                    const q = arithmetic(hard, () => seq.shift());
                    assert.equal(q.operatorSymbol, sign ? '-' : '+');
                    assert.equal(q.n1 >= 10, hard);
                    assert.ok(q.n2 > 0 && q.n2 <= 9);
                    assert.equal(q.correctAnswer, sign ? Math.abs(a + (hard ? 10 : 1) - b - 1) : a + (hard ? 10 : 1) + b + 1);
                }
            }
        }
    }
});
