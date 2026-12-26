import { fitWaterScene, fitFishWidth, frameFishingWater } from '../utils/WaterScene.js?v=tide1';
import { discoveryPool, tideProgress, tideBonus } from '../data/Tide.js?v=tide1';
import { holdRate } from '../utils/FamilyPlay.js';
import { getRandomFish, FISH_TYPES } from '../models/FishData.js?v=tide1';
import { voyagePool, voyageZoneName, voyageCollected, stories as voyageStories } from '../data/MaldivesData.js?v=tide1';
import { BOSS_STORIES, FIRST_CATCH_STORIES } from '../models/StoryData.js?v=tide1';
import { getCurrentWeeklyEvent, isWeekendEventDay, isWeeklyEventRegion } from '../data/WeeklyEventData.js';
import { SPECIAL_BAIT_BY_ID } from '../data/LateGameContentData.js';
import { getFishSizeTier, getFishDisplayWidth } from '../utils/FishPresentation.js?v=tide1';
import { getFishBehavior, makeAmbientMotion, advanceAmbientFish } from '../utils/FishBehavior.js?v=tide1';
import { getEventFishTheme } from '../utils/EventFishVisual.js';

const CATCH_BALANCE = {
    gradeDrain: { N: 15, R: 30, SR: 58, SSR: 88 },
    regionDrainBonus: { 1: 0, 2: 0, 3: 6, 4: 22 },
    reelDrainReduction: 1.6,
    minDrain: 5,
    tapGainMultiplier: 0.34,
    maxRequiredTaps: { N: 3.8, R: 4.8, SR: 5.9, SSR: 6.7, boss: 6.9 },
    bossDrainMultiplier: { normal: 1.08, returning: 1.1, empowered: 1.16, event: 1.12 },
    lowGaugeDrainMultiplier: 0.86,
    fatigueDrainMultiplier: 0.82,
    longFightTapMultiplier: 1.1,
    failAssistDrainMultiplier: 0.9,
    targetSeconds: { N: 2.2, R: 3.2, SR: 5.3, SSR: 7.5, boss: 10.0 },
    expectedTapRate: { N: 3.0, R: 3.5, SR: 4.0, SSR: 4.6, boss: 4.8 },
    minimumTaps: { N: 4, R: 6, SR: 9, SSR: 14, boss: 18 }
};

export default class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        // 寃뚯엫 ?곹깭 愿由?
        this.gameState = 'IDLE'; // IDLE, APPROACH, BITE, CATCH, REWARD
        this.catchGauge = 0;
        this.catchMax = 100;
        this.fish = null;
        this.lure = null;
        this.character = null;
        this.fishingLine = null;
        this.uiElements = {};

        // ?붾컮?댁떛????꾩뒪?ы봽
        this.lastActionTime = 0;

        // 吏??梨뺥꽣) ?뺣낫 (湲곕낯媛? 1)
        this.region = 1;

        // --- 援ъ젣 ?쒖뒪??(Fever Time) ---
        this.consecutiveFails = 0;
        this.isFeverTime = false;
        this.feverTimeRemaining = 0;

        // --- ?ㅽ뵆?쇱씤 臾쇰━ + 以??먯뀡/?딄? ---
        this.lineTension = 0; // 0~1 踰붿쐞

        // --- 罹먯뒪???ㅽ궗??---
        this.castingBonus = 1; // 0=鍮쀫굹媛? 1=蹂댄넻, 2=醫뗭쓬, 3=?꾨꼍
        this.targetRingX = 0;
        this.targetRingY = 0;

        // --- 3醫?誘몃땲寃뚯엫 ---
        this.miniGameType = 'mash'; // 'mash', 'timing', 'draw'
        this.timingBarX = 0;
        this.timingBarDir = 1;
        this.timingGreenStart = 0;
        this.timingGreenEnd = 0;
        this.timingHits = 0;
        this.timingRequired = 4;
        this.drawPath = [];
        this.drawUserPath = [];
        this.isDrawing = false;

        // --- 肄ㅻ낫 ?쒖뒪??---
        this.comboCount = 0;
        this.bossVariant = 'normal';
        this.treasureIslandBuff = null;
        this.activeCatchBuff = null;
        this.activeBait = null;
        this.weeklyEvent = null;
        this.isWeeklyEventActive = false;
        this.isWeekendEvent = false;
        this.dayPhase = 'day';
        this.panoramaDecor = [];
        this.weeklyEventFx = [];
        this.eventBannerText = null;
        this.eventOverlay = null;
        this.lastEventEncounterId = null;

        // --- 蹂댁뒪 ?댁쥌 ---
        this.isBossFight = false;
        this.bossTimeLimit = 0;
        this.bossTimer = 0;
        this.regionFishCount = 0; // ?꾩옱 吏???싳떆 ?잛닔
    }

    init(data) {
        this.tide = null;
        this.maldivesZone = voyagePool(data?.maldivesZone).length ? data.maldivesZone : null;
        this.region = this.maldivesZone ? voyagePool(this.maldivesZone)[0].region : ((data && data.region) ? data.region : 1);

        // ???ъ떆?????곹깭 ?꾩쟾 珥덇린??
        this.gameState = 'IDLE';
        this.catchGauge = 0;
        this.catchMax = 100;
        this.fish = null;
        this.lure = null;
        this.character = null;
        this.fishingLine = null;
        this.uiElements = {};
        this.lastActionTime = 0;
        this.consecutiveFails = 0;
        this.isFeverTime = false;
        this.feverTimeRemaining = 0;
        this.lineTension = 0;
        this.wanderingFishes = [];
        this.castingBonus = 1;
        this.miniGameType = 'mash';
        this.timingBarX = 0;
        this.timingHits = 0;
        this.drawPath = [];
        this.drawUserPath = [];
        this.isDrawing = false;
        this.bossVariant = 'normal';
        this.treasureIslandBuff = null;
        this.activeCatchBuff = null;
        this.activeBait = null;
        this.weeklyEvent = null;
        this.isWeeklyEventActive = false;
        this.isWeekendEvent = false;
        this.dayPhase = 'day';
        this.panoramaDecor = [];
        this.weeklyEventFx = [];
        this.eventBannerText = null;
        this.eventOverlay = null;
        this.lastEventEncounterId = null;

        this.isBossFight = false;
        this.bossTimeLimit = 0;
        this.bossTimer = 0;
        this.regionFishCount = 0;
        this.fishingRoundId = 0;
        this.roundTimers = [];
        this.activeCatchConfig = null;
        this.catchAssist = null;
        this.currentCatchSprite = null;
    }

    create() {
        if (this.maldivesZone && window.gameManagers.playerModel.maldives.stage !== 'ticket') {
            this.scene.start('IntroScene'); return;
        }
        fitWaterScene(this);
        // --- 0. ?꾩뿭 ?곗씠??珥덇린??(?먮윭 諛⑹??? ---
        if (!window.gameManagers.fishData) {
            window.gameManagers.fishData = {
                region1: FISH_TYPES.filter(f => f.region === 1),
                region2: FISH_TYPES.filter(f => f.region === 2),
                region3: FISH_TYPES.filter(f => f.region === 3),
                region4: FISH_TYPES.filter(f => f.region === 4)
            };
        }

        // --- 1. 諛곌꼍 諛??붾㈃ ?뗭뾽 ---
        const width = this.scale.width;
        const height = this.scale.height;
        this.setupWeeklyEventState();

        // 諛곌꼍 ?대?吏 (?붾㈃ 苑?李④쾶)
        let bgKey = 'bg_coast';
        if (this.region === 1) bgKey = 'bg_freshwater';
        else if (this.region === 3) bgKey = 'bg_sea';
        else if (this.region === 4) bgKey = 'bg_treasure_island';

        if (this.maldivesZone) bgKey = 'voyage_' + this.maldivesZone;
        this.bg = this.add.image(width / 2, height / 2, bgKey);
        this.waterlineY = frameFishingWater(this, this.bg);
        this.bg.setInteractive(); // 諛곌꼍 ?대┃?쇰줈 ?싳떆 ?쒖옉
        this.water = this.bg; // 湲곗〈 肄붾뱶 ?명솚???꾪빐 water 蹂?섏뿉 ?좊떦

        if (this.region !== 4 && !this.maldivesZone) this.applyWaterLighting(width, height);
        this.createWeeklyEventAtmosphere(width, height);

        // 臾쇨퀬湲??뚯븘?ㅻ땲???ㅻ（???앹꽦

        // ?곹깭李?UI (?꾩떆)
        const regionNames = { 1: "민물", 2: "연안", 3: "먼 바다", 4: "보물섬" };
        const place = this.maldivesZone ? voyageZoneName(this.maldivesZone) : regionNames[this.region];
        this.uiElements.instruction = this.add.text(width / 2, height * 0.88, `${place} · 물속 동그라미를 눌러 봐!`, {
            fontSize: '28px', fontFamily: 'Arial', color: '#FFFFFF', stroke: '#000000', strokeThickness: 4,
            align: 'center', wordWrap: { width: width * 0.9 }
        }).setOrigin(0.5).setBackgroundColor('#10213bbf').setPadding(14, 6).setDepth(20);
        // ?꾩옱 梨뺥꽣 紐⑺몴 ?쒖떆 UI
        this.updateGoalText();
        this.uiElements.goalText.setOrigin(1, 0.5).setPosition(width - 14, this.maldivesZone ? height - 56 : 47)
            .setFontSize(23).setWordWrapWidth(width - (this.maldivesZone ? 266 : 210))
            .setAlign('right').setDepth(20);
        this.createWeeklyEventBanner(width);

        // 吏??퀎 UI 諛?罹먮┃???꾩튂 ?ㅼ젙 (罹먮┃?곌? ?꾩뿉 ?덉쑝硫?UI???꾨옒濡?
        const feverY = height * 0.77;
        const gaugeY = height * 0.82;
        const tensionY = height * 0.79;
        const tensionWarnY = height * 0.75;

        // ?쇰쾭 ????띿뒪??
        this.uiElements.feverText = this.add.text(width / 2, feverY, '?뵦 FEVER TIME! ?뵦', {
            fontSize: '40px', fontFamily: 'Arial', color: '#FF4500',
            stroke: '#FFD700', strokeThickness: 6
        }).setOrigin(0.5).setDepth(20).setVisible(false);

        // 蹂댁뒪 ??대㉧ ?띿뒪??
        this.uiElements.bossTimerText = this.add.text(width / 2, gaugeY - 40, '보스 남은 시간: 15초', {
            fontSize: '24px', fontFamily: 'Arial', color: '#FF0000',
            stroke: '#FFFFFF', strokeThickness: 4, fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(20).setVisible(false);

        // ?고? 寃뚯씠吏諛?(諛곌꼍, 寃뚯씠吏)
        const gaugeWidth = Math.min(400, Math.round(width * 0.88));
        this.gaugeWidth = gaugeWidth;
        this.uiElements.gaugeBg = this.add.rectangle(width / 2, gaugeY, gaugeWidth, 40, 0x112e39).setStrokeStyle(5, 0xe6bf79).setDepth(10).setVisible(false);
        this.uiElements.gaugeBar = this.add.rectangle(width / 2 - gaugeWidth / 2, gaugeY, 0, 40, 0x00FF00).setOrigin(0, 0.5).setDepth(11).setVisible(false);

        // --- 以??먯뀡 寃쎄퀬 諛?---
        this.uiElements.tensionBg = this.add.rectangle(width / 2, tensionY, gaugeWidth, 16, 0x333333).setDepth(10).setVisible(false);
        this.uiElements.tensionBar = this.add.rectangle(width / 2 - gaugeWidth / 2, tensionY, 0, 16, 0xff4444).setOrigin(0, 0.5).setDepth(11).setVisible(false);
        this.uiElements.tensionWarn = this.add.text(width / 2, tensionWarnY, '', {
            fontSize: '20px', fontFamily: 'Arial', color: '#FF0000', stroke: '#000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(12).setVisible(false);

        // --- 肄ㅻ낫 移댁슫??---
        this.uiElements.comboText = this.add.text(width - 20, height * 0.12, '', {
            fontSize: '24px', fontFamily: 'Arial', color: '#FF4500', stroke: '#000', strokeThickness: 4, fontStyle: 'bold'
        }).setOrigin(1, 0.5).setDepth(20).setVisible(false);

        // 罹먮┃???뚮뜑留?
        const fishingSpot = this.getFishingSpotLayout(width);
        const platform = this.createFishingSpotPlatform(fishingSpot).sprite;
        const charTexture = this.getCharacterTextureKey();
        this.character = this.add.image(fishingSpot.x, fishingSpot.charY, charTexture).setDepth(3);

        this.fitAngler();
        const top = platform.getBounds().bottom + 12;
        const bottom = this.uiElements.feverText.getBounds().top - 16;
        this.openWater = { top, bottom, height: bottom - top, width: width - 48 };
        this.createWanderingFishes();

        this.fishingLine = this.add.graphics();
        this.fishingLine.setDepth(2.8);

        // 李?(Lure) ?ㅽ봽?쇱씠??- 珥덇린 ?④?
        this.lure = this.add.image(0, 0, 'lure').setVisible(false).setDepth(2);
        const targetLureSize = 24;
        this.lure.setScale(targetLureSize / this.lure.width);

        // 臾쇨퀬湲?(Fish) ?ㅽ봽?쇱씠??- 珥덇린 ?④?
        this.fish = this.add.image(0, 0, 'fish_pirami').setVisible(false).setDepth(1);

        // ???먮굦???띿뒪??(?낆쭏??
        this.uiElements.exclamation = this.add.text(0, 0, '!', {
            fontSize: '120px', fontFamily: 'Arial', color: '#FFFF00', stroke: '#FF0000', strokeThickness: 10
        }).setOrigin(0.5).setVisible(false).setDepth(5);

        // --- 罹먯뒪???ㅽ궗?? 2~3媛쒖쓽 ?ㅼ븰??怨쇰뀅 ---
        this.targetRings = []; // 怨쇰뀅?ㅼ쓣 ??ν븷 諛곗뿴
        this.repositionTargetRing();

        // ?ㅻ줈 媛湲?踰꾪듉 (?꾩튂 ?섑뼢 議곗젙: 24, 80 - 紐⑤컮???몄튂 ?뚰뵾)
        const backBtnFontSize = width < 360 ? '24px' : '28px';
        const backBtn = this.add.text(24, this.maldivesZone ? height - 108 : 8, this.maldivesZone ? '← 몰디브 지도' : '← 집으로', {
            fontSize: backBtnFontSize,
            fontFamily: 'Arial', color: '#FFFFFF',
            stroke: '#000000', strokeThickness: 4,
            backgroundColor: '#222222',
            padding: { x: 14, y: 30 }
        }).setDepth(30).setInteractive({ useHandCursor: true });

        backBtn.on('pointerover', () => backBtn.setBackgroundColor('#666666'));
        backBtn.on('pointerout', () => backBtn.setBackgroundColor('#444444'));

        backBtn.on('pointerdown', () => {
            window.gameManagers.soundManager.playCoin();
            this.cleanupFishingRound({ advanceRound: true, resetCurrentFish: true });
            this.tweens.killAll();
            this.scene.start(this.maldivesZone ? 'MaldivesScene' : 'IntroScene');
        });

        // --- 2. ?낅젰 ?대깽???몃뱾??(?고?, ?쒕옒洹? ????? ---
        this.input.on('pointerdown', (pointer) => {
            if (backBtn.getBounds().contains(pointer.x, pointer.y)) return;
            const now = this.time.now;
            if (this.gameState === 'CATCH') {
                if (now - this.lastActionTime < 50) return;
            } else {
                if (now - this.lastActionTime < 200) return;
            }
            this.lastActionTime = now;
            this.handlePointerDown(pointer);
        });

        this.input.on('pointermove', (pointer) => {
            this.handlePointerMove(pointer);
        });

        this.input.on('pointerup', (pointer) => {
            this.handlePointerUp(pointer);
        });

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.cleanupFishingRound({ advanceRound: true, resetCurrentFish: true });
        });
        this.events.once(Phaser.Scenes.Events.DESTROY, () => {
            this.cleanupFishingRound({ advanceRound: true, resetCurrentFish: true });
        });

        console.log("GameScene Initialized with Core Loops");
    }

    isCurrentRound(roundId) {
        return roundId === this.fishingRoundId;
    }

    trackRoundTimer(timer) {
        if (timer) this.roundTimers.push(timer);
        return timer;
    }

    scheduleRoundDelay(delay, callback) {
        const roundId = this.fishingRoundId;
        return this.trackRoundTimer(this.time.delayedCall(delay, () => {
            if (!this.isCurrentRound(roundId)) return;
            callback();
        }));
    }

    clearRoundTimers() {
        if (!this.roundTimers) {
            this.roundTimers = [];
            return;
        }

        this.roundTimers.forEach((timer) => {
            if (timer && !timer.hasDispatched) {
                timer.remove(false);
            }
        });
        this.roundTimers = [];
    }

    safeDestroy(gameObject) {
        if (gameObject && gameObject.active && typeof gameObject.destroy === 'function') {
            gameObject.destroy();
        }
    }

    cleanupFishingRound(options = {}) {
        const {
            advanceRound = false,
            resetCurrentFish = false,
            clearTimers = true,
            preserveState = false
        } = options;

        if (advanceRound) {
            this.fishingRoundId = (this.fishingRoundId || 0) + 1;
        }
        if (clearTimers) this.clearRoundTimers();

        const roundTargets = [
            this.lure,
            this.fish,
            this.uiElements?.exclamation,
            this.uiElements?.feverText,
            this.uiElements?.comboText,
            this.uiElements?.bossTimerText,
            this.uiElements?.tensionWarn
        ].filter(Boolean);
        roundTargets.forEach((target) => this.tweens.killTweensOf(target));

        if (this.lure) this.lure.setVisible(false);
        if (this.fish) this.fish.setVisible(false);
        if (this.uiElements?.exclamation) this.uiElements.exclamation.setVisible(false);
        if (this.uiElements?.bossTimerText) this.uiElements.bossTimerText.setVisible(false);
        if (this.uiElements?.comboText) this.uiElements.comboText.setVisible(false);
        if (this.uiElements?.tensionWarn) {
            this.uiElements.tensionWarn.setVisible(false);
            this.uiElements.tensionWarn.setText('');
        }

        ['gaugeBg', 'gaugeBar', 'tensionBg', 'tensionBar'].forEach((key) => {
            if (this.uiElements?.[key]) this.uiElements[key].setVisible(false);
        });

        this.clearDrawGuides(true);
        this.clearApproachFishes();
        this.clearApproachPreview();
        if (this.fishingLine) this.fishingLine.clear();
        this.safeDestroy(this.currentCatchSprite);
        this.currentCatchSprite = null;

        this.lineTension = 0;
        this.isCharging = false;
        this.chargeTimer = 0;
        this.activeCatchConfig = null;
        this.catchAssist = null;
        this.activeCatchBuff = null;

        if (resetCurrentFish) this.currentFish = null;
        if (!preserveState) this.gameState = 'IDLE';
    }

    setupWeeklyEventState() {
        const now = new Date();
        const hour = now.getHours();
        this.dayPhase = hour >= 19 || hour < 6 ? 'night' : (hour >= 16 ? 'sunset' : 'day');
        this.weeklyEvent = getCurrentWeeklyEvent(now);
        this.isWeeklyEventActive = !this.maldivesZone && isWeeklyEventRegion(this.weeklyEvent, this.region);
        this.isWeekendEvent = this.isWeeklyEventActive && isWeekendEventDay(now);
    }

    pickFish(luck, region, cast, combo, multiplier, options = {}, encounter = false) {
        if (this.maldivesZone && encounter) {
            const state = window.gameManagers.playerModel.maldives;
            const event = this.tide.event;
            const boost = event?.id === 'beacon' ? 3 : 1;
            return getRandomFish(luck, region, cast, combo, multiplier * boost,
                { ...options, avoidSpecialItems: true, fishPool: discoveryPool(state, this.maldivesZone, event) });
        }
        return getRandomFish(luck, region, cast, combo, multiplier,
            this.maldivesZone ? { ...options, avoidSpecialItems: true, fishPool: voyagePool(this.maldivesZone) } : options);
    }

    getFishTextureKey(fishData) {
        return fishData?.textureKey || fishData?.id || 'fish_pirami';
    }

    applyFishVisual(sprite, fishData, scale = null, context = 'water') {
        if (!sprite || !fishData) return sprite;

        sprite.setTexture(this.getFishTextureKey(fishData));
        sprite.clearTint();

        if (scale !== null) {
            // The argument is a logical display width, not a source-image scale.
            const { width, height: waterHeight } = this.openWater;
            const limit = context === 'reward' ? [width * 0.56, waterHeight * 0.52]
                : context === 'approach' ? [width * 0.33, waterHeight * 0.26]
                : [width * 0.28, waterHeight * 0.21];
            sprite.setScale(fitFishWidth(sprite, scale, ...limit) / sprite.width);
        }

        if (fishData.id === 'fish_moon_carp') {
            sprite.setTint(0xe9f3ff, 0xd9e8ff, 0xb8d8ff, 0x9fc5ff);
        } else if (fishData.id === 'fish_storm_tuna') {
            sprite.setTint(0x8fd8ff, 0x5ab8ff, 0x2e6ca1, 0x4b93cf);
        }

        return sprite;
    }

    applyWaterLighting(width, height) {
        const dayTone = this.dayPhase === 'night'
            ? this.add.rectangle(width / 2, height / 2, width, height, 0x0e2348, 0.18).setDepth(0.28)
            : (this.dayPhase === 'sunset'
                ? this.add.rectangle(width / 2, height / 2, width, height, 0xffcb87, 0.12).setDepth(0.28)
                : null);
        if (dayTone) {
            this.panoramaDecor.push(dayTone);
        }


    }

    createWeeklyEventAtmosphere(width, height) {
        if (!this.isWeeklyEventActive) return;

        this.eventOverlay = this.add.rectangle(
            width / 2,
            height / 2,
            width,
            height,
            this.weeklyEvent.overlayTone,
            this.isWeekendEvent ? 0.12 : 0.08
        ).setDepth(0.32);

        if (this.weeklyEvent.id === 'event_weekly_moon') {
            for (let i = 0; i < 6; i += 1) {
                const glint = this.add.circle(
                    Phaser.Math.Between(40, width - 40),
                    Phaser.Math.Between(Math.round(height * 0.12), Math.round(height * 0.72)),
                    Phaser.Math.Between(3, 6),
                    0xf5fbff,
                    0.6
                ).setDepth(0.34);
                glint.baseAlpha = Phaser.Math.FloatBetween(0.24, 0.7);
                glint.pulseSpeed = Phaser.Math.FloatBetween(0.0016, 0.0032);
                glint.phase = Phaser.Math.FloatBetween(0, Math.PI * 2);
                this.weeklyEventFx.push(glint);
            }
        } else if (this.weeklyEvent.id === 'event_weekly_storm') {
            for (let i = 0; i < 12; i += 1) {
                const rain = this.add.rectangle(
                    Phaser.Math.Between(24, width - 24),
                    Phaser.Math.Between(-height * 0.2, height),
                    4,
                    Phaser.Math.Between(24, 34),
                    0xc4ecff,
                    0.34
                ).setAngle(20).setDepth(0.34);
                rain.fallSpeed = Phaser.Math.Between(340, 520);
                rain.drift = Phaser.Math.Between(-8, 8);
                this.weeklyEventFx.push(rain);
            }
        }
    }

    createWeeklyEventBanner(width) {
        if (!this.isWeeklyEventActive) return;

        const extraLine = this.isWeekendEvent ? ` · ${this.weeklyEvent.weekendBossLabel} 주의` : '';
        const isPhone = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 500px)').matches;
        const eventY = this.scale.height * 0.975;
        this.eventBannerText = this.add.text(width - 20, eventY, `${this.weeklyEvent.banner}${extraLine}`, {
            fontSize: '18px',
            fontFamily: 'Arial',
            fontStyle: 'bold',
            color: this.weeklyEvent.accentColor,
            stroke: '#12253b',
            strokeThickness: 5,
            align: 'right'
        }).setOrigin(1, 0.5).setDepth(24);

        // On a phone the persistent bottom badge is sufficient; the large entrance
        // notice overlaps the chapter goal and instruction at the top of the canvas.
        if (!isPhone) this.showFloatingNotice(
            `${this.weeklyEvent.banner}\n${this.isWeekendEvent ? `${this.weeklyEvent.weekendBossLabel}가 깨어날지도 몰라!` : this.weeklyEvent.description}`,
            this.weeklyEvent.accentColor,
            0.8,
            '22px'
        );
    }

    updateWeeklyEventAtmosphere(time, delta) {
        if (!this.isWeeklyEventActive || this.weeklyEventFx.length === 0) return;

        if (this.eventBannerText) {
            this.eventBannerText.y = this.scale.height * 0.975 + Math.sin(time * 0.0024) * 4;
        }

        if (this.weeklyEvent.id === 'event_weekly_moon') {
            this.weeklyEventFx.forEach((glint) => {
                glint.alpha = glint.baseAlpha + Math.sin((time * glint.pulseSpeed) + glint.phase) * 0.18;
            });
            return;
        }

        this.weeklyEventFx.forEach((rain) => {
            rain.y += rain.fallSpeed * (delta / 1000);
            rain.x += rain.drift * (delta / 1000);
            if (rain.y > this.scale.height + 24) {
                rain.y = Phaser.Math.Between(-140, -20);
                rain.x = Phaser.Math.Between(24, this.scale.width - 24);
            }
        });
    }

    maybeSelectWeeklyEventFish(fishData) {
        if (!this.isWeeklyEventActive || !this.weeklyEvent?.eventFishId) {
            return fishData;
        }

        const eventFish = FISH_TYPES.find((fish) => fish.id === this.weeklyEvent.eventFishId);
        if (!eventFish) return fishData;

        let chance = this.isWeekendEvent ? 0.2 : 0.13;
        if (this.castingBonus === 3) chance += 0.08;
        else if (this.castingBonus === 2) chance += 0.04;
        chance += Math.min(0.08, (window.gameManagers.playerModel.comboCount || 0) * 0.01);

        return Math.random() < chance ? eventFish : fishData;
    }

    announceWeeklyEventEncounter(fishData, isWeekendBoss = false) {
        if ((!fishData?.eventOnly && !isWeekendBoss) || !this.weeklyEvent) return;

        const eventCardId = isWeekendBoss ? 'event_weekend_boss' : this.weeklyEvent.id;
        if (eventCardId) {
            window.gameManagers.playerModel.registerEventCard(eventCardId);
        }

        const encounterId = `${eventCardId || fishData.id}:${isWeekendBoss ? 'boss' : 'fish'}`;
        if (this.lastEventEncounterId === encounterId) return;
        this.lastEventEncounterId = encounterId;

        const warningText = isWeekendBoss
            ? `${this.weeklyEvent.weekendBossLabel} 등장!\n${this.weeklyEvent.warning}`
            : `${this.weeklyEvent.warning}\n희귀한 ${fishData.name}다!`;
        this.uiElements.instruction.setText(warningText);
        this.showFloatingNotice(warningText, this.weeklyEvent.accentColor, 0.24, '22px');
        this.cameras.main.flash(400, 220, 240, 255);
    }

    getCharacterTextureKey() {
        const rodPower = window.gameManagers.playerModel.stats.rodPower;
        return `char_lv${1 + 5 * Math.floor((rodPower - 1) / 5)}`;
    }

    fitAngler() {
        const key = this.getCharacterTextureKey();
        this.character.setTexture(key);
        const scale = 164 / this.character.height;
        this.character.setScale(scale).setData('baseScale', scale);
        return scale;
    }

    rodTip() {
        const angler = this.character;
        const reach = angler.texture.key === 'char_lv16' ? 0.35 : 0.43;
        return { x: angler.x + angler.displayWidth * reach, y: angler.y - angler.displayHeight * 0.3 };
    }

    updateCharacterTexture() {
        if (this.character) {
            const baseScale = this.fitAngler();
            this.tweens.add({
                targets: this.character,
                scale: { from: baseScale * 0.86, to: baseScale },
                duration: 300,
                ease: 'Bounce.easeOut'
            });

            // 鍮쏅굹???④낵 ?뚰떚??
            const particles = this.add.particles(0, 0, 'dummy', {
                x: this.character.x,
                y: this.character.y - 20,
                speed: { min: -100, max: 100 },
                angle: { min: 0, max: 360 },
                scale: { start: 1, end: 0 },
                lifespan: 800,
                blendMode: 'ADD',
                tint: 0xFFD700
            });

            // ?뚰떚???띿뒪泥?(?섏? ??
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0xffffff);
            g.fillCircle(4, 4, 4);
            g.generateTexture('charUpgradeParticle', 8, 8);
            particles.setTexture('charUpgradeParticle');

            particles.explode(20);
            this.time.delayedCall(1000, () => particles.destroy());
        }
    }

    getFishingSpotLayout(width) {
        const layouts = {
            1: { width: 174, height: 48, type: 'dock' },
            2: { width: 188, height: 54, type: 'sandbar' },
            3: { width: 178, height: 54, type: 'boat' },
            4: { width: 240, height: 96, type: 'pier' }
        };
        const x = width * ({ M: 0.62, R: 0.27, O: 0.55 }[this.maldivesZone] ?? 0.5);
        return { ...layouts[this.region], x, charY: this.waterlineY - 77, platformY: this.waterlineY };
    }

    createFishingSpotPlatform(layout) {
        const shadow = this.add.ellipse(
            layout.x,
            layout.platformY + (layout.height * 0.2),
            layout.width * 0.84,
            layout.height * 0.34,
            0x071520,
            0.26
        ).setDepth(2.15);
        const sprite = this.add.image(layout.x, layout.platformY, 'platform_' + layout.type);
        sprite.setScale((layout.type === 'pier' ? 240 : 224) / sprite.width);
        sprite.setDepth(2.24);
        return { shadow, sprite };
    }

    showFloatingNotice(message, color = '#FFD700', yRatio = 0.3, fontSize = '28px') {
        const notice = this.add.text(this.scale.width / 2, this.scale.height * yRatio, message, {
            fontSize,
            fontFamily: 'Arial',
            color,
            stroke: '#000000',
            strokeThickness: 5,
            align: 'center'
        }).setOrigin(0.5).setDepth(120);

        if (this.maldivesZone) notice.setWordWrapWidth(this.scale.width * .9);
        this.tweens.add({
            targets: notice,
            delay: this.maldivesZone ? 1200 : 0,
            y: notice.y - 50,
            alpha: 0,
            duration: 1400,
            ease: 'Power2',
            onComplete: () => notice.destroy()
        });
    }

    showDailyMissionFeedback(results = []) {
        const completed = results.flatMap((result) => result?.newlyCompleted || []);
        if (completed.length === 0) return;

        const firstMission = completed[0];
        const suffix = completed.length > 1 ? ` 외 ${completed.length - 1}개` : '';
        this.showFloatingNotice(`오늘 미션 완료!\n${firstMission.title}${suffix}`, '#bdf7ff', 0.24, '22px');
    }

    getBossEncounterData(playerModel) {
        const clearedBefore = !!playerModel.bossDefeated[this.region];
        const defeatedCount = playerModel.bossDefeatedCount[this.region] || 0;

        if (this.isWeeklyEventActive && this.isWeekendEvent && this.regionFishCount >= 6) {
            const eventFish = FISH_TYPES.find((fish) => fish.id === this.weeklyEvent?.eventFishId);
            if (eventFish) {
                const chance = !clearedBefore ? 0.18 : 0.12;
                if (Math.random() < chance) {
                    return { variant: 'event', fish: eventFish };
                }
            }
        }

        let variant = null;
        if (!clearedBefore && this.regionFishCount >= 5 && Math.random() < 0.1) {
            variant = 'first';
        } else if (clearedBefore && this.regionFishCount >= 8 && Math.random() < 0.06) {
            variant = defeatedCount >= 3 && Math.random() < 0.35 ? 'empowered' : 'returning';
        }

        if (!variant) return null;

        const regionList = FISH_TYPES.filter(f => f.region === this.region && !f.eventOnly);
        const ssrFishes = regionList.filter(f => f.grade === 'SSR');
        const bossIndex = ssrFishes.length > 0 ? (defeatedCount % ssrFishes.length) : Math.max(0, regionList.length - 1);
        const fish = ssrFishes.length > 0 ? ssrFishes[bossIndex] : regionList[regionList.length - 1];

        return { variant, fish };
    }

    getForcedBossEncounter(playerModel) {
        const defeatedCount = playerModel.bossDefeatedCount[this.region] || 0;
        const clearedBefore = !!playerModel.bossDefeated[this.region];
        const regionList = FISH_TYPES.filter(f => f.region === this.region && !f.eventOnly);
        const ssrFishes = regionList.filter(f => f.grade === 'SSR');
        const bossIndex = ssrFishes.length > 0 ? (defeatedCount % ssrFishes.length) : Math.max(0, regionList.length - 1);
        const fish = ssrFishes.length > 0 ? ssrFishes[bossIndex] : regionList[regionList.length - 1];
        const variant = !clearedBefore ? 'first' : (defeatedCount >= 3 ? 'empowered' : 'returning');

        return { variant, fish };
    }

    getActiveBaitOptions() {
        const bait = this.activeBait || null;
        if (!bait) return { rareMultiplier: 1, fishOptions: {} };

        return {
            rareMultiplier: bait.rareMultiplier || 1,
            fishOptions: {
                avoidSpecialItems: !!bait.avoidSpecialItems,
                ssrBonusWeight: bait.ssrBonusWeight || 0
            }
        };
    }

    async showCatchBonusQuiz() {
        const uiManager = window.gameManagers.uiManager;

        if (this.region >= 3) {
            const quizChance = this.region === 4 ? 0.60 : 0.50;
            if (Math.random() > quizChance) {
                return null;
            }

            const correct = await uiManager.showSpellingQuiz();
            return {
                correct,
                attempt: 1,
                type: 'spelling'
            };
        }

        const result = await uiManager.showMathQuizSecondChance(this.region);
        return result ? { ...result, type: 'math' } : null;
    }

    getBossConfig() {
        const baseConfigs = {
            first: { catchMultiplier: 2.4, timeLimit: 18, rewardMultiplier: 1.6, startRatio: 0.18 },
            returning: { catchMultiplier: 2.0, timeLimit: 18, rewardMultiplier: 1.45, startRatio: 0.22 },
            empowered: { catchMultiplier: 2.6, timeLimit: 17, rewardMultiplier: 1.8, startRatio: 0.2 },
            event: { catchMultiplier: 2.5, timeLimit: 19, rewardMultiplier: 1.6, startRatio: 0.2 }
        };

        if (this.region >= 3) {
            const lateRegionConfigs = {
                first: { catchMultiplier: 1.75, timeLimit: 17, rewardMultiplier: 1.6, startRatio: 0.22 },
                returning: { catchMultiplier: 1.55, timeLimit: 17, rewardMultiplier: 1.45, startRatio: 0.26 },
                empowered: { catchMultiplier: 1.9, timeLimit: 16, rewardMultiplier: 1.8, startRatio: 0.22 },
                event: { catchMultiplier: 1.8, timeLimit: 18, rewardMultiplier: 1.6, startRatio: 0.24 }
            };

            return lateRegionConfigs[this.bossVariant] || lateRegionConfigs.first;
        }

        return baseConfigs[this.bossVariant] || baseConfigs.first;
    }

    getBossRematchStory() {
        const stories = {
            1: [
                { speaker: '아빠', portrait: 'char_dad', text: '다시 도전해서 결국 해냈구나!\n정우야, 이건 힘보다 마음이 더 강했다는 뜻이란다.' },
                { speaker: '정우', portrait: 'char_jeongwoo', text: '이번엔 포기하지 않고 끝까지 집중했어요! 다시 만나도 이제 무섭지 않아요!' }
            ],
            2: [
                { speaker: '상점 아저씨', portrait: 'char_shopkeeper', text: '허허, 지난번엔 놓쳤어도 이번엔 제대로 붙잡았구나!\n진짜 손맛은 다시 일어설 줄 아는 사람에게 오는 법이지.' },
                { speaker: '정우', portrait: 'char_jeongwoo', text: '네! 한 번 더 도전하니까 더 침착하게 보였어요!' }
            ],
            3: [
                { speaker: '세연', portrait: 'char_seyeon', text: '오빠 진짜 멋있어!\n한 번 졌다고 안 울고 다시 가서 이겨 버리다니 완전 최고야!' },
                { speaker: '정우', portrait: 'char_jeongwoo', text: '헤헤, 이번엔 바다 움직임을 더 잘 읽었지! 다음에도 다시 도전할 수 있어!' }
            ],
            4: [
                { speaker: '엄마', portrait: 'char_mom', text: '정우야, 무서운 보스도 다시 만나서 결국 이겨 냈구나.\n끝까지 해내는 마음이 정말 대견해.' },
                { speaker: '세연', portrait: 'char_seyeon', text: '우리 오빠 최고! 보물섬 보스도 오빠한테는 다시는 못 덤빌걸?' },
                { speaker: '정우', portrait: 'char_jeongwoo', text: '이번엔 정말 차분하게 잡았어요! 다시 와도 꼭 이길 수 있을 것 같아요!' }
            ]
        };
        return stories[this.region] || stories[1];
    }

    getCatchFeelProfile(fish = this.currentFish) {
        if (!fish) {
            return {
                previewText: '잔물결이 살짝 흔들린다...',
                previewColor: 0xbdefff,
                biteText: '왔어! 꾹 눌러 봐.',
                exclamationText: '!',
                biteFlash: [255, 80, 80],
                biteShakeDuration: 220,
                approachCount: 4,
                biterScale: 1.45,
                particleCount: 48,
                successNotice: '좋은 손맛이야!'
            };
        }

        const sizeTier = getFishSizeTier(fish);
        const profile = {
            previewText: '잔물결이 살짝 흔들린다...',
            previewColor: 0xbdefff,
            biteText: '왔어! 꾹 눌러 봐.',
            exclamationText: '!',
            biteFlash: [255, 80, 80],
            biteShakeDuration: 220,
            approachCount: 4,
            biterScale: 1.45,
            particleCount: 48,
            successNotice: '좋은 손맛이야!'
        };

        if (fish.grade === 'R') {
            profile.previewText = '찌 주변을 그림자가 한번 크게 돈다...';
            profile.previewColor = 0x9fd9ff;
            profile.successNotice = '오, 제법 묵직한 손맛이야!';
            profile.particleCount = 56;
        } else if (fish.grade === 'SR') {
            profile.previewText = '물결이 묵직하게 밀려온다... 큰 녀석이 다가온다!';
            profile.previewColor = 0x91f0c6;
            profile.biteText = '왔어! 천천히 꾹 눌러 봐.';
            profile.exclamationText = '!!';
            profile.biteFlash = [110, 255, 180];
            profile.biteShakeDuration = 280;
            profile.approachCount = 5;
            profile.biterScale = 1.65;
            profile.particleCount = 68;
            profile.successNotice = '우와, 손맛이 확 살아난다!';
        } else if (fish.grade === 'SSR') {
            profile.previewText = '깊은 그림자가 찌 아래를 가른다... 엄청난 녀석이다!';
            profile.previewColor = 0xffe58a;
            profile.biteText = '지금이다! 놓치지 마!!';
            profile.exclamationText = '!!!';
            profile.biteFlash = [255, 215, 90];
            profile.biteShakeDuration = 360;
            profile.approachCount = 5;
            profile.biterScale = 1.78;
            profile.particleCount = 84;
            profile.successNotice = '전설급 손맛이 터졌다!';
        }

        if (fish.eventOnly) {
            profile.previewText = fish.id === 'fish_moon_carp'
                ? '달빛 비늘이 잔물결을 스치며 다가온다... 아주 조용한 거물이다!'
                : '먹구름 같은 그림자가 돌진한다... 폭풍 같은 기세다!';
            profile.previewColor = fish.id === 'fish_moon_carp' ? 0xdde8ff : 0xbde6ff;
            profile.biteText = fish.id === 'fish_moon_carp' ? '월광 물고기다! 침착하게 눌러!' : '폭풍 참치다! 놓치지 마!';
            profile.biteFlash = fish.id === 'fish_moon_carp' ? [220, 236, 255] : [150, 220, 255];
            profile.particleCount += 16;
            profile.successNotice = fish.id === 'fish_moon_carp' ? '월광 손맛이 은은하게 터졌다!' : '폭풍 같은 손맛이 몰아쳤다!';
        }

        if (sizeTier === 'giant' || sizeTier === 'large') {
            profile.previewText = fish.grade === 'SSR'
                ? profile.previewText
                : '거대한 그림자가 천천히 다가온다... 묵직한 녀석이야!';
            profile.biterScale += 0.12;
            profile.biteShakeDuration += 80;
            profile.successNotice = fish.grade === 'SSR' ? profile.successNotice : '엄청 묵직한 손맛이야!';
        } else if (sizeTier === 'tiny') {
            profile.previewText = fish.grade === 'SSR'
                ? profile.previewText
                : '작은 잔물결이 톡톡 튄다... 빠른 녀석이 온다!';
            profile.approachCount = Math.max(3, profile.approachCount - 1);
        }

        if (this.isBossFight) {
            profile.previewText = this.bossVariant === 'empowered'
                ? '바다가 크게 뒤집힌다... 강화 보스가 밀고 들어온다!'
                : (this.bossVariant === 'event'
                    ? `${this.weeklyEvent?.weekendBossLabel || '주말 보스'}가 수면을 가른다!`
                    : '파도가 한 번 크게 요동친다... 보스다!');
            profile.previewColor = this.bossVariant === 'event' ? 0xd7f4ff : 0xff9b9b;
            profile.biteText = this.bossVariant === 'event' ? '주말 이벤트 보스다! 끝까지 버텨!' : '보스가 물었다! 끝까지 버텨!';
            profile.exclamationText = '!!!';
            profile.biteFlash = this.bossVariant === 'event' ? [160, 225, 255] : [255, 70, 70];
            profile.biteShakeDuration = 460;
            profile.approachCount = 5;
            profile.biterScale = 1.9;
            profile.particleCount = 96;
            profile.successNotice = this.bossVariant === 'empowered'
                ? '강화 보스를 눌렀다!'
                : (this.bossVariant === 'event' ? '주말 이벤트 보스를 제압했어!' : '보스를 제압했어!');
        }

        if (fish.voyage && fish.photo) {
            profile.previewText = '줄을 걷고 멀리서 지켜보자!';
            profile.biteText = '보인다! 꾹 눌러 관찰해 봐.';
            profile.exclamationText = '◎';
            profile.successNotice = '관찰 성공!';
        }
        return profile;
    }

    clearApproachPreview() {
        if (!this.approachPreview) return;
        this.approachPreview.forEach((item) => {
            if (!item) return;
            this.tweens.killTweensOf(item);
            item.destroy();
        });
        this.approachPreview = [];
    }

    showApproachPreview(lureX, lureY) {
        const feel = this.getCatchFeelProfile(this.currentFish);
        this.clearApproachPreview();
        this.uiElements.instruction.setText(feel.previewText);
        this.approachPreview = [];

        for (let i = 0; i < 3; i++) {
            const ripple = this.add.circle(lureX, lureY, 20 + (i * 16), feel.previewColor, 0)
                .setStrokeStyle(4 - i, feel.previewColor, 0.8 - (i * 0.2))
                .setDepth(3.2);
            this.tweens.add({
                targets: ripple,
                scaleX: { from: 0.8, to: 1.8 + (i * 0.2) },
                scaleY: { from: 0.8, to: 1.8 + (i * 0.2) },
                alpha: { from: 0.85, to: 0 },
                duration: 800 + (i * 120),
                repeat: -1,
                delay: i * 140
            });
            this.approachPreview.push(ripple);
        }
    }

    consumeTreasureIslandBuff() {
        if (!this.treasureIslandBuff) return;

        this.treasureIslandBuff.remaining = Math.max(0, (this.treasureIslandBuff.remaining || 1) - 1);
        if (this.treasureIslandBuff.remaining <= 0) {
            this.treasureIslandBuff = null;
        }
    }


    playAmbientEncounter(lureX, lureY) {
        if (Math.random() >= 0.20) return;
        const notices = {
            1: ['잠자리가 찌에 살짝 앉았어!', '작은 물고기 떼가 찌를 살펴보고 있어!', '잔물결이 번져! 누가 다가올까?'],
            2: ['꽃게가 옆걸음으로 경주 중이야!', '조개껍데기가 반짝였어!', '물고기 그림자가 미끼 주변을 지나갔어!'],
            3: ['돌고래가 배와 나란히 달려!', '먼바다에서 커다란 그림자가 스쳤어!', '물살이 잠시 빨라졌어!'],
            4: ['병 속에 담긴 지도가 떠내려가!', '보물섬 물속에서 작은 빛이 반짝였어!', '신비한 물결이 찌 주위를 감싸네!']
        };
        const list = notices[this.region] || notices[1];
        this.showFloatingNotice(Phaser.Utils.Array.GetRandom(list), '#d5f5ff', 0.79, '21px');
        const ripple = this.add.circle(lureX, lureY, 22, 0xa9edff, 0.12).setDepth(1.5);
        this.tweens.add({ targets: ripple, scale: 2, alpha: 0, duration: 650,
            onComplete: () => ripple.destroy() });
    }

    createWanderingFishes() {
        this.wanderingFishes = [];
        const numFishes = Phaser.Math.Between(4, 7);
        const schoolSpecies = (this.maldivesZone ? voyagePool(this.maldivesZone) : FISH_TYPES.filter(f => f.region === this.region && !f.eventOnly)).filter(f => getFishBehavior(f) === 'school');
        const chosenSchool = schoolSpecies.length ? Phaser.Utils.Array.GetRandom(schoolSpecies) : null;
        for (let i = 0; i < numFishes; i++) {
            const fData = chosenSchool && i < 3 ? chosenSchool : this.pickFish(0, this.region, 1, 0, 1, { avoidSpecialItems: true });
            const x = Phaser.Math.Between(105, this.scale.width - 105);
            const lane = (this.openWater.height - 120) / numFishes;
            const y = this.openWater.top + 60 + lane * (i + Phaser.Math.FloatBetween(0.35, 0.65));
            const fish = this.add.image(x, y, this.getFishTextureKey(fData));
            this.applyFishVisual(fish, fData, getFishDisplayWidth(fData, 'water'));
            fish.setTint(0xe1f4fa).setAlpha(0.88).setDepth(0);
            fish.direction = Math.random() > 0.5 ? 1 : -1;
            fish.motion = makeAmbientMotion(fData);
            fish.motion.baseY = y;
            fish.flipX = fish.direction === 1;
            this.wanderingFishes.push(fish);
        }
    }

    handlePointerDown(pointer) {
        if (this.gameState === 'IDLE') {
            if (pointer.y >= this.waterlineY) {
                // Off-target taps are still casts. Keep the float clear of the platform and HUD.
                this.startApproach(Phaser.Math.Clamp(pointer.x, 24, this.scale.width - 24),
                    Phaser.Math.Clamp(pointer.y, this.openWater.top + 24, this.openWater.bottom - 24));
            } else {
                this.uiElements.instruction.setText('물가 쪽을 눌러 주세요!');
                this.time.delayedCall(1500, () => {
                    if (this.gameState === 'IDLE') {
                        const regionNames = { 1: "민물", 2: "연안", 3: "먼 바다", 4: "보물섬" };
                        this.uiElements.instruction.setText(`${this.maldivesZone ? voyageZoneName(this.maldivesZone) : regionNames[this.region]}을 탭(클릭)해서 찌를 던지세요!`);
                    }
                });
            }
        }
        else if (this.gameState === 'BITE') {
            this.startCatch();
        }
        else if (this.gameState === 'CATCH') {
            this.handleCatchInput(pointer);
        }
    }

    // --- 罹먯뒪???ㅽ궗?? 怨쇰뀅 ?꾩튂 ?쒕뜡 ?щ같移?---
    repositionTargetRing() {
        const w = this.scale ? this.scale.width : 720;
        const targetScale = (window.gameManagers.playerModel.stats.focusRing || 1) / 3;
        const outerRadius = 90 * targetScale;

        // 湲곗〈 怨쇰뀅????젣
        if (this.targetRings) {
            this.targetRings.forEach(ringObj => {
                ringObj.outer.destroy();
                ringObj.mid.destroy();
                ringObj.inner.destroy();
                if (ringObj.highlight) ringObj.highlight.destroy();
            });
            this.tweens.killTweensOf(this.targetRings.map(r => [r.outer, r.mid, r.inner, r.highlight]).flat().filter(Boolean));
        }
        this.targetRings = [];

        const numTargets = Phaser.Math.Between(2, 3);
        const margin = Math.ceil(outerRadius * 1.15) + 2;
        const minY = Math.ceil(this.openWater.top + margin);
        const maxY = Math.floor(this.openWater.bottom - margin);
        const rightFirst = Math.random() < 0.5;

        for (let i = 0; i < numTargets; i++) {
            // Alternate banks. One shallow target is always within easy reach.
            const dx = Phaser.Math.Between(Math.max(margin, Math.round(w * 0.17)), Math.round(w * 0.34));
            const tx = (i % 2 === 0) === rightFirst ? w - dx : dx;
            const lane = i === 0 ? [0, 0.12] : i === 1 ? [0.32, 0.65] : [0.85, 1];
            const ty = minY + Math.round((maxY - minY) * Phaser.Math.FloatBetween(...lane));

            const outer = this.add.circle(tx, ty, outerRadius, 0x082e49, 0.32)
                .setStrokeStyle(2, 0xffffff, 0.65).setDepth(4);
            const mid = this.add.circle(tx, ty, 60 * targetScale, 0xffffff, 0)
                .setStrokeStyle(2, 0x87ceeb, 0.5).setDepth(4);
            const inner = this.add.circle(tx, ty, 30 * targetScale, 0x082e49, 0.38)
                .setStrokeStyle(4, 0xffd700, 0.98).setDepth(4);

            this.targetRings.push({
                x: tx, y: ty,
                outer: outer, mid: mid, inner: inner
            });

            this.tweens.add({
                targets: [outer, mid, inner],
                scaleX: { from: 0.85, to: 1.15 },
                scaleY: { from: 0.85, to: 1.15 },
                alpha: { from: 0.4, to: 1 },
                yoyo: true, repeat: -1, duration: 900, ease: 'Sine.easeInOut'
            });
        }
    }

    // --- Phase 1: 李??섏?湲?(Approach) + ?ㅽ궗???먯젙 ---
    clearDrawGuides(resetPath = false) {
        if (this.drawGraphics) {
            this.drawGraphics.clear();
            this.drawGraphics.setVisible(false);
        }
        if (this.drawUserGraphics) {
            this.drawUserGraphics.clear();
            this.drawUserGraphics.setVisible(false);
        }
        this.isDrawing = false;
        this.drawUserPath = [];
        if (resetPath) {
            this.drawPath = null;
        }
    }

    renderDrawGuidePath() {
        if (!this.drawGraphics) {
            this.drawGraphics = this.add.graphics().setDepth(15).setVisible(false);
        }
        if (!this.drawUserGraphics) {
            this.drawUserGraphics = this.add.graphics().setDepth(16).setVisible(false);
        }

        this.drawGraphics.clear();
        this.drawUserGraphics.clear();

        if (!this.drawPath || this.drawPath.length === 0) {
            this.drawGraphics.setVisible(false);
            this.drawUserGraphics.setVisible(false);
            return;
        }

        this.drawGraphics.setVisible(true);
        this.drawUserGraphics.setVisible(true);
        this.drawGraphics.lineStyle(6, 0xaaaaaa, 0.5);
        this.drawGraphics.beginPath();
        this.drawGraphics.moveTo(this.drawPath[0].x, this.drawPath[0].y);
        for (let i = 1; i < this.drawPath.length; i++) {
            this.drawGraphics.lineTo(this.drawPath[i].x, this.drawPath[i].y);
        }
        this.drawGraphics.strokePath();
        this.drawGraphics.fillStyle(0xffff00, 1);
        this.drawGraphics.fillCircle(this.drawPath[0].x, this.drawPath[0].y, 8);
    }

    startApproach(targetX, targetY) {
        this.cleanupFishingRound({ advanceRound: true, resetCurrentFish: true, preserveState: true });
        const roundId = this.fishingRoundId;
        this.gameState = 'APPROACH';
        this.regionFishCount++;
        const selected = SPECIAL_BAIT_BY_ID[window.gameManagers.playerModel.selectedBaitId];
        const mainlandOnly = this.maldivesZone && (selected?.forceBoss || selected?.treasureSignal);
        const consumedBaitId = mainlandOnly ? null : window.gameManagers.playerModel.consumeSelectedBait();
        this.activeBait = consumedBaitId ? SPECIAL_BAIT_BY_ID[consumedBaitId] : null;
        if (this.activeBait) {
            this.showFloatingNotice(this.activeBait.notice, '#f6ddff', 0.24, '22px');
        }

        // --- 罹먯뒪???ㅽ궗???먯젙 (媛??媛源뚯슫 怨쇰뀅 李얘린) ---
        const targetScale = (window.gameManagers.playerModel.stats.focusRing || 1) / 3;
        let closestRing = null;
        let minDist = Infinity;

        this.targetRings.forEach(ring => {
            const d = Phaser.Math.Distance.Between(targetX, targetY, ring.x, ring.y);
            if (d < minDist) {
                minDist = d;
                closestRing = ring;
            }
        });

        // 寃곌낵 諛곗쑉 ?쒓굅??
        this.castingMultiplier = 1;

        if (closestRing && minDist <= 30 * targetScale) {
            this.castingBonus = 3; // ?꾨꼍
            this.uiElements.instruction.setText('완벽한 캐스팅!');
            this.cameras.main.flash(200, 255, 215, 0);
        } else if (closestRing && minDist <= 60 * targetScale) {
            this.castingBonus = 2; // 醫뗭쓬
            this.uiElements.instruction.setText('좋은 캐스팅!');
        } else if (closestRing && minDist <= 90 * targetScale) {
            this.castingBonus = 1; // 蹂댄넻
            this.uiElements.instruction.setText('기다리는 중...');
        } else {
            this.castingBonus = 0; // 鍮쀫굹媛?
            this.castingMultiplier = 1; // 鍮쀫굹媛硫?諛곗쑉 ?놁쓬
            this.uiElements.instruction.setText('조금 빗나갔어... 작은 물고기가 올지도 몰라!');
        }

        // 怨쇰뀅 ?④린湲?
        this.targetRings.forEach(ring => {
            ring.outer.setVisible(false);
            ring.mid.setVisible(false);
            ring.inner.setVisible(false);
        });

        const tip = this.rodTip();
        this.lure.setPosition(tip.x, tip.y);
        this.lure.setVisible(true);

        window.gameManagers.soundManager.playDrop();

        this.tweens.add({
            targets: this.lure,
            x: targetX,
            y: targetY,
            duration: 800,
            ease: 'Quad.easeOut',
            onComplete: () => {
                if (!this.isCurrentRound(roundId) || this.gameState !== 'APPROACH') return;
                this.waitForBite(targetX, targetY, roundId);
            }
        });
    }

    // Phase 1 -> 2 ?湲?
    waitForBite(lureX, lureY, roundId = this.fishingRoundId) {
        if (!this.isCurrentRound(roundId)) return;
        const chanceLevel = window.gameManagers.playerModel.stats.catchChance;
        const baseMaxWait = this.region === 4 ? 5000 : 4000;
        let maxWait = Math.max(1000, baseMaxWait - (chanceLevel * 200));

        // 罹먯뒪??蹂대꼫?? ?낆쭏 ?湲곗떆媛??⑥텞
        if (this.castingBonus === 3) maxWait = Math.max(800, maxWait * 0.5);
        else if (this.castingBonus === 2) maxWait = Math.max(900, maxWait * 0.75);

        const waitTime = Phaser.Math.Between(800, maxWait);

        const pm = window.gameManagers.playerModel;
        if (this.activeBait?.treasureSignal) {
            if (this.region === 4) {
                this.triggerTreasureIslandEvent();
            } else {
                this.treasureIslandBuff = { type: 'ssrBoost', remaining: 1 };
                this.showFloatingNotice('탐지기가 먼 바다의 희귀 신호를 잡았어!', '#b7ecff');
            }
        }

        const forcedBossEncounter = this.activeBait?.forceBoss ? this.getForcedBossEncounter(pm) : null;
        const bossEncounter = this.maldivesZone ? null : (forcedBossEncounter || this.getBossEncounterData(pm));

        if (bossEncounter) {
            this.isBossFight = true;
            this.bossVariant = bossEncounter.variant;
            this.currentFish = bossEncounter.fish;
            this.regionFishCount = 0;

            const bossLabel = this.bossVariant === 'empowered'
                ? '강화 보스 출현! 조심!'
                : (this.bossVariant === 'returning'
                    ? '재등장 보스다! 집중!'
                    : (this.bossVariant === 'event' ? `${this.weeklyEvent.weekendBossLabel} 출현!` : '보스 출현! 조심!'));

            this.uiElements.instruction.setText(`${bossLabel}\n꾹 누르면 잡을 수 있어!`);

            this.cameras.main.shake(1500, 0.02);
            this.cameras.main.flash(500, 255, 0, 0);
            window.gameManagers.soundManager.playError();
            if (forcedBossEncounter) {
                this.showFloatingNotice('호출권 성공! 보스가 바로 응답했어!', '#ffcf6b');
            }
            if (this.bossVariant === 'event') {
                this.announceWeeklyEventEncounter(this.currentFish, true);
            }
        } else {
            this.isBossFight = false;
            this.bossVariant = 'normal';

            const rodLuckLevel = pm.stats.rodLuck;
            const comboCount = pm.comboCount || 0;
            let rareFishBoost = 1;
            const baitOptions = this.getActiveBaitOptions();

            if (this.treasureIslandBuff && this.treasureIslandBuff.type === 'ssrBoost' && this.treasureIslandBuff.remaining > 0) {
                rareFishBoost = 3;
                this.consumeTreasureIslandBuff();
                this.showFloatingNotice('보물섬 버프 발동! 희귀 물고기 확률이 크게 올랐어!', '#8be9fd');
            }

            rareFishBoost *= baitOptions.rareMultiplier;
            this.currentFish = this.pickFish(rodLuckLevel, this.region, this.castingBonus, comboCount, rareFishBoost, baitOptions.fishOptions, true);
            this.currentFish = this.maybeSelectWeeklyEventFish(this.currentFish);
            if (this.currentFish.eventOnly) {
                this.announceWeeklyEventEncounter(this.currentFish, false);
            }
        }

        // --- 10% ?뺣쪧濡?蹂댁뒪(留덉솗) 異쒗쁽 (吏??떦 5???싳떆 ?댄썑 + ?꾩쭅 ???≪븯???? ---
        if (false) {
            this.isBossFight = true;
            const regionList = FISH_TYPES.filter(f => f.region === this.region);
            const ssrFishes = regionList.filter(f => f.grade === 'SSR');
            this.currentFish = ssrFishes.length > 0 ? ssrFishes[0] : regionList[regionList.length - 1];
            this.uiElements.instruction.setText('보스 물고기 등장!\n집중해서 잡아 보자!');
            this.cameras.main.shake(1500, 0.02);
            this.cameras.main.flash(500, 255, 0, 0);
            window.gameManagers.soundManager.playError(); // ??吏꾩엯 寃쎄퀬??
        } else if (!this.currentFish) {
            this.isBossFight = false;
            // 臾쇨퀬湲?醫낅쪟 寃곗젙 (罹먯뒪??蹂대꼫??+ 肄ㅻ낫 ?곸슜)
            const rodLuckLevel = pm.stats.rodLuck;
            const comboCount = pm.comboCount || 0;
            const baitOptions = this.getActiveBaitOptions();
            this.currentFish = this.pickFish(rodLuckLevel, this.region, this.castingBonus, comboCount, baitOptions.rareMultiplier, baitOptions.fishOptions);
        }

        const catchFeel = this.getCatchFeelProfile(this.currentFish);
        // A protected visitor is never hooked. The same gesture steadies the view.
        if (this.currentFish.photo) this.lure.setVisible(false);
        this.showApproachPreview(lureX, lureY);
        if (this.currentFish && !this.currentFish.isSpecialItem && !this.isBossFight) {
            this.playAmbientEncounter(lureX, lureY);
        }

        // --- 3~5留덈━ 臾쇨퀬湲??묎렐 ?곗텧 ---
        this.approachFishes = [];
        const numFishes = catchFeel.approachCount;
        const biterIndex = Phaser.Math.Between(0, numFishes - 1);

        for (let i = 0; i < numFishes; i++) {
            const isBiter = (i === biterIndex);

            // 臾쇨퀬湲?醫낅쪟: 臾대뒗 ?덉? currentFish, ?섎㉧吏???쒕뜡
            const fData = isBiter ? this.currentFish : this.pickFish(0, this.region, 1, 0, 1, { avoidSpecialItems: true });

            // ?щ갑?먯꽌 ?깆옣?섎룄濡??쒕뜡 ?쒖옉 ?꾩튂
            const side = Phaser.Math.Between(0, 3);
            let startX, startY;
            if (side === 0) { startX = lureX + Phaser.Math.Between(150, 300); startY = lureY + Phaser.Math.Between(-80, 80); }
            else if (side === 1) { startX = lureX - Phaser.Math.Between(150, 300); startY = lureY + Phaser.Math.Between(-80, 80); }
            else if (side === 2) { startX = lureX + Phaser.Math.Between(-100, 100); startY = lureY + Phaser.Math.Between(100, 200); }
            else { startX = lureX + Phaser.Math.Between(-100, 100); startY = lureY - Phaser.Math.Between(100, 200); }

            const fishSprite = this.add.image(startX, startY, this.getFishTextureKey(fData));
            this.applyFishVisual(fishSprite, fData, getFishDisplayWidth(fData, 'approach', isBiter ? catchFeel.biterScale : 1), 'approach');
            const halfHeight = fishSprite.displayHeight / 2;
            const depth = y => Phaser.Math.Clamp(y, this.openWater.top + halfHeight, this.openWater.bottom - halfHeight);
            startY = depth(startY);
            fishSprite.setY(startY);
            fishSprite.setDepth(isBiter ? 1.2 : 1);
            fishSprite.setAlpha(isBiter ? 0.95 : 0.76);
            fishSprite.flipX = (startX < lureX); // 李뚮? 諛붾씪蹂대룄濡?

            if (isBiter) {
                // === 臾대뒗 臾쇨퀬湲? 李뚭퉴吏 吏곹뻾 ===
                this.tweens.add({
                    targets: fishSprite,
                    x: lureX,
                    y: depth(lureY + 10),
                    duration: waitTime,
                    ease: 'Sine.easeInOut',
                    onComplete: () => {
                        if (!this.isCurrentRound(roundId) || this.gameState !== 'APPROACH') return;
                        this.startBite(lureX, lureY, roundId);
                    }
                });
                // 硫붿씤 fish ?ㅽ봽?쇱씠?몄뿉??諛섏쁺 (?낆쭏 ?곗텧??
                this.applyFishVisual(this.fish, this.currentFish, getFishDisplayWidth(this.currentFish, 'catch'));
                this.fish.setVisible(false); // ?묎렐 以묒뿉??approachFish媛 蹂댁씠誘濡??④?
            } else {
                // === ??臾대뒗 臾쇨퀬湲? ?ㅼ뼇???됰룞 ===
                const behavior = Phaser.Math.Between(0, 2);

                if (behavior === 0) {
                    // (A) 嫄곗쓽 臾?六뷀븯?????뚯븘媛?
                    const nearX = lureX + Phaser.Math.Between(-30, 30);
                    const nearY = depth(lureY + Phaser.Math.Between(-20, 30));
                    const approachTime = Phaser.Math.Between(800, waitTime * 0.7);
                    this.tweens.add({
                        targets: fishSprite,
                        x: nearX, y: nearY,
                        duration: approachTime,
                        ease: 'Sine.easeInOut',
                        onComplete: () => {
                            // ???뚯븘媛?
                            fishSprite.flipX = !fishSprite.flipX;
                            this.tweens.add({
                                targets: fishSprite,
                                x: startX + Phaser.Math.Between(-100, 100),
                                y: startY,
                                alpha: 0,
                                duration: 1000,
                                ease: 'Quad.easeIn',
                                onComplete: () => fishSprite.destroy()
                            });
                        }
                    });
                } else if (behavior === 1) {
                    // (B) 愿???놁씠 ?먮┸?먮┸ 吏?섍컧
                    const passX = startX > lureX ? lureX - 200 : lureX + 200;
                    this.tweens.add({
                        targets: fishSprite,
                        x: passX,
                        y: depth(startY + Phaser.Math.Between(-30, 30)),
                        duration: Phaser.Math.Between(2000, 3500),
                        ease: 'Linear',
                        onComplete: () => fishSprite.destroy()
                    });
                } else {
                    // (C) 鍮숆?鍮숆? 二쇱쐞瑜?留대룎???좊궓
                    const orbitRadius = Phaser.Math.Between(60, 120);
                    const orbitDuration = Phaser.Math.Between(1500, 2500);
                    this.tweens.add({
                        targets: fishSprite,
                        x: lureX + orbitRadius * 0.7,
                        y: depth(lureY - orbitRadius * 0.3),
                        duration: orbitDuration * 0.3,
                        ease: 'Sine.easeInOut',
                        onComplete: () => {
                            fishSprite.flipX = !fishSprite.flipX;
                            this.tweens.add({
                                targets: fishSprite,
                                x: lureX - orbitRadius,
                                y: depth(lureY + orbitRadius * 0.5),
                                duration: orbitDuration * 0.4,
                                ease: 'Sine.easeInOut',
                                onComplete: () => {
                                    this.tweens.add({
                                        targets: fishSprite,
                                        x: startX, y: depth(startY + 150),
                                        alpha: 0,
                                        duration: orbitDuration * 0.3,
                                        onComplete: () => fishSprite.destroy()
                                    });
                                }
                            });
                        }
                    });
                }
            }
            this.approachFishes.push(fishSprite);
        }
    }

    // ?묎렐 臾쇨퀬湲??꾨? ?쒓굅
    clearApproachFishes() {
        if (this.approachFishes) {
            this.approachFishes.forEach(f => {
                if (f && f.active) {
                    this.tweens.killTweensOf(f);
                    f.destroy();
                }
            });
            this.approachFishes = [];
        }
    }

    // --- Phase 2: ?낆쭏 (Bite) ---
    startBite(x, y, roundId = this.fishingRoundId) {
        if (!this.isCurrentRound(roundId)) return;
        const catchFeel = this.getCatchFeelProfile(this.currentFish);
        this.gameState = 'BITE';
        this.uiElements.instruction.setText(catchFeel.biteText);

        // ?먮굦?쒕? ?붾㈃ 以묒븰???ш쾶 ?쒖떆 (利됯컖???쇰뱶諛?
        this.uiElements.exclamation.setPosition(this.scale.width / 2, this.scale.height / 2 - 50);
        this.uiElements.exclamation.setText(catchFeel.exclamationText);
        this.uiElements.exclamation.setVisible(true);
        this.uiElements.exclamation.setRotation(0);

        window.gameManagers.soundManager.playBite();

        // ?먮굦???좊땲硫붿씠?? ?ㅼ????꾩뒪 + 嫄곗튇 ?뚯쟾 吏꾨룞
        this.tweens.add({
            targets: this.uiElements.exclamation,
            scale: { from: 0.8, to: 2.0 },
            yoyo: true,
            repeat: -1,
            duration: 150
        });
        this.tweens.add({
            targets: this.uiElements.exclamation,
            rotation: { from: -0.15, to: 0.15 },
            yoyo: true,
            repeat: -1,
            duration: 60,
            ease: 'Sine.easeInOut'
        });

        // ?붾㈃ 踰덉찉 (鍮④컙鍮쏆쑝濡??꾧툒???꾨떖)
        this.cameras.main.flash(220, ...catchFeel.biteFlash, true);
        this.cameras.main.shake(catchFeel.biteShakeDuration, 0.012);

        // 李??붾룞移섍쾶
        this.tweens.add({
            targets: this.lure,
            x: x + 10,
            yoyo: true,
            repeat: -1,
            duration: 50
        });

        // Holding through the bite hooks immediately. A missed cue starts assisted reeling.
        if (this.input.activePointer.isDown) this.startCatch();
        else this.trackRoundTimer(this.time.delayedCall(3000, () => {
            if (this.isCurrentRound(roundId) && this.gameState === 'BITE') this.startCatch();
        }));
    }

    activateFeverTime() {
        this.isFeverTime = true;
        this.catchMax = Math.max(10, this.catchMax * 0.5); // ?↔린 ???쎄쾶 (泥대젰 ?덈컲)
        this.cameras.main.setBackgroundColor('#4a0000'); // 諛곌꼍 ?쎄컙 遺됱? ?쇰쾭 ?곗텧

        // ?쇰쾭????뚮┝ ?띿뒪???④낵
        const feverText = this.add.text(this.scale.width / 2, this.scale.height * 0.3, 'FEVER TIME! 낚시가 훨씬 쉬워졌어!', {
            fontSize: '36px', fontFamily: 'Arial', color: '#FF4500', stroke: '#FFFFFF', strokeThickness: 4
        }).setOrigin(0.5).setDepth(100);

        this.tweens.add({
            targets: feverText,
            scale: { from: 1.5, to: 1 },
            duration: 500,
            yoyo: true,
            hold: 1500,
            onComplete: () => feverText.destroy()
        });
    }

    endFeverTime() {
        this.isFeverTime = false;
        this.consecutiveFails = 0;
        this.cameras.main.setBackgroundColor('#2c3e50'); // ?먮옒 諛곌꼍?쇰줈 蹂듦뎄
    }

    // --- Phase 3: ?↔린 (Catch) - 3醫?誘몃땲寃뚯엫 ?쒕뜡 ---
    startCatch() {
        this.gameState = 'CATCH';
        this.lineTension = 0;
        this.catchGraceTimer = 300; // 0.3珥?寃뚯씠吏 ?섎씫 臾댁쟻 ?쒓컙

        this.catchMax = this.currentFish.catchMax || 100;
        this.catchGauge = this.catchMax * 0.15;

        if (this.isBossFight) {
            this.catchMax *= 3; // 蹂댁뒪 catchMax 횞3
            this.bossTimeLimit = 15; // 15珥??쒗븳
            this.bossTimer = 0;
            const pm = window.gameManagers.playerModel;
            if (pm.bossFailed[this.region]) {
                // ?댁쟾 ?ㅽ뙣 蹂대꼫??(?뚰듃/?숈뒿 ?④낵)
                this.catchGauge = this.catchMax * 0.3; // 30%?먯꽌 ?쒖옉
            }
            // 蹂댁뒪 ??대㉧ UI 珥덇린??諛??④? (update?먯꽌 ?ㅼ떆 ?쒖떆)
            if (this.uiElements.bossTimerText) this.uiElements.bossTimerText.setVisible(false);
        }

        // --- Fever Time ?곸슜 泥댄겕 ---
        if (this.isBossFight) {
            const bossConfig = this.getBossConfig();
            this.catchMax = (this.currentFish.catchMax || 100) * bossConfig.catchMultiplier;
            this.bossTimeLimit = bossConfig.timeLimit;
            this.bossTimer = 0;
            this.catchGauge = this.catchMax * bossConfig.startRatio;

            const pm = window.gameManagers.playerModel;
            if (pm.bossFailed[this.region]) {
                this.catchGauge = Math.max(this.catchGauge, this.catchMax * 0.35);
            }
        }

        this.activeCatchBuff = null;
        if (this.treasureIslandBuff && this.treasureIslandBuff.type === 'gaugeImmunity' && this.treasureIslandBuff.remaining > 0) {
            this.activeCatchBuff = { ...this.treasureIslandBuff };
            this.consumeTreasureIslandBuff();
            this.showFloatingNotice('보물섬 버프 발동! 잠시 동안 게이지가 줄지 않아!', '#7fdcff');
        }

        if (this.activeBait?.gaugeImmunityMs) {
            this.activeCatchBuff = { type: 'gaugeImmunity', duration: this.activeBait.gaugeImmunityMs };
            this.catchGauge = Math.max(this.catchGauge, this.catchMax * 0.28);
            this.showFloatingNotice('정화 미끼 효과! 초반 게이지가 안정돼!', '#c8fff0');
        }

        if (this.consecutiveFails >= 3) {
            this.activateFeverTime();
        }

        // --- 誘몃땲寃뚯엫 ?꾩떆 以묐떒, ?고?濡??⑥씪??---
        this.miniGameType = 'mash';
        if (this.tide?.event?.id === 'moon') this.catchGauge = this.catchMax * 0.5;

        if (this.miniGameType === 'timing') {
            this.uiElements.instruction.setText('초록 구간에서 눌러 주세요!');
            this.timingHits = 0;
            this.timingRequired = Phaser.Math.Between(3, 5);
            const gw = this.gaugeWidth || 400;
            // 珥덈줉 援ш컙 ?꾩튂 (30~70% ?ъ씠 ?쒕뜡, ??20%)
            this.timingGreenStart = Phaser.Math.FloatBetween(0.3, 0.6);
            this.timingGreenEnd = this.timingGreenStart + 0.15;
            this.timingBarX = 0;
            this.timingBarDir = 1;
        } else if (this.miniGameType === 'draw') {
            this.uiElements.instruction.setText('보이는 모양을 따라 그려 주세요!');
            this.drawUserPath = [];
            this.isDrawing = false;
            this.generateDrawPath();

        } else {
            this.uiElements.instruction.setText(this.currentFish.photo ? '관찰 중 · 꾹 누르거나 천천히 톡톡!' : '꾹 누르거나 천천히 톡톡!');
        }

        // 湲곗〈 ?댄럺???뺣━
        this.tweens.killTweensOf(this.uiElements.exclamation);
        this.tweens.killTweensOf(this.lure);
        this.uiElements.exclamation.setVisible(false);
        this.clearApproachFishes();
        this.clearApproachPreview();
        // CATCH ?④퀎 珥덇린??
        this.clearApproachFishes();
        const observe = !!this.currentFish.photo;
        this.lure.setVisible(!observe);
        this.fish.setVisible(observe);
        if (observe) {
            this.fish.setPosition(this.scale.width / 2, (this.openWater.top + this.openWater.bottom) / 2);
            this.fish.setDepth(4);
        }

        // 洹몃━湲?誘몃땲寃뚯엫 洹몃옒??以鍮?
        if (!this.drawGraphics) {
            this.drawGraphics = this.add.graphics().setDepth(15).setVisible(false);
        }
        if (!this.drawUserGraphics) {
            this.drawUserGraphics = this.add.graphics().setDepth(16).setVisible(false);
        }
        this.clearDrawGuides();

        if (this.miniGameType === 'draw' && this.drawPath) {
            this.drawGraphics.lineStyle(6, 0xaaaaaa, 0.5);
            this.drawGraphics.beginPath();
            this.drawGraphics.moveTo(this.drawPath[0].x, this.drawPath[0].y);
            for (let i = 1; i < this.drawPath.length; i++) {
                this.drawGraphics.lineTo(this.drawPath[i].x, this.drawPath[i].y);
            }
            this.drawGraphics.strokePath();

            // ?먯꽑 ?뚰듃???뚰떚???먮뒗 留덉빱
            this.drawGraphics.fillStyle(0xffff00, 1);
            this.drawGraphics.fillCircle(this.drawPath[0].x, this.drawPath[0].y, 8);
        }

        // 寃뚯씠吏 UI ?쒖떆
        this.uiElements.gaugeBg.setVisible(true);
        this.uiElements.gaugeBar.setVisible(true);
        // ?먯뀡 UI ?곗꽑 以묐떒???곕Ⅸ ?④? 泥섎━
        if (false) { // 湲곗〈 ?먯뀡 ?쒖떆 ?곸뿭? 臾댁떆
            this.uiElements.tensionBg.setVisible(true);
            this.uiElements.tensionBar.setVisible(true);
            this.uiElements.tensionWarn.setVisible(true);
        }
        this.updateGaugeUI();

        // Keep edge controls in place while focusing on the visitor.
        if (observe) this.applyFishVisual(this.fish, this.currentFish, 226, 'approach');
        this.activeCatchConfig = this.getCatchConfig(this.currentFish);
        this.catchAssist = this.createCatchAssistState();
        this.logCatchBalance(this.activeCatchConfig);
    }

    // ?곕씪 洹몃━湲?寃쎈줈 ?앹꽦
    createCatchAssistState() {
        return {
            elapsedMs: 0,
            tapTimes: [],
            fatigueUntil: 0,
            lastHintAt: 0,
            lastFatigueAt: 0
        };
    }

    getCatchConfig(fish = this.currentFish, model = window.gameManagers?.playerModel, options = {}) {
        const stats = options.stats || model?.stats || {};
        const rodPower = Number(stats.rodPower || 1);
        const reelSpeed = Number(stats.reelSpeed || 1);
        const focusRing = Number(stats.focusRing || 1);
        const grade = fish?.grade || 'N';
        const region = Number(options.region || fish?.region || this.region || 1);
        const difficulty = Math.max(0.8, Number(fish?.difficulty || 1));
        const isBoss = options.isBossFight ?? this.isBossFight;
        const bossVariant = options.bossVariant || this.bossVariant || 'normal';
        const castingBonus = options.castingBonus ?? this.castingBonus ?? 1;
        const consecutiveFails = options.consecutiveFails ?? this.consecutiveFails ?? 0;

        const runtimeCatchMax = Number(options.catchMax ?? ((fish === this.currentFish && this.catchMax) ? this.catchMax : (fish?.catchMax || 100)));
        const runtimeStartGauge = Number(options.startGauge ?? ((fish === this.currentFish && this.catchGauge) ? this.catchGauge : runtimeCatchMax * (isBoss ? 0.22 : 0.15)));
        const timeLimit = Number(options.timeLimit ?? (isBoss ? (this.bossTimeLimit || 18) : 0));
        const remainingGauge = Math.max(0, runtimeCatchMax - runtimeStartGauge);

        const baseDrain = CATCH_BALANCE.gradeDrain[grade] || CATCH_BALANCE.gradeDrain.N;
        const regionDrain = CATCH_BALANCE.regionDrainBonus[region] || 0;
        let drainPerSecond = Math.max(CATCH_BALANCE.minDrain,
            baseDrain + regionDrain - (reelSpeed * CATCH_BALANCE.reelDrainReduction));
        if (isBoss) drainPerSecond *= CATCH_BALANCE.bossDrainMultiplier[bossVariant] || CATCH_BALANCE.bossDrainMultiplier.normal;
        if (consecutiveFails >= 2) drainPerSecond *= CATCH_BALANCE.failAssistDrainMultiplier;
        // Very small early fish must not drain their entire gauge in one second.
        drainPerSecond = Math.min(drainPerSecond, runtimeCatchMax * (isBoss ? 0.10 : 0.20));

        const castingMultiplier = castingBonus >= 3 ? 1.08 : (castingBonus === 2 ? 1.04 : 1);
        const focusMultiplier = 1 + Math.max(0, focusRing - 1) * 0.04;
        let tapGain = Math.max(5, (rodPower * reelSpeed) / difficulty) *
            CATCH_BALANCE.tapGainMultiplier * castingMultiplier * focusMultiplier;
        const expectedRate = CATCH_BALANCE.expectedTapRate[isBoss ? 'boss' : grade];
        const targetSeconds = isBoss
            ? Math.min(CATCH_BALANCE.targetSeconds.boss, Math.max(6, timeLimit * 0.75))
            : CATCH_BALANCE.targetSeconds[grade];
        const targetFillPerSecond = remainingGauge / Math.max(1, targetSeconds);
        const requiredPressurePerSecond = drainPerSecond + targetFillPerSecond;
        // Adjust the average playtime while retaining a minimum number of visible reel actions.
        tapGain = Math.max(tapGain, requiredPressurePerSecond / expectedRate);
        tapGain = Math.min(tapGain, remainingGauge / CATCH_BALANCE.minimumTaps[isBoss ? 'boss' : grade]);
        const fillPerSecond = timeLimit > 0 ? remainingGauge / Math.max(1, timeLimit) : 0;
        const requiredCap = expectedRate;
        const requiredTapsPerSecond = requiredPressurePerSecond / Math.max(0.1, tapGain);
        const result = requiredTapsPerSecond <= 4
            ? 'easy'
            : (requiredTapsPerSecond <= 5.5 ? 'normal' : (requiredTapsPerSecond <= 7 ? 'hard' : 'impossible'));

        return {
            fishId: fish?.id || 'unknown',
            fishName: fish?.name || 'unknown',
            grade,
            region,
            baseDifficulty: difficulty,
            rodPower,
            reelSpeed,
            focusRing,
            drainPerSecond: Number(drainPerSecond.toFixed(2)),
            fillPerSecond: Number(fillPerSecond.toFixed(2)),
            tapGain: Number(tapGain.toFixed(2)),
            requiredTapsPerSecond: Number(requiredTapsPerSecond.toFixed(2)),
            targetRequiredTaps: Number(requiredCap.toFixed(2)),
            result
        };
    }

    getCatchTargetTaps(fish, options = {}) {
        const region = Number(options.region || fish?.region || this.region || 1);
        const grade = options.grade || fish?.grade || 'N';
        const difficulty = Number(options.difficulty || fish?.difficulty || 1);
        const isBoss = !!options.isBoss;
        const bossVariant = options.bossVariant || 'normal';
        const baseTargets = {
            N: { 1: 0.35, 2: 0.45, 3: 0.60, 4: 0.75 },
            R: { 1: 0.55, 2: 0.85, 3: 1.15, 4: 1.55 },
            SR: { 1: 1.00, 2: 1.55, 3: 2.30, 4: 3.20 },
            SSR: { 1: 1.50, 2: 2.50, 3: 3.80, 4: 5.20 }
        };
        const rangeTargets = {
            N: { 1: 0.12, 2: 0.15, 3: 0.18, 4: 0.22 },
            R: { 1: 0.20, 2: 0.25, 3: 0.35, 4: 0.45 },
            SR: { 1: 0.35, 2: 0.45, 3: 0.65, 4: 0.80 },
            SSR: { 1: 0.20, 2: 0.50, 3: 1.00, 4: 0.80 }
        };
        const regionBossCaps = { 1: 2.0, 2: 3.2, 3: 5.0, 4: 6.0 };
        const group = FISH_TYPES.filter((item) => item.region === region && item.grade === grade);
        const difficulties = group.map((item) => Number(item.difficulty || 1));
        const minDifficulty = Math.min(...difficulties, difficulty);
        const maxDifficulty = Math.max(...difficulties, difficulty);
        const difficultyRatio = maxDifficulty > minDifficulty
            ? Phaser.Math.Clamp((difficulty - minDifficulty) / (maxDifficulty - minDifficulty), 0, 1)
            : 0;
        const base = baseTargets[grade]?.[region] ?? 1.5;
        const range = rangeTargets[grade]?.[region] ?? 0.5;
        let target = base + (range * difficultyRatio);

        if (isBoss) {
            const bossBonus = { first: 0.10, normal: 0.15, returning: 0.25, empowered: 0.35, event: 0.25 };
            target += bossBonus[bossVariant] || bossBonus.normal;
            target = Math.min(target, regionBossCaps[region] || 6.0);
        }

        return Phaser.Math.Clamp(target, 0.25, 6.0);
    }

    logCatchBalance(config) {
        if (config) console.info('[CatchBalance]', config);
    }

    getCatchAssistDrainMultiplier() {
        if (!this.catchAssist || !this.currentFish) return 1;
        let multiplier = 1;
        const gaugeRatio = this.catchMax > 0 ? this.catchGauge / this.catchMax : 1;
        if (gaugeRatio < 0.28) multiplier *= CATCH_BALANCE.lowGaugeDrainMultiplier;
        if (this.time.now < this.catchAssist.fatigueUntil) multiplier *= CATCH_BALANCE.fatigueDrainMultiplier;
        return multiplier;
    }

    getCatchTapGain() {
        const config = this.activeCatchConfig || this.getCatchConfig(this.currentFish);
        this.activeCatchConfig = config;
        const longFightBoost = this.catchAssist && this.catchAssist.elapsedMs >= 8000
            ? CATCH_BALANCE.longFightTapMultiplier
            : 1;
        return config.tapGain * longFightBoost;
    }

    registerCatchTapAssist() {
        if (!this.catchAssist) return;
        const now = this.time.now;
        this.catchAssist.tapTimes = this.catchAssist.tapTimes.filter((tapTime) => now - tapTime <= 1500);
        this.catchAssist.tapTimes.push(now);

        if (this.catchAssist.tapTimes.length >= 8 && now - this.catchAssist.lastFatigueAt > 1800) {
            this.catchAssist.fatigueUntil = now + 1600;
            this.catchAssist.lastFatigueAt = now;
            this.showCatchHint('찬스!');
        }
    }

    showCatchHint(message, color = '#fff4b1') {
        if (!this.catchAssist) return;
        const now = this.time.now;
        if (now - this.catchAssist.lastHintAt < 900) return;
        this.catchAssist.lastHintAt = now;
        this.showFloatingNotice(message, color, 0.32, '24px');
    }

    getBossConfigFor(region, variant = 'normal') {
        const baseConfigs = {
            first: { catchMultiplier: 2.4, timeLimit: 18, startRatio: 0.18 },
            normal: { catchMultiplier: 2.4, timeLimit: 18, startRatio: 0.18 },
            returning: { catchMultiplier: 2.0, timeLimit: 18, startRatio: 0.22 },
            empowered: { catchMultiplier: 2.6, timeLimit: 17, startRatio: 0.2 },
            event: { catchMultiplier: 2.5, timeLimit: 19, startRatio: 0.2 }
        };
        const lateRegionConfigs = {
            first: { catchMultiplier: 1.75, timeLimit: 17, startRatio: 0.22 },
            normal: { catchMultiplier: 1.75, timeLimit: 17, startRatio: 0.22 },
            returning: { catchMultiplier: 1.55, timeLimit: 17, startRatio: 0.26 },
            empowered: { catchMultiplier: 1.9, timeLimit: 16, startRatio: 0.22 },
            event: { catchMultiplier: 1.8, timeLimit: 18, startRatio: 0.24 }
        };
        const configs = region >= 3 ? lateRegionConfigs : baseConfigs;
        return configs[variant] || configs.normal;
    }

    getCatchBalanceReport(stats = { rodPower: 20, reelSpeed: 20, focusRing: 3 }) {
        return FISH_TYPES.map((fish) => {
            const isBossFight = false;
            const bossVariant = 'normal';
            const bossConfig = isBossFight ? this.getBossConfigFor(fish.region, bossVariant) : null;
            const catchMax = (fish.catchMax || 100) * (bossConfig?.catchMultiplier || 1);
            const startGauge = catchMax * (bossConfig?.startRatio || 0.15);

            return this.getCatchConfig(fish, null, {
                stats,
                region: fish.region,
                isBossFight,
                bossVariant,
                catchMax,
                startGauge,
                timeLimit: bossConfig?.timeLimit || 0,
                castingBonus: 1,
                consecutiveFails: 0
            });
        });
    }

    generateDrawPath() {
        this.drawPath = [];
        const cx = this.scale.width / 2;
        const cy = this.scale.height * 0.5;
        const type = Math.random() > 0.5 ? 'circle' : 'line';
        if (type === 'circle') {
            const r = 60;
            for (let i = 0; i <= 20; i++) {
                const angle = (i / 20) * Math.PI * 2;
                this.drawPath.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
            }
        } else {
            // 吏곸꽑 (醫?>???먮뒗 ?媛곸꽑)
            const startX = cx - 80;
            const endX = cx + 80;
            const startY = cy - 30;
            const endY = cy + 30;
            for (let i = 0; i <= 10; i++) {
                const t = i / 10;
                this.drawPath.push({ x: startX + (endX - startX) * t, y: startY + (endY - startY) * t, });
            }
        }
    }

    // --- CATCH ?곹깭 ?낅젰 ?몃뱾??(誘몃땲寃뚯엫蹂?遺꾧린) ---
    handleCatchInput(pointer) {
        if (this.miniGameType === 'timing') {
            this.handleTimingTap();
        } else if (this.miniGameType === 'draw') {
            this.isDrawing = true;
            this.drawUserPath = [{ x: pointer.x, y: pointer.y }];
            this.drawUserGraphics.setVisible(true);
            this.drawUserGraphics.clear();
            this.drawUserGraphics.lineStyle(8, 0x00ff00, 1);
            this.drawUserGraphics.beginPath();
            this.drawUserGraphics.moveTo(pointer.x, pointer.y);

        } else {
            this.mashButton();
        }
    }

    handlePointerMove(pointer) {
        if (this.gameState === 'CATCH' && this.miniGameType === 'draw' && this.isDrawing) {
            this.drawUserPath.push({ x: pointer.x, y: pointer.y });
            this.drawUserGraphics.lineTo(pointer.x, pointer.y);
            this.drawUserGraphics.strokePath();
        }
    }

    handlePointerUp(pointer) {
        if (this.gameState === 'CATCH' && this.miniGameType === 'draw' && this.isDrawing) {

            this.isDrawing = false;
            this.evaluateDraw();
        }
    }

    evaluateDraw() {
        if (!this.drawPath || this.drawPath.length === 0 || !this.drawUserPath || this.drawUserPath.length < 5) {
            this.catchGauge -= this.catchMax * 0.1;
            window.gameManagers.soundManager.playError();
            this.cameras.main.shake(100, 0.01);
            this.generateDrawPath(); // ?ㅼ떆 洹몃━湲?
            this.startCatchGraphicsForDraw();
            return;
        }

        // ?⑥닚 留ㅼ묶 ?됯?: ?ъ슜?먯쓽 ??湲몄씠? ?쒖옉/?앹젏??媛?대뱶???쇰쭏???쇱튂?섎뒗吏
        let score = 0;
        const targetStart = this.drawPath[0];
        const targetEnd = this.drawPath[this.drawPath.length - 1];

        const userStart = this.drawUserPath[0];
        const userEnd = this.drawUserPath[this.drawUserPath.length - 1];

        const startDist = Phaser.Math.Distance.Between(targetStart.x, targetStart.y, userStart.x, userStart.y);
        const endDist1 = Phaser.Math.Distance.Between(targetEnd.x, targetEnd.y, userEnd.x, userEnd.y);
        const endDist2 = Phaser.Math.Distance.Between(targetStart.x, targetStart.y, userEnd.x, userEnd.y); // 諛섎?濡?洹몃졇??寃쎌슦

        // ?덉슜 諛섍꼍 ?댁뿉 ?덈굹
        if (startDist < 60 && Math.min(endDist1, endDist2) < 60) {
            score = 100;
        }

        if (score > 50) {
            // ?깃났
            const progress = this.catchMax / 3; // 3踰?洹몃━硫??깃났?섎룄濡?
            this.catchGauge += progress;
            window.gameManagers.soundManager.playSuccess();
            this.cameras.main.flash(100, 0, 255, 0);
        } else {
            // ?ㅽ뙣
            this.catchGauge -= this.catchMax * 0.08;
            window.gameManagers.soundManager.playError();
            this.cameras.main.shake(100, 0.01);
        }

        this.updateGaugeUI();
        if (this.catchGauge >= this.catchMax) {
            this.successFishing();
            this.clearDrawGuides(true);
        } else if (this.catchGauge <= 0) {
            this.catchGauge = 0;
            this.failFishing('모양이 조금 달랐어...');
            this.clearDrawGuides(true);
        } else {
            // ?ㅼ쓬 臾몄젣
            this.generateDrawPath();
            this.startCatchGraphicsForDraw();
        }
    }

    startCatchGraphicsForDraw() {
        this.renderDrawGuidePath();
    }

    // ??대컢 ??誘몃땲寃뚯엫 泥섎━
    handleTimingTap() {
        const pos = this.timingBarX; // 0~1 踰붿쐞
        const inGreen = pos >= this.timingGreenStart && pos <= this.timingGreenEnd;

        if (inGreen) {
            this.timingHits++;
            const progress = this.catchMax / this.timingRequired;
            this.catchGauge += progress;
            this.cameras.main.flash(100, 0, 255, 0);
            window.gameManagers.soundManager.playSuccess();

            // ??珥덈줉 援ш컙 ?쒕뜡 ?щ같移?
            this.timingGreenStart = Phaser.Math.FloatBetween(0.2, 0.65);
            this.timingGreenEnd = this.timingGreenStart + 0.15;
        } else {
            this.catchGauge -= this.catchMax * 0.08;
            this.cameras.main.shake(100, 0.01);
            window.gameManagers.soundManager.playError();
        }

        this.updateGaugeUI();
        if (this.catchGauge >= this.catchMax) this.successFishing();
        else if (this.catchGauge <= 0) { this.catchGauge = 0; this.failFishing('타이밍을 놓쳤어...'); }
    }

    mashButton() {
        this.registerCatchTapAssist();
        const progress = Math.max(this.catchMax / 18, this.getCatchTapGain()) * (this.tide?.tap || 1);
        this.catchGauge += progress;

        // --- 以??먯뀡 利앷? ?꾩떆 以묐떒 ---
        // this.lineTension = Phaser.Math.Clamp(this.lineTension + 0.12, 0, 1);

        // --- 以??딄? ?먯젙 ?꾩떆 以묐떒 ---
        // const safeLimit = this.getTensionSafeLimit();
        // if (this.lineTension >= 0.95) {
        //     // 以??딄?!
        //     this.cameras.main.shake(300, 0.03);
        //     this.failFishing('?? 以꾩씠 ?딆뼱議뚯뼱?? ?덈Т ?멸쾶 ?밴꼈?섎킄??..');
        //     return;
        // } else if (this.lineTension >= safeLimit) {
        //     this.uiElements.tensionWarn.setText('?좑툘 ?덈Т ?멸쾶! 以꾩씠 ?딆뼱吏?寃?媛숈븘!');
        //     this.uiElements.tensionWarn.setVisible(true);
        // } else {
        //     this.uiElements.tensionWarn.setText('');
        // }

        this.cameras.main.shake(100, 0.005);
        window.gameManagers.soundManager.playTapping();

        this.updateGaugeUI();

        if (this.catchGauge >= this.catchMax) {
            this.successFishing();
        }
    }

    // ?댁쥌蹂??먯뀡 ?덉쟾 ?쒓퀎
    getTensionSafeLimit() {
        const grade = this.currentFish ? this.currentFish.grade : 'N';
        if (grade === 'SSR') return 0.75;
        if (grade === 'SR') return 0.80;
        if (grade === 'R') return 0.85;
        return 0.90; // N
    }

    updateGaugeUI() {
        const gaugeWidth = this.gaugeWidth || 400;
        const widthPercent = Phaser.Math.Clamp(this.catchGauge / this.catchMax, 0, 1);
        this.uiElements.gaugeBar.width = gaugeWidth * widthPercent;

        if (widthPercent < 0.5) this.uiElements.gaugeBar.fillColor = 0xffc76a;
        else this.uiElements.gaugeBar.fillColor = 0x63e3bb;

        // ?먯뀡 諛??낅뜲?댄듃
        if (this.uiElements.tensionBar && this.uiElements.tensionBar.visible) {
            this.uiElements.tensionBar.width = gaugeWidth * this.lineTension;
            const safeLimit = this.getTensionSafeLimit();
            if (this.lineTension >= safeLimit) this.uiElements.tensionBar.fillColor = 0xff0000;
            else if (this.lineTension >= safeLimit * 0.7) this.uiElements.tensionBar.fillColor = 0xff8800;
            else this.uiElements.tensionBar.fillColor = 0xffcc00;
        }
    }

    /** A brief reward close-up uses the SAME PNG as the normal fish sprite. */
    showCatchReveal(fishData, isBossCatch = false) {
        if (!fishData || fishData.isSpecialItem ||
            (!isBossCatch && !fishData.voyage && !fishData.eventOnly && !['SR', 'SSR'].includes(fishData.grade))) return null;

        if (this.catchReveal) {
            this.catchReveal.image?.destroy();
            this.catchReveal.backdrop?.destroy();
            this.catchReveal = null;
        }
        const x = this.scale.width / 2;
        const y = (this.openWater.top + this.openWater.bottom) / 2;
        const targetWidth = Math.min(this.scale.width * 0.62,
            getFishDisplayWidth(fishData, 'catch') * 1.05);
        const theme = getEventFishTheme(fishData);
        const ringColor = theme?.halo || (fishData.grade === 'SSR' ? 0xffd76b : 0x94dfff);
        const backdrop = this.add.ellipse(x, y, targetWidth * 1.35, targetWidth * 0.92,
            ringColor, 0.14).setStrokeStyle(3, ringColor, 0.78).setDepth(14);
        const image = this.add.image(x, y, this.getFishTextureKey(fishData))
            .setDepth(15).setAlpha(0);
        this.applyFishVisual(image, fishData, targetWidth, 'reward');
        backdrop.setDisplaySize(image.displayWidth * 1.24, image.displayHeight * 1.18);
        image.setScale(image.scaleX * 0.72, image.scaleY * 0.72);
        this.catchReveal = { image, backdrop };
        this.tweens.add({ targets: image, alpha: 1,
            scaleX: image.scaleX / 0.72, scaleY: image.scaleY / 0.72,
            duration: 280, ease: 'Back.easeOut' });
        this.tweens.add({ targets: [image, backdrop], alpha: 0, delay: 1100, duration: 430,
            onComplete: () => {
                image.destroy();
                backdrop.destroy();
                if (this.catchReveal?.image === image) this.catchReveal = null;
            } });
        return this.catchReveal;
    }

    showEventCatchEffect(fishData) {
        const theme = getEventFishTheme(fishData);
        if (!theme) return;
        const centerX = this.scale.width / 2;
        const centerY = this.scale.height / 2;
        const halo = this.add.ellipse(centerX, centerY, 110, 110,
            theme.halo, theme.alpha).setStrokeStyle(4, theme.halo, 0.86).setDepth(16);
        this.tweens.add({ targets: halo, scale: 3.4, alpha: 0,
            duration: 1100, ease: 'Sine.easeOut', onComplete: () => halo.destroy() });
        for (let i = 0; i < 5; i++) {
            const angle = (Math.PI * 2 * i) / 5;
            const spark = this.add.circle(centerX, centerY, i % 2 ? 5 : 7,
                i % 2 ? theme.glint : theme.spark, 0.92).setDepth(17);
            this.tweens.add({ targets: spark,
                x: centerX + Math.cos(angle) * 155, y: centerY + Math.sin(angle) * 155,
                alpha: 0, scale: 0.4, duration: 850,
                onComplete: () => spark.destroy() });
        }
    }

    successFishing() {
        const catchFeel = this.getCatchFeelProfile(this.currentFish);
        const rewardRoundId = this.fishingRoundId;
        this.gameState = 'REWARD';
        this.cleanupFishingRound({ clearTimers: false, resetCurrentFish: false, preserveState: true });
        this.gameState = 'REWARD';
        this.cameras.main.zoomTo(1, 300);
        this.clearDrawGuides(true);
        this.clearApproachPreview();
        this.uiElements.gaugeBg.setVisible(false);
        this.uiElements.gaugeBar.setVisible(false);
        this.uiElements.tensionBg.setVisible(false);
        this.uiElements.tensionBar.setVisible(false);
        this.uiElements.tensionWarn.setVisible(false);
        this.lure.setVisible(false);
        this.lineTension = 0;
        this.activeCatchBuff = null;


        // 蹂댁뒪 ??대㉧ ?④?
        if (this.uiElements.bossTimerText) this.uiElements.bossTimerText.setVisible(false);

        // ?쇰쾭 ????댁젣
        if (this.isFeverTime) this.endFeverTime();

        // ?곗냽 ?ㅽ뙣 珥덇린??+ 肄ㅻ낫 利앷?
        this.consecutiveFails = 0;
        window.gameManagers.playerModel.comboCount = (window.gameManagers.playerModel.comboCount || 0) + 1;
        const combo = window.gameManagers.playerModel.comboCount;

        // 蹂댁뒪???밸━ 泥섎━
        const pm = window.gameManagers.playerModel;
        let isBossCatch = false;
        let bossRewardMultiplier = 1;
        const bossFailedBefore = pm.bossFailed[this.region] || 0;
        let isBossRematchVictory = false;
        if (this.isBossFight) {
            pm.bossDefeated[this.region] = true;
            pm.bossDefeatedCount[this.region] = (pm.bossDefeatedCount[this.region] || 0) + 1;
            pm.unlockPraise(pm.bossDefeatedCount[this.region] === 1 ? 'first_boss_clear' : 'boss_rematch_win', { silent: true });
            pm.notify();
            isBossCatch = true;
            isBossRematchVictory = bossFailedBefore > 0;
            bossRewardMultiplier = this.getBossConfig().rewardMultiplier;
            this.isBossFight = false;
            this.bossVariant = 'normal';
        }

        // 肄ㅻ낫 UI ?쒖떆
        if (combo >= 2) {
            this.uiElements.comboText.setText(`콤보 x${combo}!`);
            this.uiElements.comboText.setVisible(true);
            this.tweens.add({
                targets: this.uiElements.comboText,
                scale: { from: 1.5, to: 1 },
                duration: 300,
                ease: 'Back.easeOut'
            });
        }

        // ?붾젮???쇰뱶諛?(?붾㈃ ?붾뱾由??ш쾶 + ?띿뒪??
        this.cameras.main.shake(catchFeel.biteShakeDuration, 0.02);
        this.cameras.main.flash(500, ...catchFeel.biteFlash);
        window.gameManagers.soundManager.playSuccess();

        // 留덉씪?ㅽ넠 吏꾨룞 (紐⑤컮??吏?먯떆)
        if (navigator.vibrate && (isBossCatch || this.currentFish.grade === 'SR' || this.currentFish.grade === 'SSR')) {
            navigator.vibrate([200, 100, 200]);
        }

        this.fish.setVisible(false);
        this.uiElements.instruction.setText(this.currentFish.photo
            ? `${this.currentFish.name} 발견!` : `${this.currentFish.name} 낚시 성공!`);
        this.showFloatingNotice(catchFeel.successNotice, '#ffe082', this.region === 4 ? 0.35 : 0.3);
        this.showEventCatchEffect(this.currentFish);
        this.showCatchReveal(this.currentFish, isBossCatch);

        // ?꾩떆 ?뚰떚????＝ (?ㅽ섏뼱 紐⑥뼇)
        const particles = this.add.particles(0, 0, 'dummy', {
            x: this.scale.width / 2,
            y: this.scale.height / 2,
            speed: { min: -400, max: 400 },
            angle: { min: 0, max: 360 },
            scale: { start: 2 * this.currentFish.scale, end: 0 },
            lifespan: 1000,
            blendMode: 'ADD',
            tint: [this.currentFish.color, 0xffffff]
        });

        // ??＝ ?뚰떚???띿뒪泥?(?섏? ??紐⑥뼇)
        const g = this.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0xffffff);
        g.fillCircle(8, 8, 8);
        g.generateTexture('particleTexture', 16, 16);
        particles.setTexture('particleTexture');

        particles.explode(catchFeel.particleCount); // ??踰??곕쑉由?

        // 臾쇨퀬湲?醫낅쪟???곕Ⅸ 湲곕낯 蹂댁긽
        const baseGold = this.currentFish.baseReward;

        let milestoneStoryData = null; // 留덉씪?ㅽ넠 ?ъ꽦 ???ъ깮???ㅽ넗由??곗씠??

        // ?꾧컧(PlayerModel)??異붽? 諛?留덉씪?ㅽ넠(5, 15, 30留덈━) 泥댄겕 (?밸퀎 ?꾩씠?쒖? ?쒖쇅)
        if (!this.currentFish.isSpecialItem && !this.maldivesZone) {
            window.gameManagers.playerModel.addFish(this.currentFish.id);

            const count = window.gameManagers.playerModel.fishCollection[this.currentFish.id];
            const fishId = this.currentFish.id;
            const fishName = this.currentFish.name;
            const model = window.gameManagers.playerModel;
            const missionResults = [
                model.progressDailyMission('catch_any', 1, { region: this.region, grade: this.currentFish.grade, fishId }, { silent: true }),
                model.progressDailyMission('catch_region', 1, { region: this.region, grade: this.currentFish.grade, fishId }, { silent: true }),
                model.progressDailyMission('catch_rare', 1, { region: this.region, grade: this.currentFish.grade, fishId }, { silent: true })
            ];
            if (missionResults.some((result) => result.changed.length > 0 || result.praiseUnlocked)) {
                model.notify();
                this.showDailyMissionFeedback(missionResults);
            }

            if (!model.fishMilestonesSeen[fishId]) {
                model.fishMilestonesSeen[fishId] = {};
            }

            let title = '';
            if (count === 5 && !model.fishMilestonesSeen[fishId][5]) {
                const titles5 = ['새싹 낚시꾼', '물결 친구', '첫 수집가', '낚시 유망주', '입문 강태공'];
                title = titles5[Math.floor(Math.random() * titles5.length)];
                model.fishMilestonesSeen[fishId][5] = true;
            } else if (count === 15 && !model.fishMilestonesSeen[fishId][15]) {
                const titles15 = ['베테랑 낚시꾼', '바다 탐험가', '수집 달인', '릴 감기 명수', '파도 챔피언'];
                title = titles15[Math.floor(Math.random() * titles15.length)];
                model.fishMilestonesSeen[fishId][15] = true;
                model.unlockPraise('aquarium_growth', { silent: true });
            } else if (count === 30 && !model.fishMilestonesSeen[fishId][30]) {
                const titles30 = ['전설의 낚시왕', '바다의 수호자', '수집 마스터', '황금 손', '파도 정복자'];
                title = titles30[Math.floor(Math.random() * titles30.length)];
                model.fishMilestonesSeen[fishId][30] = true;
                model.unlockPraise('aquarium_growth', { silent: true });
            }

            if (title !== '') {
                model.notify(); // ???
                if (count === 5) {
                    milestoneStoryData = [
                        { speaker: '상점 아저씨', portrait: 'char_shopkeeper', text: `허허, ${fishName}를 벌써 ${count}마리나 모았구나!\n오늘부터는 [ ${fishName} ${title} ] 라고 불러도 되겠는걸?` },
                        { speaker: '정우', portrait: 'char_jeongwoo', text: `우와, 이름이 정말 멋져요! 더 많이 잡아서 더 근사한 칭호도 받을래요!` }
                    ];
                } else if (count === 15) {
                    milestoneStoryData = [
                        { speaker: '아빠', portrait: 'char_dad', text: `정우가 잡은 ${fishName} 이야기가 동네에 자자하단다.\n이제 [ ${fishName} ${title} ] 라고 불러도 손색이 없겠구나!` },
                        { speaker: '정우', portrait: 'char_jeongwoo', text: `헤헤, 진짜 낚시꾼 같아졌나 봐요! 다음에도 더 멋지게 잡아 볼게요!` }
                    ];
                } else if (count === 30) {
                    milestoneStoryData = [
                        { speaker: '세연', portrait: 'char_seyeon', text: `오빠, 이제 다들 오빠를 [ ${fishName} ${title} ] 라고 부른대! 진짜 전설 같아!` },
                        { speaker: '정우', portrait: 'char_jeongwoo', text: `좋았어! 여기서 멈추지 않고 더 많은 물고기를 만나 보겠어!` }
                    ];
                }
            } else if (count === 1 && FIRST_CATCH_STORIES[fishId]) {
                // 泥??띾뱷 ???
                milestoneStoryData = FIRST_CATCH_STORIES[fishId];
            }

            // 蹂댁뒪 議곗슦 ??ш? 理쒖슦???곸슜 (留덉솗 1~3?뚯감)
            if (isBossCatch) {
                const bCount = pm.bossDefeatedCount[this.region];
                if (isBossRematchVictory) {
                    milestoneStoryData = this.getBossRematchStory();
                } else if (!this.currentFish.eventOnly && BOSS_STORIES[this.region] && bCount <= 3) {
                    const storyIndex = Math.min(bCount - 1, 2);
                    milestoneStoryData = BOSS_STORIES[this.region][storyIndex];
                }
            }
        }

        // 2珥?????＝ ?뚰떚???쒓굅 諛??댁쫰 ?곕룞
        this.trackRoundTimer(this.time.delayedCall(2000, async () => {
            if (!this.isCurrentRound(rewardRoundId) || !this.currentFish) {
                particles.destroy();
                return;
            }
            particles.destroy();

            let finalGold = baseGold;
            if (isBossCatch) {
                finalGold = Math.floor(finalGold * bossRewardMultiplier);
                this.showFloatingNotice(`보스 보상 x${bossRewardMultiplier.toFixed(1)}!`, '#ffb74d');
            }

            if (this.currentFish.isSpecialItem) {
                // ?밸퀎 ?꾩씠?쒖? ?댁쫰瑜?吏꾪뻾?섏? ?딄퀬 利됱떆 蹂댁긽 ?뱀? ?띿뒪???먯젙
                if (this.currentFish.id === 'item_treasure') {
                    this.uiElements.instruction.setText('대박! 황금 보물상자를 낚아 올렸어!');
                    this.cameras.main.flash(500, 255, 215, 0);
                    window.gameManagers.soundManager.playSuccess();
                } else if (this.currentFish.id === 'item_treasure_map') {
                    this.uiElements.instruction.setText('오! 보물 지도의 한 조각이야! 어디에 보물이 숨겨져 있을까?');
                    this.cameras.main.flash(500, 222, 184, 135);
                    window.gameManagers.soundManager.playSuccess();
                } else if (this.currentFish.id === 'item_pirates_sword') {
                    this.uiElements.instruction.setText('낡은 해적의 검이야... 뭔가 멋진데?');
                } else if (this.currentFish.id === 'item_pearl') {
                    this.uiElements.instruction.setText('와!! 엄청 큰 진주다! 엄마께 보여드려야지!');
                    this.cameras.main.flash(500, 255, 250, 240);
                    window.gameManagers.soundManager.playSuccess();
                } else if (this.currentFish.id === 'item_crown') {
                    this.uiElements.instruction.setText('전설의 해적왕 왕관이야!! 정말 대단해!');
                    this.cameras.main.flash(800, 255, 215, 0);
                    window.gameManagers.soundManager.playSuccess();
                } else if (this.currentFish.id === 'item_shoe') {
                    const shoeMessages = [
                        '어라? 조그만 신발이 걸렸네. 누가 잃어버린 걸까?',
                        '물고기인 줄 알았는데 신발이었어! 그래도 그냥 두면 안 되지.',
                        '파도에 떠밀려온 신발인가 봐. 바다가 조금 속상했겠다.',
                        '오늘은 신발을 건졌네. 쓰레기도 잘 챙기는 낚시꾼이 되어야지!',
                        '신발 한 짝이네? 주인을 다시 만날 수 있으면 좋겠다.'
                    ];
                    const randomMsg = shoeMessages[Math.floor(Math.random() * shoeMessages.length)];
                    this.uiElements.instruction.setText(randomMsg);
                } else if (this.currentFish.id === 'item_trash') {
                    const trashMessages = [
                        '앗, 빈 깡통이 낚였어. 바다를 더 깨끗하게 지켜야겠어!',
                        '반짝여서 기대했는데 쓰레기였네. 괜히 바다만 힘들었겠다.',
                        '물고기 대신 쓰레기가 걸렸어... 이러면 바다가 아프지.',
                        '이런, 아직도 바닷속에 쓰레기가 많구나. 그냥 지나치면 안 되겠어.',
                        '빈 병이 떠밀려왔네. 집에 가면 꼭 분리수거해야지!',
                        '누가 버린 포장지인가 봐. 물고기들이 놀랐겠다.',
                        '바다 요정이 봤으면 속상했을 거야. 내가 치워 줄게!',
                        '바다거북이 잘못 먹을 수도 있겠어. 쓰레기는 정말 위험해!',
                        '낡은 부품까지 흘러왔네. 바다가 쓰레기통이 되면 안 되지.',
                        '세연이랑 같이 바다 청소도 해 보면 좋겠다. 깨끗한 바다가 제일 멋져!'
                    ];
                    const randomMsg = trashMessages[Math.floor(Math.random() * trashMessages.length)];
                    this.uiElements.instruction.setText(randomMsg);
                }
            } else {
                // 지역 3/4는 기본 보너스 퀴즈를 맞춤법으로 진행하고, 지역 1/2는 기존 수학 퀴즈를 유지합니다.
                const quizResult = await this.showCatchBonusQuiz();
                if (!this.isCurrentRound(rewardRoundId) || !this.currentFish) return;
                let bonusQuizType = null;

                if (quizResult && quizResult.correct) {
                    const quizMissionResult = window.gameManagers.playerModel.progressDailyMission('quiz_correct', 1, { type: quizResult.type });
                    this.showDailyMissionFeedback([quizMissionResult]);
                    const quizBonusMultiplier = quizResult.multiplier ?? (quizResult.attempt === 2 ? 1.1 : 1.2);
                    finalGold = Math.floor(finalGold * quizBonusMultiplier);
                    this.cameras.main.flash(300, 255, 215, 0); // ?⑷툑???뚮옒??蹂대꼫???쇰뱶諛?

                    // 기본 맞춤법 퀴즈가 나온 지역에서는 추가 맞춤법을 중복으로 띄우지 않습니다.
                    if (quizResult.type === 'math') {
                        const bonusLearningQuizChance = this.region === 4 ? 0.50 : 0.35;
                        const quizTypeRoll = Math.random();
                        if (this.currentFish.grade !== 'N' && quizTypeRoll < bonusLearningQuizChance) {
                            bonusQuizType = quizTypeRoll < bonusLearningQuizChance / 2 ? 'typing' : 'spelling';
                        }
                    }
                } else if (quizResult && !quizResult.correct) {
                    // ?ㅻ떟 ??50% ??컧
                    // No penalty on a missed quiz; just continue without the bonus.
                    this.cameras.main.shake(300, 0.02); // ?ㅻ떟 ?쇰뱶諛??붾뱾由?
                }

                // ??댄븨 ?댁쫰 ?ㅽ뻾 (?섑븰 ?댁쫰 ?뺣떟 ??35% ?뺣쪧)
                if (bonusQuizType === 'typing') {
                    const typingResult = await window.gameManagers.uiManager.showTypingQuiz();
                    if (typingResult) {
                        const quizMissionResult = window.gameManagers.playerModel.progressDailyMission('quiz_correct', 1, { type: 'typing' });
                        this.showDailyMissionFeedback([quizMissionResult]);
                        // ??댄븨 ?댁쫰 ?뺣떟 ??湲곗〈 蹂댁긽媛?finalGold)??20% 異붽? ?곸듅 (蹂듬━ 怨꾩궛)
                        finalGold = Math.floor(finalGold * 1.2);
                        this.cameras.main.flash(300, 255, 20, 147); // ?묓겕???뚮옒??蹂대꼫???쇰뱶諛?
                    }
                } else if (bonusQuizType === 'spelling') {
                    const spellingResult = await window.gameManagers.uiManager.showSpellingQuiz();
                    if (spellingResult) {
                        const quizMissionResult = window.gameManagers.playerModel.progressDailyMission('quiz_correct', 1, { type: 'spelling' });
                        this.showDailyMissionFeedback([quizMissionResult]);
                        finalGold = Math.floor(finalGold * 1.2);
                        this.cameras.main.flash(300, 102, 205, 170);
                    }
                }
            }

            // --- Rod Luck 蹂대꼫??肄붿씤 二쇰㉧??---
            if (this.treasureIslandBuff && this.treasureIslandBuff.type === 'doubleReward' && this.treasureIslandBuff.remaining > 0) {
                finalGold = Math.floor(finalGold * 1.5);
                this.consumeTreasureIslandBuff();
                this.showFloatingNotice('보물섬 버프 발동! 이번 보상은 1.5배야!', '#ffd54f');
                this.cameras.main.flash(300, 255, 235, 59);
            }

            const rodLuckLevel = window.gameManagers.playerModel.stats.rodLuck;
            const bonusChance = rodLuckLevel * 0.05; // ?덈꺼??5% ?뺣쪧
            if (Math.random() < bonusChance) {
                const bonusGold = Phaser.Math.Between(20, 50 + rodLuckLevel * 10);
                finalGold += bonusGold;
                this.cameras.main.flash(200, 255, 255, 0);

                // 蹂대꼫???뚮┝ ?띿뒪??
                const bonusText = this.add.text(this.scale.width / 2, this.scale.height * 0.4, `럭키 코인 보너스! +${bonusGold}G`, {
                    fontSize: '36px', fontFamily: 'Arial', color: '#FFD700',
                    stroke: '#000000', strokeThickness: 5
                }).setOrigin(0.5).setDepth(50);
                this.tweens.add({
                    targets: bonusText,
                    y: bonusText.y - 80,
                    alpha: 0,
                    duration: 1500,
                    onComplete: () => bonusText.destroy()
                });
            }

            // ?꾩뿭 PlayerModel??怨⑤뱶 異붽?
            if (!this.isCurrentRound(rewardRoundId) || !this.currentFish) return;
            if (this.maldivesZone) {
                const fish = this.currentFish;
                const first = !pm.maldives.found?.[fish.id];
                const { event, level } = this.tide;
                const bonus = tideBonus(pm.maldives, this.castingBonus);
                finalGold += bonus;
                if (!pm.recordVoyageCatch(fish.id, finalGold)) {
                    this.resetFishing();
                    this.showFloatingNotice('저장하지 못했어. 다시 낚시하자!', '#ffd54f', 0.4);
                    return;
                }
                this.resetFishing();
                const extra = event ? `\n${event.name} +${bonus}G 포함` : '';
                const growth = this.tide.level > level ? `\n탐험 Lv.${this.tide.level} 달성!` : '';
                this.showFloatingNotice(`${first ? '첫 발견' : '다시 만남'} · +${finalGold}G${extra}${growth}`, '#ffe082', 0.41, '30px');
                if (first) {
                    const line = voyageStories[fish.id]?.[0]?.replace('|', ' · ');
                    if (line) this.showFloatingNotice(line, '#d2f6ff', 0.58, '26px');
                }
                return;
            }
            window.gameManagers.playerModel.addGold(finalGold);
            this.activeBait = null;
            const comboUnlocks = window.gameManagers.playerModel.processComboUnlocks();
            const stampUnlocks = window.gameManagers.playerModel.processCollectionStampUnlocks();
            console.log(`획득 골드: ${finalGold} (현재 총합: ${window.gameManagers.playerModel.gold})`);

            if (comboUnlocks.rewardTotal > 0) {
                window.gameManagers.uiManager?.showComboStickerCelebration(comboUnlocks.unlocked);
                this.showFloatingNotice(`조합 도감 완성! +${comboUnlocks.rewardTotal}G`, '#ffe082');
            }

            if (stampUnlocks.rewardTotal > 0) {
                const collectorTitle = window.gameManagers.playerModel.getCollectorTitle();
                window.gameManagers.uiManager?.showCollectionStampCelebration(stampUnlocks.unlocked, collectorTitle);
                this.showFloatingNotice(`수집 스탬프 획득! +${stampUnlocks.rewardTotal}G`, '#c8f7ff', 0.24, '24px');
            }

            // --- ?띾뱷 湲덉븸 ?뚮줈???띿뒪???좊땲硫붿씠??異붽? ---
            const floatingText = this.add.text(this.scale.width / 2, this.scale.height * 0.5, `+${finalGold}G`, {
                fontSize: '48px',
                fontFamily: 'Arial',
                color: '#FFD700',
                stroke: '#000',
                strokeThickness: 6,
                fontStyle: 'bold'
            }).setOrigin(0.5).setDepth(100);

            this.tweens.add({
                targets: floatingText,
                y: floatingText.y - 120,
                alpha: 0,
                duration: 1500,
                ease: 'Power2',
                onComplete: () => floatingText.destroy()
            });
            // ------------------------------------------

            this.updateGoalText();

            // --- 梨뺥꽣 吏꾪뻾 諛?以묎컙 ?대깽??泥댄겕 ---
            const model = window.gameManagers.playerModel;
            if (model.currentChapter <= 4) {
                if (model.checkChapterGoal()) {
                    // 紐⑺몴 ?ъ꽦 ??梨뺥꽣 ?꾪솚
                    this.triggerStoryTransition();
                    return;
                } else {
                    // 紐⑺몴?≪쓽 50% ?ъ꽦 ??以묎컙 寃⑸젮 ?대깽??(媛?梨뺥꽣蹂?1??
                    const goal = model.chapterGoals[model.currentChapter];
                    if (model.gold >= goal / 2 && !model.hasSeenMidChapterEvent[model.currentChapter]) {
                        model.hasSeenMidChapterEvent[model.currentChapter] = true;
                        model.notify(); // ???

                        let midStoryData = [];
                        if (model.currentChapter === 1) {
                            midStoryData = [
                                { speaker: '엄마', portrait: 'char_mom', text: '정우야, 벌써 목표의 절반까지 왔네. 차근차근 정말 잘하고 있어.' },
                                { speaker: '정우', portrait: 'char_jeongwoo', text: '좋아요! 이 흐름이면 다음 지역도 금방 갈 수 있을 것 같아요!' }
                            ];
                        } else if (model.currentChapter === 2) {
                            midStoryData = [
                                { speaker: '상점 아저씨', portrait: null, text: '허허, 절반쯤 왔구나. 손맛도 살아 있고 흐름도 아주 좋아!' },
                                { speaker: '정우', portrait: 'char_jeongwoo', text: '네! 이번엔 더 멋진 물고기까지 꼭 만나 볼게요!' }
                            ];
                        } else if (model.currentChapter === 3) {
                            midStoryData = [
                                { speaker: '세연', portrait: 'char_seyeon', text: '오빠, 이제 진짜 끝이 보이기 시작했어! 조금만 더 힘내자!' },
                                { speaker: '정우', portrait: 'char_jeongwoo', text: '응! 이 기세 그대로면 보물섬도 금방이야!' }
                            ];
                        } else if (model.currentChapter === 4) {
                            midStoryData = [
                                { speaker: '아빠', portrait: 'char_dad', text: '(전화) 정우야, 보물섬에선 끝까지 침착해야 한다. 무리하지 말고 조심해라!' },
                                { speaker: '정우', portrait: 'char_jeongwoo', text: '네, 아빠! 이번엔 더 신중하게 끝까지 해낼게요!' },
                                { speaker: '세연', portrait: 'char_seyeon', text: '오빠, 멋진 보물 찾으면 돌아와서 꼭 제일 먼저 보여 줘!' }
                            ];
                        }

                        // ?대깽?몃? 蹂닿퀬 ?????ㅼ떆 GameScene?쇰줈 ?뚯븘?ㅻ룄濡??ㅼ젙
                        this.scene.start('StoryScene', {
                            storyData: midStoryData,
                            nextScene: 'GameScene',
                            nextSceneData: { region: this.region }
                        });
                        return;
                    }
                }
            }

            // --- 蹂대Ъ???꾩슜 ?쒕뜡 ?대깽??(5% ?뺣쪧) ---
            if (this.region === 4 && !this.currentFish.isSpecialItem && Math.random() < 0.05) {
                this.triggerTreasureIslandEvent();
            }

            // --- 肄ㅻ낫 ?ㅽ넗由?---
            let comboStoryData = null;
            const cCount = window.gameManagers.playerModel.comboCount; // Use the updated comboCount

            if (cCount === 10) {
                comboStoryData = [
                    { speaker: '세연', portrait: 'char_seyeon', text: '오빠, 벌써 10번 연속 성공이야!\n오늘 손끝 감각이 완전 반짝반짝해!' },
                    { speaker: '정우', portrait: 'char_jeongwoo', text: '좋아! 이 리듬 그대로 한 마리도 놓치지 않을 거야!' }
                ];
            } else if (cCount === 20) {
                comboStoryData = [
                    { speaker: '아빠', portrait: 'char_dad', text: '우리 정우 대단하구나!\n20번 연속 성공이라니 집중력이 정말 훌륭하다!' },
                    { speaker: '정우', portrait: 'char_jeongwoo', text: '헤헤, 아빠한테 배운 대로 침착하게 하니까 더 잘돼요!' }
                ];
            } else if (cCount === 30) {
                comboStoryData = [
                    { speaker: '상점 아저씨', portrait: 'char_shopkeeper', text: '허허, 30연속 콤보라니...\n이쯤 되면 바다도 자네를 반기는 것 같구나.' },
                    { speaker: '정우', portrait: 'char_jeongwoo', text: '정말요? 그럼 오늘은 제가 바다 대표 선수예요!' }
                ];
            } else if (cCount >= 50 && cCount % 50 === 0) {
                comboStoryData = [
                    { speaker: '정우', portrait: 'char_jeongwoo', text: `우와!! ${cCount}콤보라니!\n오늘은 진짜 파도까지 내 편인 것 같아!` },
                    { speaker: '세연', portrait: 'char_seyeon', text: '오빠 너무 멋있어! 물고기들이 먼저 줄 서는 것 같아!' },
                    { speaker: '아빠', portrait: 'char_dad', text: '하하, 이 정도면 실력도 끈기도 모두 최고구나.' },
                    { speaker: '상점 아저씨', portrait: 'char_shopkeeper', text: '허허, 이런 기록은 오래오래 이야기로 남겠는걸.' }
                ];
            }

            // 留덉씪?ㅽ넠, 肄ㅻ낫 ???ㅽ넗由??대깽?멸? ?덉쑝硫????꾪솚 (蹂댁뒪/泥ル룄媛?蹂대떎 ?꾩닚??
            if (milestoneStoryData || comboStoryData) {
                this.scene.start('StoryScene', {
                    storyData: milestoneStoryData || comboStoryData,
                    nextScene: 'GameScene',
                    nextSceneData: { region: this.region }
                });
                return;
            }

            this.resetFishing();
        }));
    }

    failFishing(msg = '물고기가 도망가 버렸어...') {
        const failRoundId = this.fishingRoundId;
        this.cleanupFishingRound({ clearTimers: true, resetCurrentFish: false, preserveState: true });
        this.gameState = 'IDLE';
        this.tweens.killTweensOf(this.uiElements.exclamation);
        this.tweens.killTweensOf(this.lure);
        this.uiElements.exclamation.setVisible(false);
        this.lure.setVisible(false);
        this.fish.setVisible(false);
        this.clearDrawGuides(true);
        this.lineTension = 0;
        this.activeCatchBuff = null;
        this.activeBait = null;
        this.clearApproachFishes();
        this.clearApproachPreview();

        // UI 珥덇린??
        this.uiElements.gaugeBg.setVisible(false);
        this.uiElements.gaugeBar.setVisible(false);
        this.uiElements.tensionBg.setVisible(false);
        this.uiElements.tensionBar.setVisible(false);
        this.uiElements.tensionWarn.setVisible(false);


        // 蹂댁뒪 ??대㉧ ?④?
        if (this.uiElements.bossTimerText) this.uiElements.bossTimerText.setVisible(false);

        // 肄ㅻ낫 由ъ뀑
        window.gameManagers.playerModel.comboCount = 0;
        if (this.uiElements.comboText) this.uiElements.comboText.setVisible(false);

        if (this.isFeverTime) this.endFeverTime();
        this.consecutiveFails++;

        // 蹂댁뒪???⑤같 泥섎━
        const pm = window.gameManagers.playerModel;
        if (this.isBossFight) {
            pm.bossFailed[this.region] = (pm.bossFailed[this.region] || 0) + 1;
            pm.notify();
            this.isBossFight = false;
            this.bossVariant = 'normal';
        }

        // 吏??퀎 ?쒕뜡 ?ㅽ뙣 硫붿떆吏 ?앹꽦
        let finalMsg = msg;
        const randomChance = Math.random();

        // ??40% ?뺣쪧濡??뱀닔 硫붿떆吏 異쒕젰 (湲곗〈 硫붿떆吏媛 ?덉쓣 寃쎌슦)
        if (randomChance < 0.4) {
            if (this.region === 1) {
                const freshMessages = [
                    '민물고기가 재빨리 도망가 버렸어!',
                    '앗, 이번엔 타이밍이 조금 늦었어!',
                    '조금만 더 집중하면 바로 잡을 수 있어!',
                    '괜찮아! 다음엔 더 큰 물고기가 올 거야!',
                    '물살이 살짝 빨랐나 봐. 다음엔 더 침착하게 해 보자!',
                    '아쉽지만 감은 나쁘지 않았어. 조금만 더 다듬으면 돼!'
                ];
                finalMsg = freshMessages[Math.floor(Math.random() * freshMessages.length)];
            } else if (this.region === 2) {
                const coastMessages = [
                    '파도가 살짝 흔들려서 타이밍이 어긋났어!',
                    '연안 물고기가 재빠르게 옆으로 빠져나갔어!',
                    '괜찮아, 지금 감이면 다음엔 바로 잡을 수 있어!',
                    '아쉬웠지만 손맛은 느껴졌어. 한 번 더 도전하자!',
                    '바닷바람이 장난쳤나 봐. 다시 차분하게 던져 보자!'
                ];
                finalMsg = coastMessages[Math.floor(Math.random() * coastMessages.length)];
            } else if (this.region === 3) {
                const deepSeaMessages = [
                    '먼 바다 물고기는 역시 만만치 않네!',
                    '조금만 더 버텼으면 잡을 수 있었는데 아쉬워!',
                    '깊은 바다 녀석답게 힘이 셌어. 다음엔 더 단단히 잡자!',
                    '아깝다! 그래도 흐름은 좋았어. 다시 한 번 해 보자!',
                    '파도는 거셌지만 실수는 아니었어. 다음엔 성공할 거야!'
                ];
                finalMsg = deepSeaMessages[Math.floor(Math.random() * deepSeaMessages.length)];
            } else if (this.region === 4) {
                const treasureMessages = [
                    '해적의 그림자가 물고기를 놀라게 했나 봐!',
                    '보물섬 바람이 오늘은 조금 심하네!',
                    '바다 깊은 곳의 기운이 방해한 것 같아!',
                    '보물섬 수호자가 한번 시험한 걸지도 몰라!',
                    '괜찮아! 다음엔 더 멋진 보물이 나타날 거야!',
                    '조금 아쉽지만, 보물섬은 원래 쉽게 마음을 열지 않지!',
                    '이번엔 놓쳤어도 괜찮아. 다음 파도엔 더 큰 기회가 올 거야!'
                ];
                finalMsg = treasureMessages[Math.floor(Math.random() * treasureMessages.length)];
            } else {
                const seaMessages = [
                    '아쉽지만 이번엔 놓쳤어!',
                    '괜찮아, 다음 물고기는 더 쉽게 잡을 수 있을 거야!',
                    '손끝 감각은 좋았어. 다시 던지면 바로 기회가 올 거야!'
                ];
                finalMsg = seaMessages[Math.floor(Math.random() * seaMessages.length)];
            }
        }

        // ?곗냽 ?ㅽ뙣 UI ?쇰뱶諛?
        if (this.consecutiveFails >= 2) {
            const warnText = this.consecutiveFails >= 3
                ? '다음 낚시에서는 FEVER 타임이 열릴지도 몰라!'
                : `연속 실패 ${this.consecutiveFails}번... 그래도 흐름은 다시 바꿀 수 있어!`;
            finalMsg += `\n${warnText}`;
        }

        if (window.gameManagers && window.gameManagers.uiManager) {
            window.gameManagers.uiManager.showFailModal(finalMsg);
        } else {
            this.uiElements.instruction.setText(finalMsg);
        }

        this.cameras.main.shake(300, 0.02);
        window.gameManagers.soundManager.playFail();

        this.trackRoundTimer(this.time.delayedCall(1500, () => {
            if (!this.isCurrentRound(failRoundId)) return;
            this.resetFishing();
        }));
    }


    updateGoalText() {
        if (!this.uiElements.goalText) {
            const isPhone = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 500px)').matches;
            this.uiElements.goalText = this.add.text(this.scale.width / 2, this.scale.height * (isPhone ? 0.11 : 0.15), '', {
                fontSize: isPhone ? '19px' : '24px', fontFamily: 'Arial', color: '#FFD700',
                stroke: '#000000', strokeThickness: 3
            }).setOrigin(0.5);
        }

        const model = window.gameManagers.playerModel;
        const currentGold = model.gold;
        if (this.maldivesZone) {
            const state = model.maldives;
            const progress = tideProgress(state);
            this.tide = { ...progress,
                tap: progress.speed * (state.gear?.glove ? 1.25 : 1),
                hold: progress.speed * (state.gear?.reel ? 1.2 : 1) };
            this.uiElements.goalText.setText(`Lv.${progress.level} · 도감 ${voyageCollected(state, this.maldivesZone)}/${voyagePool(this.maldivesZone).length}`);
            if (progress.event && this.gameState === 'IDLE') {
                this.uiElements.instruction.setText(`${progress.event.name} · ${progress.event.hint}`);
            }
            return;
        }

        // 紐⑤뱺 梨뺥꽣 ?대━??
        if (model.highestChapter > 4) {
            this.uiElements.goalText.setText('모든 챕터 완료! · 자유 낚시');
            return;
        }

        // ?꾩옱 ?뚮젅??以묒씤 吏??씠 ?꾩쭅 誘명빐湲??꾨줎?곗뼱 梨뺥꽣???뚮쭔 紐⑺몴 ?쒖떆
        if (this.region === model.currentChapter && model.currentChapter <= 4) {
            const goal = model.chapterGoals[model.currentChapter];
            const nextRegionNames = { 1: '연안 열기', 2: '먼 바다 열기', 3: '보물섬 열기', 4: '최종 목표' };
            const label = nextRegionNames[model.currentChapter] || '목표';
            const percent = Math.min(100, Math.floor((currentGold / goal) * 100));

            this.uiElements.goalText.setText(`목표 ${label}: ${currentGold} / ${goal} G (${percent}%)`);
        } else if (this.region < model.currentChapter) {
            // The phone already has a persistent goal bar; suppress repeated unlocked-area prose.
            const isPhone = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 500px)').matches;
            this.uiElements.goalText.setText(isPhone ? '' : '이미 연 지역이야. 편하게 낚시를 즐겨!');
        } else {
            this.uiElements.goalText.setText('');
        }
    }

    triggerStoryTransition() {
        this.gameState = 'STORY';
        const currentCh = window.gameManagers.playerModel.currentChapter;

        window.gameManagers.playerModel.advanceChapter();

        let storyData = [];
        let nextScene = 'IntroScene';

        if (currentCh === 1) {
            storyData = [
                { speaker: '세연', portrait: 'char_seyeon', text: '오빠, 오늘도 멋진 물고기 잡아 온 거지? 저녁이 벌써 기대돼!' },
                { speaker: '정우', portrait: 'char_jeongwoo', text: '그럼! 이제 연안으로 가서 더 멋진 물고기를 만나 보고 올게!' },
                { speaker: '엄마', portrait: 'char_mom', text: '연안은 민물보다 넓고 파도도 있으니, 더 침착하게 해야 해.' },
                { speaker: '정우', portrait: 'char_jeongwoo', text: '네, 엄마! 차분하게 해서 더 큰 물고기도 꼭 잡아 볼게요!' }
            ];
        } else if (currentCh === 2) {
            storyData = [
                { speaker: '세연', portrait: 'char_seyeon', text: '오빠, 이번에도 진짜 멋진 물고기를 잡았네! 완전 바다 영웅 같아!' },
                { speaker: '엄마', portrait: 'char_mom', text: '우리 정우, 이제는 바다가 낯설지 않은 진짜 탐험가 같구나.' },
                { speaker: '정우', portrait: 'char_jeongwoo', text: '좋아! 다음엔 더 멀리 나가서 전설 같은 물고기도 만나 볼래!' }
            ];
        } else if (currentCh === 3) {
            storyData = [
                { speaker: '수수께끼 목소리', portrait: null, text: '보물섬으로 향할 용기가 있는 자, 앞으로 나아오라...' },
                { speaker: '정우', portrait: 'char_jeongwoo', text: '누구지?! 멀리서 이상한 목소리가 들려왔어!' },
                { speaker: '수수께끼 목소리', portrait: null, text: '깊은 바다를 견뎌 낸 낚시꾼만이 보물섬에 닿을 수 있다...' },
                { speaker: '세연', portrait: 'char_seyeon', text: '오빠, 보물섬이라니! 진짜 마지막 모험이 시작되는 거야?' },
                { speaker: '정우', portrait: 'char_jeongwoo', text: '응! 여기까지 왔으니 끝까지 가 봐야지. 마지막 모험을 시작하자!' }
            ];
        } else if (currentCh === 4) {
            storyData = [
                { speaker: '정우', portrait: 'char_jeongwoo', text: '해냈다! 보물섬의 모든 시련을 끝까지 이겨 냈어!!' },
                { speaker: '아빠', portrait: 'char_dad', text: '정우야, 여기까지 오다니 정말 대단하구나. 아빠가 다 뿌듯하다!' },
                { speaker: '정우', portrait: 'char_jeongwoo', text: '아빠! 황금 물고기까지 만났어요! 아직도 꿈만 같아요!' },
                { speaker: '엄마', portrait: 'char_mom', text: '우리 정우가 이렇게 씩씩하고 멋지게 해낼 줄 알았어.' },
                { speaker: '세연', portrait: 'char_seyeon', text: '오빠 최고야!! 이제 진짜 전설의 낚시왕이라고 불러도 되겠다!' },
                { speaker: '아빠', portrait: 'char_dad', text: '하하, 이제 집으로 돌아가서 다 같이 크게 축하하자!' }
            ];
        }

        // 異뺥븯 硫붿떆吏 ?꾩슦湲?
        const celebrateText = this.add.text(this.scale.width / 2, this.scale.height / 2, '챕터 목표 달성!!', {
            fontSize: '80px', fontFamily: 'Arial', color: '#FFD700', stroke: '#FF0000', strokeThickness: 10
        }).setOrigin(0.5).setDepth(100);

        this.tweens.add({
            targets: celebrateText,
            scale: { from: 0, to: 1.2 },
            yoyo: true,
            duration: 1000,
            onComplete: () => {
                this.cameras.main.fadeOut(500, 0, 0, 0);
                this.cameras.main.once('camerafadeoutcomplete', () => {
                    // EndingScene?쇰줈 吏곹뻾 (梨뺥꽣 4 ?대━?댁떆)
                    if (currentCh === 4) {
                        this.scene.start('EndingScene');
                    } else {
                        this.scene.start('StoryScene', {
                            storyData: storyData,
                            nextScene: 'IntroScene',
                            nextSceneData: {}
                        });
                    }
                });
            }
        });
    }


    triggerTreasureIslandEvent() {
        const events = [
            {
                key: 'event_pirate',
                name: '해적선 발견',
                emoji: '🏴‍☠️',
                message: '해적선의 비밀 상자를 찾았어! 다음 보상은 1.5배야!',
                effect: () => {
                    this.treasureIslandBuff = { type: 'doubleReward', remaining: 1 };
                }
            },
            {
                key: 'event_octopus',
                name: '대왕 문어 습격',
                emoji: '🐙',
                message: '거대한 촉수가 길을 열어 줬어! 다음 포획은 3초 동안 자동으로 감겨!',
                effect: () => {
                    this.treasureIslandBuff = { type: 'gaugeImmunity', remaining: 1, duration: 3000 };
                }
            },
            {
                key: 'event_mermaid',
                name: '인어의 노래',
                emoji: '🧜',
                message: '신비한 노랫소리가 퍼졌어! 다음 한 번은 전설 물고기를 만날 확률이 크게 올라가!',
                effect: () => {
                    this.treasureIslandBuff = { type: 'ssrBoost', remaining: 1 };
                }
            },
            {
                key: 'event_rainbow',
                name: '무지개 출현',
                emoji: '🌈',
                message: '무지개 끝에서 행운이 쏟아졌어! 즉시 600G 획득!',
                effect: () => {
                    window.gameManagers.playerModel.addGold(600);
                    this.updateGoalText();
                }
            },
            {
                key: 'event_ghost',
                name: '유령선 조우',
                emoji: '👻',
                message: '으스스한 안개가 감싸 줬어! 다음 포획은 4초 동안 자동으로 감겨!',
                effect: () => {
                    this.treasureIslandBuff = { type: 'gaugeImmunity', remaining: 1, duration: 4000 };
                }
            }
        ];

        const event = events[Math.floor(Math.random() * events.length)];
        window.gameManagers.playerModel.registerEventCard(event.key);
        event.effect();

        const eventText = this.add.text(
            this.scale.width / 2,
            this.scale.height * 0.38,
            `${event.emoji} ${event.name}\n${event.message}`,
            {
                fontSize: '28px',
                fontFamily: 'Arial',
                color: '#FFD700',
                stroke: '#000000',
                strokeThickness: 6,
                fontStyle: 'bold',
                align: 'center',
                wordWrap: { width: this.scale.width * 0.82 }
            }
        ).setOrigin(0.5).setDepth(100);

        this.cameras.main.flash(400, 255, 215, 0);
        window.gameManagers.soundManager.playSuccess();

        this.tweens.add({
            targets: [eventText],
            alpha: 0,
            y: eventText.y - 50,
            duration: 1000,
            delay: 2000,
            onComplete: () => { eventText.destroy(); }
        });
    }

    resetFishing() {
        this.cleanupFishingRound({ clearTimers: true, resetCurrentFish: true, preserveState: true });
        this.gameState = 'IDLE';
        this.catchGauge = 0;
        this.currentFish = null;
        this.lineTension = 0;
        this.activeCatchBuff = null;
        this.bossVariant = 'normal';
        this.isCharging = false;
        this.clearDrawGuides(true);
        const regionNames = { 1: "민물", 2: "연안", 3: "먼 바다", 4: "보물섬" };
        this.uiElements.instruction.setText(`${this.maldivesZone ? voyageZoneName(this.maldivesZone) : regionNames[this.region]}에서 낚시를 시작해 보자!`);
        this.updateGoalText();
        this.uiElements.gaugeBg.setVisible(false);
        this.uiElements.gaugeBar.setVisible(false);
        this.uiElements.tensionBg.setVisible(false);
        this.uiElements.tensionBar.setVisible(false);
        this.uiElements.tensionWarn.setVisible(false);
        if (this.uiElements.bossTimerText) this.uiElements.bossTimerText.setVisible(false);


        // 怨쇰뀅 ?뚰듃 ?ㅼ떆 ?쒖떆 (?꾩튂 ?ъ꽕??
        // 怨쇰뀅 ?ъ꽕??(repositionTargetRing???뚯븘??諛곗뿴??媛깆떊?섍퀬 ?붾㈃???쒖떆??
        this.repositionTargetRing();
    }

    update(time, delta) {
        this.updateWeeklyEventAtmosphere(time, delta);

        // 臾쇨퀬湲??ㅻ（???대룞
        if (this.wanderingFishes) {
            const bounds = {};
            this.wanderingFishes.forEach(fish => {
                const margin = fish.displayHeight / 2 + 8;
                bounds.minY = this.openWater.top + margin;
                bounds.maxY = this.openWater.bottom - margin;
                advanceAmbientFish(fish, delta, time, bounds);
                const reveal = this.catchReveal?.image;
                const watching = this.gameState === 'CATCH' && this.currentFish?.photo;
                fish.setAlpha(watching ? 0.22 : reveal?.active ? 0.88 - 0.84 * reveal.alpha : 0.88);
                const halfWidth = fish.displayWidth / 2;
                if ((fish.direction === 1 && fish.x > this.scale.width + halfWidth) ||
                    (fish.direction === -1 && fish.x < -halfWidth)) {
                    const fData = this.pickFish(0, this.region, 1, 0, 1, { avoidSpecialItems: true });
                    this.applyFishVisual(fish, fData, getFishDisplayWidth(fData, 'water'));
                    fish.setTint(0xe1f4fa).setAlpha(0.88);
                    fish.motion = makeAmbientMotion(fData);
                    fish.x = fish.direction === 1 ? -fish.displayWidth / 2 : this.scale.width + fish.displayWidth / 2;
                    const nextMargin = fish.displayHeight / 2 + 8;
                    fish.y = Phaser.Math.Between(Math.ceil(this.openWater.top + nextMargin),
                        Math.floor(this.openWater.bottom - nextMargin));
                    fish.motion.baseY = fish.y;
                    fish.direction = Math.random() > 0.5 ? 1 : -1;
                    fish.flipX = fish.direction === 1;
                }
            });
        }

        if (this.gameState === 'CATCH') {
            if (this.catchAssist) this.catchAssist.elapsedMs += delta;
            // 蹂댁뒪 ???由щ컠 泥섎━
            if (this.isBossFight) {
                this.uiElements.bossTimerText.setText('보스 도전 · 쉬어도 괜찮아!');
                this.uiElements.bossTimerText.setVisible(true);
            }

            // --- Fever Time ??대㉧ ---
            if (this.isFeverTime) {
                this.feverTimeRemaining -= delta;
                if (this.feverTimeRemaining <= 0) {
                    this.endFeverTime();
                }
            }

            // ?쇰쾭 ??꾩씠 ?꾨땺 ?뚮쭔 寃뚯씠吏 ?섎씫
            const hasGaugeImmunity = !!(this.activeCatchBuff && this.activeCatchBuff.type === 'gaugeImmunity' && this.activeCatchBuff.duration > 0);
            if (hasGaugeImmunity) {
                this.catchGauge += this.catchMax * 0.05 * Math.min(delta, this.activeCatchBuff.duration) / 1000;
                this.activeCatchBuff.duration -= delta;
                if (this.activeCatchBuff.duration <= 0) {
                    this.activeCatchBuff = null;
                }
            }

            // A release pauses progress. Rare fish take longer, even with a slow tap cadence.
            if (this.miniGameType === 'mash' && this.input.activePointer.isDown) {
                const reel = window.gameManagers.playerModel.stats.reelSpeed || 1;
                const rate = holdRate(this.catchMax, reel, this.getCatchTapGain()) * (this.tide?.hold || 1);
                this.catchGauge += rate * Math.min(delta, 100) / 1000;
            }

            if (this.miniGameType === 'timing') {
                const speed = 0.5 * (delta / 1000); // 珥덈떦 0.5 ?대룞
                this.timingBarX += speed * this.timingBarDir;
                if (this.timingBarX > 1) { this.timingBarX = 1; this.timingBarDir = -1; }
                if (this.timingBarX < 0) { this.timingBarX = 0; this.timingBarDir = 1; }
            }

            if (this.catchGauge <= 0) {
                this.catchGauge = 0;
                // ?섎씫?댁꽌 0???섎㈃ ?볦묠
                this.cameras.main.zoomTo(1, 300);
                this.failFishing('아쉽게 놓치고 말았어...');
            } else if (this.catchGauge >= this.catchMax) {
                this.successFishing();
            } else {
                this.updateGaugeUI();
            }
        }

        // --- ?ㅽ뵆?쇱씤 ?싳떙以?洹몃━湲?(罹먮┃??~ 李? ---
        this.fishingLine.clear();
        if (this.lure && this.lure.visible && this.character) {
            const { x: rodTipX, y: rodTipY } = this.rodTip();
            const lureX = this.lure.x;
            const lureY = this.lure.y;

            // ?λ젰???곕씪 怨〓쪧 怨꾩궛 (0 = 吏곸꽑, 1 = ?ш쾶 ?섏뼱吏?
            const tension = this.lineTension;
            const midX = (rodTipX + lureX) / 2;
            const midY = (rodTipY + lureY) / 2;
            // ?λ젰???믪쑝硫??쒖쿂???꾨줈 ?섏뼱吏怨? 0?대㈃ 以묐젰???섑빐 ?꾨옒濡?泥섏쭚
            const sagAmount = tension > 0.1
                ? -60 * tension   // ?꾨줈 ?밴꺼吏?(??紐⑥뼇)
                : 30;              // 以묐젰 泥섏쭚
            const ctrlX = midX + (tension > 0.1 ? 20 * Math.sin(time * 0.01) : 0);
            const ctrlY = midY + sagAmount;

            // ???됱긽???λ젰???곕씪 蹂??(?곗깋 ??遺됱???
            const r = Math.floor(255);
            const g = Math.floor(255 * (1 - tension * 0.8));
            const b = Math.floor(255 * (1 - tension * 0.8));
            const lineColor = (r << 16) | (g << 8) | b;
            const lineWidth = 2 + tension * 3; // ?λ젰 ?믪쓣?섎줉 援듦쾶

            this.fishingLine.lineStyle(lineWidth, lineColor, 0.9);
            this.fishingLine.beginPath();
            this.fishingLine.moveTo(rodTipX, rodTipY);

            // Quadratic bezier curve濡??ㅽ뵆?쇱씤 ?쒕??덉씠??
            const steps = 20;
            for (let i = 1; i <= steps; i++) {
                const t = i / steps;
                // Quadratic bezier: B(t) = (1-t)^2*P0 + 2*(1-t)*t*P1 + t^2*P2
                const px = (1 - t) * (1 - t) * rodTipX + 2 * (1 - t) * t * ctrlX + t * t * lureX;
                const py = (1 - t) * (1 - t) * rodTipY + 2 * (1 - t) * t * ctrlY + t * t * lureY;
                this.fishingLine.lineTo(px, py);
            }
            this.fishingLine.strokePath();
        }
    }
}
