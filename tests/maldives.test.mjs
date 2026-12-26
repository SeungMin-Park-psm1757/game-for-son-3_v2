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
import { artFiles } from '../src/utils/PaintedArt.js';
import { existsSync } from 'node:fs';

test('the travel book has 28 illustrated entries and a four-photo route', () => {
    const state = { found: {}, photos: {}, dialog: [], seen: {}, line: 0, duplicates: {} };
    assert.equal(new Set(fish.map(f => f.latin)).size, 28);
    assert.equal(fish.filter(f => f.photo).length, 19);
    assert.deepEqual(zones.map(([id]) => fish.filter(f => f.id[0] === id).length), [6,7,8,7]);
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
        assert.ok(existsSync(new URL('../assets/painted/' + artFiles[f.id], import.meta.url)));
        assert.equal(stories[f.id].length, 2);
        assert.ok(stories[f.id].some(line => line.startsWith('미루|')));
        assert.ok(stories[f.id].some(line => line.startsWith('세연|')));
    }
    for (const [id] of zones) {
        for (const photo of [false, true]) {
            for (let i=0; i<24; i++) {
                const f = encounter(state, id, photo, () => 0);
                assert.equal(f.photo, photo);
                record(state, f);
            }
        }
    }
    assert.equal(Object.keys(state.found).length, 28);
});

import { voyageFish, voyagePool, voyageCollected } from '../src/data/MaldivesData.js';
import { getRandomFish, FISH_TYPES } from '../src/models/FishData.js';

test('all 28 voyage fish use the mainland catch shape in four separate pools', () => {
    assert.equal(FISH_TYPES.length, 49);
    assert.deepEqual(zones.map(([id])=>voyagePool(id).length), [6,7,8,7]);
    globalThis.window = { gameManagers: { playerModel: { isTutorialBoostActive: () => false } } };
    for (const [id] of zones) {
        const pool = voyagePool(id);
        const reached = new Set();
        const old = Math.random;
        try {
            for (let i=0; i<1000; i++) {
                Math.random=()=>i/1000;
                const f=getRandomFish(2,pool[0].region,1,0,1,{avoidSpecialItems:true,fishPool:pool});
                assert.equal(f.id[0],id); assert.ok(f.catchMax>0 && f.baseReward>0);
                reached.add(f.id);
            }
        } finally { Math.random=old; }
        assert.equal(reached.size,pool.length);
    }
    assert.equal(voyageFish.length,28);
});

test('free fishing preserves prior photo, pending dialogue, ticket, base collection and atomic coin settlement', t => {
    const prior={version:1,stage:'ticket',found:{M1:2},photos:{M:'M1'},dialog:['roots'],line:2,seen:{pier:true}};
    const model=seed(5,200,{maldives:prior});
    assert.equal(model.recordVoyageCatch('M2',140),true);
    assert.equal(model.recordVoyageCatch('R1',140),true);
    assert.equal(model.recordVoyageCatch('fish_carp',999),false);
    const reloaded=new PlayerModel();
    assert.equal(reloaded.gold,480);
    assert.deepEqual(reloaded.maldives.found,{M1:2,M2:1,R1:1});
    assert.deepEqual(reloaded.maldives.photos,prior.photos);
    assert.deepEqual(reloaded.maldives.dialog,prior.dialog);
    assert.equal(reloaded.maldives.line,2);
    assert.equal(reloaded.maldives.stage,'ticket');
    assert.equal(reloaded.fishCollection.monkfish,7);
    assert.equal(voyageCollected(reloaded.maldives),3);
    assert.equal(voyageCollected(reloaded.maldives,'M'),2);
    t.mock.method(console,'warn',()=>{});
    localStorage.setItem=()=>{throw Error('full');};
    assert.equal(reloaded.recordVoyageCatch('O5',420),false);
    assert.equal(reloaded.gold,480);
    assert.equal(reloaded.maldives.found.O5,undefined);
});

import { discoveryPool, tideProgress, tideBonus, travelGear } from '../src/data/Tide.js';
import { holdRate } from '../src/utils/FamilyPlay.js';

test('old discoveries count toward growth, rotating events taper without touching quiz gold', () => {
    for (let n = 0; n <= 60; n++) {
        const state = { found: { M1: n, unknown: 999 } };
        const { level, total, event, speed } = tideProgress(state);
        assert.equal(total, n);
        assert.equal(level, Math.min(10, 1 + Math.floor(n / 4)));
        assert.equal(speed, 1 + (level - 1) * 0.03);
        const index = Math.floor(n / 3) % 4;
        const live = n % 3 === 2;
        const bonus = live ? [40, 50, 60, 70][index] / (n >= 12 ? 2 : 1) : 0;
        assert.equal(event?.id, live ? ['school','moon','pearl','beacon'][index] : undefined);
        assert.equal(tideBonus(state, 1), bonus);
        state.gear = { purse: true };
        assert.equal(tideBonus(state, 3), bonus + (live ? 20 + (index === 2 ? 60 : 0) : 0));
    }
    for (const f of voyageFish) assert.ok(holdRate(f.catchMax, 1, 0) * 4 >= f.catchMax, f.id);
});

test('unseen guarantee is local, persists, and never empties a complete pool', () => {
    const pm = seed(5, 600, { maldives: { version: 1, stage: 'ticket', found: { M2: 1 } } });
    const pool = () => discoveryPool(new PlayerModel().maldives, 'M');
    for (let i=0; i<2; i++) assert.ok(pm.recordVoyageCatch('M2', 0));
    assert.equal(pool().length, 6);
    assert.ok(pm.buyTravelGear('scope'));
    assert.equal(pool().length, 5);
    assert.ok(pm.recordVoyageCatch('R8', 0));
    assert.equal(pool().length, 5);
    assert.ok(pm.recordVoyageCatch('M5', 0));
    assert.equal(pool().length, 6);
    for (let i=0; i<3; i++) assert.ok(pm.recordVoyageCatch('R8', 0));
    assert.ok(!discoveryPool(new PlayerModel().maldives, 'R').some(f=>f.id==='R8'));
    for (const f of voyagePool('M')) assert.ok(pm.recordVoyageCatch(f.id, 0));
    assert.equal(discoveryPool(pm.maldives, 'M', {id:'school'}).length, 6);
});

test('travel gear requires a ticket and enough gold and cannot double charge or survive a failed write', t => {
    const ticket = { maldives: { version: 1, stage: 'ticket' } };
    for (const item of travelGear) {
        assert.equal(seed(5, 10000).buyTravelGear(item.id), false);
        assert.equal(seed(5, item.price-1, ticket).buyTravelGear(item.id), false);
        const pm = seed(5, item.price*2, ticket);
        assert.equal(pm.buyTravelGear(item.id), true);
        assert.equal(new PlayerModel().buyTravelGear(item.id), false);
        assert.equal(new PlayerModel().gold, item.price);
    }
    const pm = seed(5, 10000, ticket);
    t.mock.method(console, 'warn', () => {});
    localStorage.setItem = () => { throw Error('full'); };
    assert.equal(pm.buyTravelGear('scope'), false);
    assert.equal(pm.gold, 10000);
    assert.equal(pm.maldives.gear, undefined);
});
