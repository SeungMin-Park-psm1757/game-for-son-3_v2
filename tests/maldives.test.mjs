import test from 'node:test';
import assert from 'node:assert/strict';
import PlayerModel from '../src/models/PlayerModel.js';

function seed(chapter, gold = 0, extra = {}) {
    const store = new Map([
        ['fishingGameData', JSON.stringify({ currentChapter: chapter, highestChapter: chapter,
            gold, fishCollection: { monkfish: 7 }, ...extra })],
        ['fishing.math', '2']
    ]);
    globalThis.localStorage = {
        getItem: key => store.get(key) ?? null,
        setItem: (key, value) => store.set(key, value)
    };
    return new PlayerModel();
}

test('old progress never awards a ticket or a viewing credit by itself', () => {
    for (const ch of [1, 2, 3, 4, 5]) {
        const model = seed(ch, 90000);
        assert.equal(model.maldives.stage, ch === 5 ? 'gift' : ch === 4 ? 'legacy' : 'locked');
        assert.equal(model.transitionVoyage('buyTicket'), false);
        assert.equal(new PlayerModel().gold, 90000);
        if (ch < 5) assert.equal(model.transitionVoyage('finish'), false);
        if (ch !== 4) assert.equal(model.transitionVoyage('restoreGift'), false);
    }
    for (const extra of [{ highestChapter: 5 }, { maldives: { version: 1, stage: 'ticket' } }]) {
        assert.equal(seed(4, 0, extra).maldives.stage, 'locked');
    }
});

test('ordinary chapter progression cannot restore a legacy gift or skip the ending', () => {
    const model = seed(3, 26000);
    model.advanceChapter();
    assert.equal(new PlayerModel().transitionVoyage('restoreGift'), false);
    assert.equal(model.checkChapterGoal(), true);
    model.advanceChapter();
    const interrupted = new PlayerModel();
    assert.equal(interrupted.maldives.stage, 'gift');
    assert.equal(interrupted.transitionVoyage('buyTicket'), false);
    assert.equal(interrupted.transitionVoyage('finish'), true);
    assert.equal(new PlayerModel().gold, 27000);
});

test('paid gift and restored gift both allow a zero-balance finish and a permanent ticket', () => {
    for (const [action, gold] of [['buyGift', 30000], ['restoreGift', 0]]) {
        const model = seed(4, gold);
        assert.equal(model.transitionVoyage(action), true);
        assert.equal(model.transitionVoyage(action), false);
        assert.equal(new PlayerModel().gold, 0);
        assert.equal(model.transitionVoyage('finish'), true);
        assert.equal(model.transitionVoyage('finish'), false);
        assert.equal(new PlayerModel().gold, 1000);
        assert.equal(model.transitionVoyage('buyTicket'), true);
        const reload = new PlayerModel();
        assert.equal(reload.maldives.stage, 'ticket');
        assert.equal(reload.transitionVoyage('buyTicket'), false);
        assert.equal(reload.gold, 200);
        assert.equal(reload.fishCollection.monkfish, 7);
        assert.equal(localStorage.getItem('fishing.math'), '2');
    }
});

test('insufficient funds and failed writes do not advance or debit the trip', t => {
    assert.equal(seed(4, 29999).transitionVoyage('buyGift'), false);
    assert.equal(seed(5, 799, { maldives: { version: 1, stage: 'seen' } }).transitionVoyage('buyTicket'), false);
    t.mock.method(console, 'warn', () => {});
    for (const [chapter, stage, action] of [[4, 'locked', 'buyGift'], [5, 'gift', 'finish'], [5, 'seen', 'buyTicket']]) {
        const model = seed(chapter, 30000, { maldives: { version: 1, stage } });
        const before = localStorage.getItem('fishingGameData');
        localStorage.setItem = () => { throw new Error('full'); };
        assert.equal(model.transitionVoyage(action), false);
        assert.equal(model.maldives.stage, stage);
        assert.equal(model.gold, 30000);
        assert.equal(model.currentChapter, chapter);
        assert.equal(localStorage.getItem('fishingGameData'), before);
    }
});

import { fish, zones, stories, encounter, record, nextLine } from '../src/data/MaldivesData.js';
import { existsSync } from 'node:fs';

test('the travel book has 20 illustrated entries and a four-photo route', () => {
    const state = { found: {}, photos: {}, dialog: [], seen: {}, line: 0, duplicates: {} };
    assert.equal(new Set(fish.map(f => f.latin)).size, 20);
    assert.equal(fish.filter(f => f.photo).length, 11);
    assert.deepEqual(zones.map(([id]) => fish.filter(f => f.id[0] === id).length), [4,5,6,5]);
    for (const [id,,scene] of zones) {
        const first = encounter(state, id, true);
        assert.equal(first.id, id + '1');
        record(state, first);
        assert.deepEqual(state.dialog, [first.id, scene]);
        while (state.dialog.length) nextLine(state);
        record(state, first);
        assert.deepEqual(state.dialog, []);
        assert.ok(state.seen[scene]);
    }
    assert.equal(Object.keys(state.found).length, 4);
    assert.equal(Object.keys(state.photos).length, 4);
    for (const f of fish) {
        assert.ok(existsSync(new URL('../assets/painted/maldives/' + f.id + '.webp', import.meta.url)));
        assert.equal(stories[f.id].length, 2);
        assert.ok(stories[f.id].some(line => line.startsWith('미루|')));
        assert.ok(stories[f.id].some(line => line.startsWith('세연|')));
    }
    for (const [id] of zones) {
        for (const photo of [false, true]) {
            for (let i=0; i<12; i++) {
                const f = encounter(state, id, photo, () => 0);
                assert.equal(f.photo, photo);
                record(state, f);
            }
        }
    }
    assert.equal(Object.keys(state.found).length, 20);
});
