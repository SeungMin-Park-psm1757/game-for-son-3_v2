// Native pixel bounds within the transparent marine sheet (left-facing sprites).
const frames = {
    fish_whale_shark: [10, 78, 603, 284],
    fish_manta_ray: [636, 12, 606, 395],
    fish_oarfish: [15, 458, 602, 314],
    fish_sunfish: [748, 411, 373, 445],
    fish_tuna: [18, 907, 602, 283],
    fish_flying_fish: [661, 861, 575, 382]
};

const shallows = {
    fish_golden_fish: [18, 14, 604, 366],
    fish_chamdom: [642, 15, 606, 368],
    fish_gwangeo: [20, 386, 604, 380],
    fish_carp: [632, 391, 618, 354],
    decor_coral_garden: [33, 770, 566, 453],
    decor_treasure_castle: [630, 754, 578, 476]
};
const anglers = {
    char_lv1: [205, 15, 590, 870],
    char_lv20: [1061, 15, 590, 870]
};

const river = {
    fish_pirami: [33, 123, 486, 176],
    fish_loach: [555, 138, 515, 145],
    fish_smelt: [29, 455, 494, 172],
    fish_boonguh: [578, 396, 478, 277],
    fish_catfish: [16, 781, 525, 239],
    fish_ssogari: [572, 767, 494, 244],
    fish_gamulchi: [22, 1158, 517, 162],
    fish_gizzard_shad: [564, 1110, 494, 253],
};
const salt = {
    fish_anchovy: [45, 105, 511, 157],
    fish_mangdoong: [646, 80, 514, 194],
    fish_webfoot_octopus: [74, 341, 420, 292],
    fish_urock: [646, 344, 515, 274],
    fish_black_porgy: [58, 667, 475, 289],
    fish_sea_bass: [600, 683, 565, 253],
    fish_flounder: [38, 988, 513, 285],
    fish_monkfish: [601, 985, 576, 285],
};
const deep = {
    fish_saury: [19, 110, 477, 84],
    fish_godeungeo: [544, 66, 465, 162],
    fish_squid: [18, 302, 475, 188],
    fish_spanish_mackerel: [535, 309, 478, 142],
    fish_salmon: [15, 546, 483, 171],
    fish_pollack: [534, 550, 478, 166],
    fish_galchi: [16, 811, 477, 142],
    fish_cod: [537, 783, 476, 185],
    fish_bangeo: [15, 1020, 484, 194],
    fish_striped_jewfish: [533, 1018, 481, 198],
    fish_cheongsaechi: [6, 1263, 504, 212],
};
const boats = {
    platform_dock: [31, 53, 1131, 377],
    platform_sandbar: [31, 486, 1131, 345],
    platform_boat: [36, 931, 1118, 329],
};

export function registerMarineFrames(textures) {
    for (const [sheet, bounds] of Object.entries({ marine: frames, shallows, angler: anglers, river, salt, deep, boats })) {
        const texture = textures.get('cove_' + sheet);
        for (const [id, rect] of Object.entries(bounds)) texture.add(id, 0, ...rect);
        texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
}

export function setMarineSprite(sprite, id) {
    if (frames[id]) sprite.setTexture('cove_marine', id);
    else if (shallows[id]) sprite.setTexture('cove_shallows', id);
    else if (anglers[id]) sprite.setTexture('cove_angler', id);
    else sprite.setTexture(id);
}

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

export function setRegionalFish(sprite, id) {
    if (river[id]) sprite.setTexture('cove_river', id);
    else if (salt[id]) sprite.setTexture('cove_salt', id);
    else if (deep[id]) sprite.setTexture('cove_deep', id);
    else setMarineSprite(sprite, id);
}
