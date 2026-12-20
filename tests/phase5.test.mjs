import { getAquariumRegionHeights, getFishSlot, getFishBounds } from '../src/utils/AquariumLayout.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source=readFileSync(new URL('../src/scenes/AquariumScene.js',import.meta.url),'utf8');
test('aquarium motion differentiates species and stays within visible dimensions',()=>{
  for(const behavior of ['bottom','school','glide','dash','jet']) assert.ok(source.includes("fish.personality === '"+behavior+"'"));
  // Phaser uses a 720-wide canvas even on a 360 CSS pixel phone.
  for (const height of [1280, 1471]) {
    const zones = getAquariumRegionHeights(height);
    for (const [regionIndex, regionHeight] of zones.entries()) {
      const regionStart = zones.slice(0, regionIndex).reduce((a,b)=>a+b,0);
      const top = Math.max(255, regionStart) + 6;
      const bottom = regionStart + regionHeight - (regionIndex === 3 ? height * 0.078 : 6);
      for (const population of [1, 5, 14]) {
        for (const sides of [[], [0.1], [0.9], [0.1, 0.9]]) {
          const decorSide = sides.map(xRatio=>({xRatio}));
          const occupied = [];
          for (let index = 0; index < population; index++) {
            const slot = getFishSlot({width:720, height, regionIndex, regionStart, regionHeight,
              topUiSafeY:255, population, index, decorSide});
            for (const fish of [{width:373,height:445}, {width:603,height:284}, {width:900,height:150}]) {
              for (const growth of [1, 1.16, 1.34]) {
                const {baseScale, minX, maxX, minY, maxY} = getFishBounds(slot, fish, 200 * growth);
                const w = fish.width * baseScale, h = fish.height * baseScale;
                assert.ok(w > 0 && w <= 720 * 0.27 + 1e-6 && h > 0 && h <= height * 0.085 + 1e-6);
                assert.ok(minX < maxX && minY < maxY);
                const box = {left:minX-w/2, right:maxX+w/2, top:minY-h/2, bottom:maxY+h/2};
                assert.ok(box.left >= (sides.includes(0.1) ? 120 : 32) + 5 - 1e-6);
                assert.ok(box.right <= 720 - (sides.includes(0.9) ? 120 : 32) - 5 + 1e-6);
                assert.ok(box.top >= top && box.bottom <= bottom);
                for (const other of occupied) {
                  assert.ok(box.right <= other.left || box.left >= other.right ||
                    box.bottom <= other.top || box.top >= other.bottom);
                }
              }
            }
            occupied.push({left:slot.left, right:slot.left+slot.cellWidth,
              top:slot.laneTop, bottom:slot.laneTop+slot.cellHeight});
          }
        }
      }
    }
  }
});
test('magnifier avoids repeated allocations and limits mobile copy rate',()=>{
  assert.match(source,/Math\.min\(2, Math\.max\(1, window\.devicePixelRatio/);
  assert.match(source,/this\.magZoomCanvas\.width === diameterPx/);
  assert.match(source,/now - this\.lastMagRenderAt < 33/);
});
