import test from 'node:test';
import assert from 'node:assert/strict';
import { getAspectCoverSize, fitBackgroundCover } from '../src/utils/ImagePresentation.js';

test('square source fills portrait frame without nonuniform distortion', () => {
    const result = getAspectCoverSize(640, 640, 720, 1280);
    assert.equal(result.width, 1280);
    assert.equal(result.height, 1280);
    assert.equal(result.width / result.height, 1);
    assert.ok(result.width >= 720 && result.height >= 1280);
});

test('portrait source fits a portrait frame without distortion', () => {
    const result = getAspectCoverSize(360, 640, 720, 1280);
    assert.equal(result.width, 720);
    assert.equal(result.height, 1280);
});

test('invalid source dimensions fail before game render', () => {
    assert.throws(() => getAspectCoverSize(0, 640, 720, 1280), RangeError);
    assert.throws(() => getAspectCoverSize(640, NaN, 720, 1280), RangeError);
});

test('cover fitter modifies only displayed size', () => {
    const image = { width: 640, height: 640, setDisplaySize(w, h) { this.displayWidth=w; this.displayHeight=h; } };
    const result = fitBackgroundCover(image, 720, 1280);
    assert.equal(image.width, 640);
    assert.equal(image.displayWidth, 1280);
    assert.equal(image.displayHeight, 1280);
    assert.equal(result.scale, 2);
});

test('painted art covers every catch and uses no legacy paths', async () => {
    const { artFiles, artUrl } = await import('../src/utils/PaintedArt.js');
    const { FISH_TYPES } = await import('../src/models/FishData.js');
    const { existsSync } = await import('node:fs');
    for (const fish of FISH_TYPES) assert.ok(artFiles[fish.id], fish.id);
    for (const key of Object.keys(artFiles)) {
        assert.match(artUrl(key), /^assets\/painted\//);
        assert.ok(existsSync(new URL('../' + artUrl(key), import.meta.url)), key);
    }
    assert.throws(() => artUrl('missing'));
});
