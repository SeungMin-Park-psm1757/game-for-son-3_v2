import MaldivesScene from './scenes/MaldivesScene.js?v=freeplay2';
import BootScene from './scenes/BootScene.js?v=freeplay2';
import IntroScene from './scenes/IntroScene.js?v=voyage1';
import GameScene from './scenes/GameScene.js?v=freeplay2';
import StoryScene from './scenes/StoryScene.js';
import EndingScene from './scenes/EndingScene.js?v=voyage1';
import AquariumScene from './scenes/AquariumScene.js?v=paint1';

const config = {
    type: Phaser.AUTO,
    pixelArt: false,
    render: {
        antialias: true,
        pixelArt: false,
        preserveDrawingBuffer: true
    },
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_HORIZONTALLY,
        autoRound: true,
        parent: 'game-container',
        width: 720,
        height: 1280
    },
    physics: {
        default: 'arcade',
        arcade: {
            debug: false
        }
    },
    scene: [BootScene, IntroScene, GameScene, StoryScene, EndingScene, AquariumScene, MaldivesScene]
};

// 디바운스/에러 방지를 위한 윈도우 에러 캡처 (게임 진행 방해 최소화)
window.addEventListener('error', (e) => {
    console.warn("Error Handled to prevent freeze:", e.message);
});

import PlayerModel from './models/PlayerModel.js?v=freeplay2';
import { FISH_TYPES } from './models/FishData.js';
import UIManager from './utils/UIManager.js?v=freeplay2';
import SoundManager from './utils/SoundManager.js';

// 글로벌 모델 및 매니저 초기화
const playerModel = new PlayerModel();
const soundManager = new SoundManager();
const uiManager = new UIManager(playerModel);

// 화면에 항상 띄워둘 UI (골드, 상점 버튼) 초기화
uiManager.initPersistentUI();

// 외부 모듈에서 접근 가능하도록 window 객체에 임시 할당 (Phaser 씬 내부에서 꺼내쓰기 위함)
window.gameManagers = { playerModel, uiManager, soundManager };

const game = new Phaser.Game(config);

// Leaving a tall water scene during a phone resize can restore the previous canvas width.
window.addEventListener('resize', () => requestAnimationFrame(() => {
    const parent = game.canvas?.parentElement;
    if (!parent) return;
    const expected = Math.min(parent.clientWidth, parent.clientHeight * game.scale.width / game.scale.height);
    if (Math.abs(game.canvas.getBoundingClientRect().width - expected) > 1) {
        game.scale.setGameSize(game.scale.width, game.scale.height);
    }
}));

// UIManager에서 씬 전환을 위해 Phaser 게임 인스턴스 참조를 글로벌에 저장
window.gameManagers._phaserGame = game;

// --- 치트기: c -> h -> 4 순차 입력 시 모든 물고기 8마리 획득 ---
let cheatSequence = "";
window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'c' || key === 'h' || key === '4') {
        cheatSequence += key;
        // 시퀀스 검증 (ch4 인지 확인)
        if (cheatSequence === "ch4") {
            const fishIds = FISH_TYPES.map(f => f.id);
            playerModel.cheatSetAllFish(fishIds, 16);
            alert("치트 활성화: 모든 물고기 16마리씩 획득!");
            cheatSequence = "";
        } else if (!"ch4".startsWith(cheatSequence)) {
            // "ch4"의 시작부분이 아니면 초기화
            cheatSequence = key === 'c' ? 'c' : "";
        }
    } else {
        cheatSequence = "";
    }
});
