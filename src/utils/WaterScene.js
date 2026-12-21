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
