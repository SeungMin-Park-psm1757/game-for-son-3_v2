import { fitFishWidth } from './WaterScene.js';

/** Allocate enough visible swimming room below the fixed aquarium toolbar.
 * The first (freshwater) zone formerly ended before the toolbar's safe area.
 * Keep the other three zones proportional to their species counts.
 */
export function getAquariumRegionHeights(height, counts = [9, 10, 16, 14]) {
    if (!Number.isFinite(height) || height <= 0 || counts.length !== 4 || counts.some(n => !Number.isFinite(n) || n <= 0)) {
        throw new Error('Invalid aquarium layout dimensions');
    }
    const firstZone = Math.min(height * 0.42, Math.max(height * 0.31, Math.min(390, height * 0.36)));
    const remaining = height - firstZone;
    const lowerTotal = counts.slice(1).reduce((sum, n) => sum + n, 0);
    return [firstZone, ...counts.slice(1).map(n => remaining * n / lowerTotal)];
}

export function getFishSlot({ width, height, regionIndex, regionStart, regionHeight,
    topUiSafeY, population, index, decorSide }) {
    // Stagger swimmers by depth. Leave room for the controls and the reef floor.
    const top = Math.max(topUiSafeY, regionStart) + 6;
    const bottom = regionStart + regionHeight
        - (regionIndex === 3 ? height * 0.078 : 6);
    const columns = Math.min(population, Math.max(2, Math.ceil(Math.sqrt(population * width / (bottom - top) * 0.6))));
    const rows = Math.ceil(population / columns);
    const row = Math.floor(index / columns);
    const slots = Math.min(columns, population - row * columns);
    const insetLeft = decorSide.some(item => item.xRatio < 0.5) ? 120 : 32;
    const insetRight = decorSide.some(item => item.xRatio >= 0.5) ? 120 : 32;
    const cellWidth = (width - insetLeft - insetRight) / slots;
    const cellHeight = (bottom - top) / rows;
    const left = insetLeft + (index % columns) * cellWidth;
    const laneTop = top + row * cellHeight;
    return { left, laneTop, cellWidth, cellHeight, width, height };
}

export function getFishBounds({ left, laneTop, cellWidth, cellHeight, width, height }, fish, targetWidth) {
    const horizontal = Math.min(width * 0.27, cellWidth * 0.72);
    const vertical = Math.min(height * 0.085, cellHeight * 0.62);
    // Reserve the same pitch allowance used by the movement limits on both sides.
    const paddedHeight = fish.height + fish.width * 0.16;
    const baseScale = Math.min(
        fitFishWidth(fish, targetWidth, horizontal, vertical) / fish.width,
        (cellHeight - 2) / paddedHeight
    );
    const halfWidth = (fish.width * baseScale) / 2 + 5;
    const halfHeight = (fish.height * baseScale) / 2 + (fish.width * baseScale) * 0.08;
    const minX = left + halfWidth;
    const maxX = left + cellWidth - halfWidth;
    const minY = laneTop + halfHeight;
    const maxY = laneTop + cellHeight - halfHeight;
    return { baseScale, minX, maxX, minY, maxY };
}
