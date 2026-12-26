// Use the extra portrait height for water, with the original logical width and inputs.
export function fitWaterScene(scene) {
    const parent = scene.game.canvas.parentElement;
    const { width, height } = scene.scale;
    const available = Math.round(width * parent.clientHeight / Math.max(1, parent.clientWidth));
    const target = Math.max(height, Math.min(1560, available));
    parent.classList.add('water-scene');
    if (target !== height) scene.scale.setGameSize(width, target);
    scene.events.once('shutdown', () => {
        parent.classList.remove('water-scene');
        if (target !== height) scene.scale.setGameSize(width, height);
    });
}

export function fitFishWidth(sprite, requested, freeWidth, freeHeight) {
    return Math.min(requested, freeWidth, freeHeight * sprite.width / sprite.height);
}

// Y of the painted wave (not the distant horizon), then its intended canvas Y.
// The three wide island paintings also need a wider field of view above water.
const shorelines = {
    bg_freshwater:      { wave: 0.25,  y: 0.19 },
    bg_coast:           { wave: 0.24,  y: 0.18 },
    bg_sea:             { wave: 0.23,  y: 0.18 },
    bg_treasure_island: { wave: 0.215, y: 0.17 },
    voyage_M:           { wave: 0.51,  y: 0.275, shoreWidth: 1, minY: 379 },
    voyage_L:           { wave: 0.195, y: 0.16 },
    voyage_R:           { wave: 0.37,  y: 0.235, shoreWidth: 1.08, minY: 327 },
    voyage_O:           { wave: 0.50,  y: 0.27, shoreWidth: 1, minY: 388 }
};

export function frameFishingWater(scene, bg) {
    const { width, height } = scene.scale;
    const { wave, y, shoreWidth, minY = 234 } = shorelines[bg.texture.key];
    // Reserve room for the angler and the treetops even on short screens.
    const surface = Math.max(minY, Math.round(height * y));
    const scale = Math.max(width / bg.width, surface / (bg.height * wave),
        (height - surface) / (bg.height * (1 - wave)));
    bg.setOrigin(0.5, wave).setY(surface).setScale(scale);
    if (!shoreWidth) return surface;

    // Keep the whole island visible without squashing the trees or stretching
    // the seabed. Blend the two uniform camera scales only in empty water.
    const shoreScale = Math.max(width * shoreWidth / bg.width, surface / (bg.height * wave));
    const canvas = document.createElement('canvas');
    canvas.width = bg.width;
    canvas.height = Math.ceil(bg.height * (wave + 0.12));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bg.texture.getSourceImage(), 0, 0);
    const fade = ctx.createLinearGradient(0, bg.height * (wave + 0.05), 0, canvas.height);
    fade.addColorStop(0, 'white');
    fade.addColorStop(1, 'transparent');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const key = bg.texture.key + '_shore';
    scene.textures.addCanvas(key, canvas);
    scene.add.image(width / 2, surface - bg.height * wave * shoreScale, key)
        .setOrigin(0.5, 0).setScale(shoreScale);
    scene.events.once('shutdown', () => scene.textures.remove(key));
    return surface;
}
