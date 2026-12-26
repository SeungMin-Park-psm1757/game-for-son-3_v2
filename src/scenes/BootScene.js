import { artFiles, artUrl } from '../utils/PaintedArt.js?v=freeplay2';

export default class BootScene extends Phaser.Scene {
    constructor() {
        super('BootScene');
    }

    preload() {
        const retried = new Set();
        this.load.on('loaderror', file => {
            if (file.type !== 'image' || retried.has(file.key)) {
                console.error('Asset failed to load:', file.key);
                return;
            }
            retried.add(file.key);
            this.load.image(file.key, artUrl(file.key) + '?retry=1');
        });
        for (const key of Object.keys(artFiles)) this.load.image(key, artUrl(key));
        this.load.audio('bgm', 'assets/audio/back.mp3');
    }

    create() {
        for (const key of Object.keys(artFiles)) {
            if (!this.textures.exists(key)) {
                const retry = document.createElement('button');
                retry.className = 'persistent-btn';
                retry.textContent = '그림을 불러오지 못했어요. 다시 열기';
                retry.onclick = () => window.location.reload();
                this.game.canvas.replaceWith(retry);
                return;
            }
            this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR);
        }
        this.scene.start('IntroScene');
    }
}
