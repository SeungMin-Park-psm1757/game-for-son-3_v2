import { travelGear } from '../data/Tide.js?v=tide1';
import { voyageFish } from '../data/MaldivesData.js?v=tide1';
import { saveGameData, loadGameData } from '../utils/Storage.js?v=tide1';
import {
    COMBO_BOOK_ENTRIES,
    getComboEntryById,
    getRecommendedComboGoalIds,
    isComboCompleted
} from '../data/ComboBookData.js';
import {
    getCollectorTitle,
    getUnlockedCollectionStamps,
    processCollectionStampUnlocks
} from '../data/CollectionStampData.js';
import {
    AQUARIUM_TANK_UPGRADES,
    SPECIAL_BAIT_BY_ID
} from '../data/LateGameContentData.js';
import {
    DAILY_MISSION_VERSION,
    createDailyMissions,
    doesDailyMissionMatch,
    getLocalDateKey,
    isMissionComplete
} from '../data/DailyMissionData.js';
import { PRAISE_ALBUM_BY_ID } from '../data/PraiseAlbumData.js';

export const GIFT_COST = 30000;
export const TRAVEL_REWARD = 1000;
export const TICKET_COST = 800;

function loadVoyage(data) {
    const state = data?.maldives;
    const chapter = data?.currentChapter;
    if ((chapter === 4 || chapter === 5) && data.highestChapter === chapter) {
        // Old saves recorded chapter 5 before the dialogue, or only a debit in chapter 4.
        if (state === undefined) return { version: 1, stage: chapter === 5 ? 'gift' : 'legacy' };
        if (state?.version === 1 && (
            (chapter === 4 && ['locked', 'legacy'].includes(state.stage)) ||
            (chapter === 5 && ['gift', 'seen', 'ticket'].includes(state.stage))
        )) return state;
        if (chapter === 5) return { version: 1, stage: 'gift' };
    }
    return { version: 1, stage: 'locked' };
}

const SAVE_KEY = 'fishingGameData';
const TUTORIAL_BOOST_DURATION_MS = 5 * 60 * 1000;

export default class PlayerModel {
    constructor() {
        const savedData = loadGameData(SAVE_KEY, null);
        const now = Date.now();

        if (savedData) {
            this.gold = savedData.gold ?? 0;
            this.stats = {
                rodPower: savedData.stats?.rodPower ?? 1,
                catchChance: savedData.stats?.catchChance ?? 1,
                reelSpeed: savedData.stats?.reelSpeed ?? 1,
                rodLuck: savedData.stats?.rodLuck ?? 1,
                focusRing: savedData.stats?.focusRing ?? 1
            };
            this.fishCollection = savedData.fishCollection || {};
            this.currentChapter = savedData.currentChapter || 1;
            this.highestChapter = savedData.highestChapter || 1;
            this.hasSeenFirstStory = savedData.hasSeenFirstStory || false;
            this.hasSeenMidChapterEvent = savedData.hasSeenMidChapterEvent || {};
            this.fishMilestonesSeen = savedData.fishMilestonesSeen || {};
            this.snacksPurchased = savedData.snacksPurchased || {};
            this.decorPurchased = savedData.decorPurchased || {};
            this.eventCards = savedData.eventCards || {};
            this.bossDefeated = savedData.bossDefeated || {};
            this.bossFailed = savedData.bossFailed || {};
            this.bossDefeatedCount = savedData.bossDefeatedCount || {};
            this.maxLevelCelebrated = savedData.maxLevelCelebrated || {};
            this.allMaxCelebrated = savedData.allMaxCelebrated || false;
            this.seyeonMaxEventSeen = savedData.seyeonMaxEventSeen || {};
            this.comboBook = savedData.comboBook || {};
            this.activeComboGoals = savedData.activeComboGoals || [];
            this.specialSnackFedCount = savedData.specialSnackFedCount || 0;
            this.snackUsageCounts = savedData.snackUsageCounts || {};
            this.specialSnackBehaviorsSeen = savedData.specialSnackBehaviorsSeen || {};
            this.aquariumMomentsSeen = savedData.aquariumMomentsSeen || {};
            this.collectionStamps = savedData.collectionStamps || {};
            this.baitInventory = savedData.baitInventory || {};
            this.selectedBaitId = savedData.selectedBaitId || null;
            this.baitUsageCounts = savedData.baitUsageCounts || {};
            this.aquariumTankLevel = savedData.aquariumTankLevel || 1;
            this.honorTrophies = savedData.honorTrophies || {};
            this.lastAquariumSnackAt = savedData.lastAquariumSnackAt || 0;
            this.lastAquariumVisitAt = savedData.lastAquariumVisitAt || 0;
            this.firstPlayStartedAt = savedData.firstPlayStartedAt || now;
            this.tutorialBoostEndsAt = savedData.tutorialBoostEndsAt ?? (this.firstPlayStartedAt + TUTORIAL_BOOST_DURATION_MS);
            this.dailyMissions = savedData.dailyMissions || null;
            this.praiseAlbum = savedData.praiseAlbum || null;
        } else {
            this.gold = 0;
            this.stats = {
                rodPower: 1,
                catchChance: 1,
                reelSpeed: 1,
                rodLuck: 1,
                focusRing: 1
            };
            this.fishCollection = {};
            this.currentChapter = 1;
            this.highestChapter = 1;
            this.hasSeenFirstStory = false;
            this.hasSeenMidChapterEvent = {};
            this.fishMilestonesSeen = {};
            this.snacksPurchased = {};
            this.decorPurchased = {};
            this.eventCards = {};
            this.bossDefeated = {};
            this.bossFailed = {};
            this.bossDefeatedCount = {};
            this.maxLevelCelebrated = {};
            this.allMaxCelebrated = false;
            this.seyeonMaxEventSeen = {};
            this.comboBook = {};
            this.activeComboGoals = [];
            this.specialSnackFedCount = 0;
            this.snackUsageCounts = {};
            this.specialSnackBehaviorsSeen = {};
            this.aquariumMomentsSeen = {};
            this.collectionStamps = {};
            this.baitInventory = {};
            this.selectedBaitId = null;
            this.baitUsageCounts = {};
            this.aquariumTankLevel = 1;
            this.honorTrophies = {};
            this.lastAquariumSnackAt = 0;
            this.lastAquariumVisitAt = 0;
            this.firstPlayStartedAt = now;
            this.tutorialBoostEndsAt = now + TUTORIAL_BOOST_DURATION_MS;
            this.dailyMissions = null;
            this.praiseAlbum = null;
        }

        this.maldives = loadVoyage(savedData);
        this.listeners = [];
        this.comboCount = 0;
        this.chapterGoals = {
            1: 2000,
            2: 5500,
            3: 13000,
            4: 26000
        };

        const lateGameStateChanged = this.normalizeLateGameState();
        const praiseStateChanged = this.normalizePraiseAlbum();
        const dailyMissionStateChanged = this.ensureDailyMissions();
        const goalStateChanged = this.ensureActiveComboGoals();
        const needsMigrationSave = !savedData || savedData.maldives !== this.maldives ||
            savedData.firstPlayStartedAt === undefined ||
            savedData.tutorialBoostEndsAt === undefined ||
            savedData.comboBook === undefined ||
            savedData.activeComboGoals === undefined ||
            savedData.specialSnackFedCount === undefined ||
            savedData.snackUsageCounts === undefined ||
            savedData.specialSnackBehaviorsSeen === undefined ||
            savedData.aquariumMomentsSeen === undefined ||
            savedData.collectionStamps === undefined ||
            savedData.baitInventory === undefined ||
            savedData.selectedBaitId === undefined ||
            savedData.baitUsageCounts === undefined ||
            savedData.aquariumTankLevel === undefined ||
            savedData.honorTrophies === undefined ||
            savedData.lastAquariumSnackAt === undefined ||
            savedData.lastAquariumVisitAt === undefined ||
            savedData.dailyMissions === undefined ||
            savedData.praiseAlbum === undefined ||
            lateGameStateChanged ||
            praiseStateChanged ||
            dailyMissionStateChanged ||
            goalStateChanged;

        if (needsMigrationSave) {
            this.persist();
        }
    }

    subscribe(callback) {
        this.listeners.push(callback);
    }

    persist() {
        return saveGameData(SAVE_KEY, {
            maldives: this.maldives,
            gold: this.gold,
            stats: this.stats,
            fishCollection: this.fishCollection,
            currentChapter: this.currentChapter,
            highestChapter: this.highestChapter,
            hasSeenFirstStory: this.hasSeenFirstStory,
            hasSeenMidChapterEvent: this.hasSeenMidChapterEvent,
            fishMilestonesSeen: this.fishMilestonesSeen,
            snacksPurchased: this.snacksPurchased,
            decorPurchased: this.decorPurchased,
            eventCards: this.eventCards,
            bossDefeated: this.bossDefeated,
            bossFailed: this.bossFailed,
            bossDefeatedCount: this.bossDefeatedCount,
            maxLevelCelebrated: this.maxLevelCelebrated,
            allMaxCelebrated: this.allMaxCelebrated,
            seyeonMaxEventSeen: this.seyeonMaxEventSeen,
            comboBook: this.comboBook,
            activeComboGoals: this.activeComboGoals,
            specialSnackFedCount: this.specialSnackFedCount,
            snackUsageCounts: this.snackUsageCounts,
            specialSnackBehaviorsSeen: this.specialSnackBehaviorsSeen,
            aquariumMomentsSeen: this.aquariumMomentsSeen,
            collectionStamps: this.collectionStamps,
            baitInventory: this.baitInventory,
            selectedBaitId: this.selectedBaitId,
            baitUsageCounts: this.baitUsageCounts,
            aquariumTankLevel: this.aquariumTankLevel,
            honorTrophies: this.honorTrophies,
            lastAquariumSnackAt: this.lastAquariumSnackAt,
            lastAquariumVisitAt: this.lastAquariumVisitAt,
            firstPlayStartedAt: this.firstPlayStartedAt,
            tutorialBoostEndsAt: this.tutorialBoostEndsAt,
            dailyMissions: this.dailyMissions,
            praiseAlbum: this.praiseAlbum
        });
    }

    notify() {
        this.listeners.forEach((callback) => callback(this));
        this.persist();
    }

    normalizeLateGameState() {
        let changed = false;
        const ensurePlainObject = (value) => {
            if (!value || typeof value !== 'object' || Array.isArray(value)) {
                changed = true;
                return {};
            }
            return value;
        };

        this.baitInventory = ensurePlainObject(this.baitInventory);
        this.baitUsageCounts = ensurePlainObject(this.baitUsageCounts);
        this.honorTrophies = ensurePlainObject(this.honorTrophies);

        Object.keys(this.baitInventory).forEach((baitId) => {
            const count = Number(this.baitInventory[baitId]) || 0;
            if (!SPECIAL_BAIT_BY_ID[baitId] || count <= 0) {
                delete this.baitInventory[baitId];
                changed = true;
            } else if (this.baitInventory[baitId] !== count) {
                this.baitInventory[baitId] = count;
                changed = true;
            }
        });

        if (this.selectedBaitId && (!SPECIAL_BAIT_BY_ID[this.selectedBaitId] || (this.baitInventory[this.selectedBaitId] || 0) <= 0)) {
            this.selectedBaitId = null;
            changed = true;
        }

        const maxTankLevel = AQUARIUM_TANK_UPGRADES.length;
        const normalizedTankLevel = Math.max(1, Math.min(maxTankLevel, Number(this.aquariumTankLevel) || 1));
        if (this.aquariumTankLevel !== normalizedTankLevel) {
            this.aquariumTankLevel = normalizedTankLevel;
            changed = true;
        }

        return changed;
    }

    normalizePraiseAlbum() {
        let changed = false;

        if (!this.praiseAlbum || typeof this.praiseAlbum !== 'object' || Array.isArray(this.praiseAlbum)) {
            this.praiseAlbum = {
                unlockedPraiseIds: [],
                seenAt: {}
            };
            return true;
        }

        if (!Array.isArray(this.praiseAlbum.unlockedPraiseIds)) {
            this.praiseAlbum.unlockedPraiseIds = [];
            changed = true;
        }

        if (!this.praiseAlbum.seenAt || typeof this.praiseAlbum.seenAt !== 'object' || Array.isArray(this.praiseAlbum.seenAt)) {
            this.praiseAlbum.seenAt = {};
            changed = true;
        }

        const normalizedPraiseIds = [...new Set(this.praiseAlbum.unlockedPraiseIds)]
            .filter((praiseId) => !!PRAISE_ALBUM_BY_ID[praiseId]);
        if (
            normalizedPraiseIds.length !== this.praiseAlbum.unlockedPraiseIds.length ||
            normalizedPraiseIds.some((praiseId, index) => praiseId !== this.praiseAlbum.unlockedPraiseIds[index])
        ) {
            changed = true;
        }
        this.praiseAlbum.unlockedPraiseIds = normalizedPraiseIds;

        return changed;
    }

    ensureDailyMissions(date = new Date()) {
        const dateKey = getLocalDateKey(date);
        const isValidMissionList = Array.isArray(this.dailyMissions?.missions) && this.dailyMissions.missions.length === 3;

        if (
            !this.dailyMissions ||
            this.dailyMissions.version !== DAILY_MISSION_VERSION ||
            this.dailyMissions.dateKey !== dateKey ||
            !isValidMissionList
        ) {
            this.dailyMissions = {
                version: DAILY_MISSION_VERSION,
                dateKey,
                missions: createDailyMissions(this, dateKey)
            };
            return true;
        }

        return false;
    }

    unlockPraise(praiseId, options = {}) {
        if (!PRAISE_ALBUM_BY_ID[praiseId]) {
            return false;
        }

        this.normalizePraiseAlbum();
        if (this.praiseAlbum.unlockedPraiseIds.includes(praiseId)) {
            return false;
        }

        this.praiseAlbum.unlockedPraiseIds.push(praiseId);
        this.praiseAlbum.seenAt[praiseId] = getLocalDateKey();

        if (!options.silent) {
            this.notify();
        }
        return true;
    }

    maybeUnlockDailyMissionPraise(options = {}) {
        this.ensureDailyMissions();
        const allCompleted = (this.dailyMissions?.missions || []).length === 3 &&
            this.dailyMissions.missions.every((mission) => isMissionComplete(mission));

        if (!allCompleted) {
            return false;
        }

        return this.unlockPraise('daily_missions_all_done', options);
    }

    progressDailyMission(eventType, amount = 1, meta = {}, options = {}) {
        const regenerated = this.ensureDailyMissions();
        const changedMissions = [];
        const newlyCompleted = [];

        (this.dailyMissions?.missions || []).forEach((mission) => {
            if (mission.claimed || isMissionComplete(mission)) return;
            if (!doesDailyMissionMatch(mission, eventType, meta)) return;

            const beforeComplete = isMissionComplete(mission);
            mission.progress = Math.min(mission.target, (mission.progress || 0) + amount);
            changedMissions.push(mission);
            if (!beforeComplete && isMissionComplete(mission)) {
                newlyCompleted.push(mission);
            }
        });

        const praiseUnlocked = newlyCompleted.length > 0
            ? this.maybeUnlockDailyMissionPraise({ silent: true })
            : false;

        if ((regenerated || changedMissions.length > 0 || praiseUnlocked) && !options.silent) {
            this.notify();
        }

        return {
            changed: changedMissions,
            newlyCompleted,
            praiseUnlocked
        };
    }

    claimDailyMission(missionId) {
        this.ensureDailyMissions();
        const mission = (this.dailyMissions?.missions || []).find((item) => item.id === missionId);
        if (!mission || mission.claimed || !isMissionComplete(mission)) {
            return { success: false, mission: mission || null, rewardGold: 0 };
        }

        const rewardGold = Math.max(0, Number(mission.rewardGold) || 0);
        mission.claimed = true;
        this.gold += rewardGold;
        const praiseUnlocked = this.maybeUnlockDailyMissionPraise({ silent: true });
        this.notify();
        return { success: true, mission, rewardGold, praiseUnlocked };
    }

    checkChapterGoal() {
        if (this.currentChapter > 4) return false;
        const goal = this.chapterGoals[this.currentChapter];
        return this.gold >= goal;
    }

    advanceChapter() {
        if (this.currentChapter <= 4) {
            if (this.currentChapter === 4) this.maldives.stage = 'gift';
            this.currentChapter += 1;
            if (this.currentChapter > this.highestChapter) {
                this.highestChapter = this.currentChapter;
            }
            this.notify();
        }
    }

    // Save the chapter, payment and entitlement together before updating the HUD.
    transitionVoyage(action) {
        const { stage } = this.maldives;
        const gift = this.currentChapter === 4 && this.highestChapter === 4;
        let next, delta;
        if (action === 'buyGift' && gift && ['locked', 'legacy'].includes(stage)) {
            next = 'gift';
            delta = -GIFT_COST;
        } else if (action === 'restoreGift' && gift && stage === 'legacy') {
            next = 'gift';
            delta = 0;
        } else if (action === 'finish' && stage === 'gift' && this.currentChapter === 5) {
            next = 'seen';
            delta = TRAVEL_REWARD;
        } else if (action === 'buyTicket' && stage === 'seen' && this.currentChapter === 5) {
            next = 'ticket';
            delta = -TICKET_COST;
        } else {
            return false;
        }
        if (!Number.isSafeInteger(this.gold) || this.gold + delta < 0) return false;
        const previous = { gold: this.gold, currentChapter: this.currentChapter,
            highestChapter: this.highestChapter, maldives: this.maldives };
        this.currentChapter = this.highestChapter = 5;
        this.maldives = { ...this.maldives, stage: next };
        this.gold += delta;
        if (!this.persist()) {
            Object.assign(this, previous);
            return false;
        }
        this.listeners.forEach((callback) => callback(this));
        return true;
    }

    buyTravelGear(id) {
        const item = travelGear.find(entry => entry.id === id);
        const old = this.maldives;
        if (!item || old.stage !== 'ticket' || old.gear?.[id] ||
            !Number.isSafeInteger(this.gold) || this.gold < item.price) return false;
        this.maldives = { ...old, gear: { ...old.gear, [id]: true } };
        this.gold -= item.price;
        if (!this.persist()) {
            this.gold += item.price;
            this.maldives = old;
            return false;
        }
        this.listeners.forEach(callback => callback(this));
        return true;
    }

    // Settle discovery and coins in one write. Do not touch mainland fish counts,
    // legacy photo/story progress, or the one-time ticket entitlement.
    recordVoyageCatch(fishId, gold) {
        if (this.maldives.stage !== 'ticket' || !voyageFish.some(f => f.id === fishId) ||
            !Number.isSafeInteger(gold) || gold < 0 || !Number.isSafeInteger(this.gold + gold)) return false;
        const old = this.maldives, oldGold = this.gold;
        const found = { ...(old.found || {}) };
        const zone = fishId[0];
        const repeats = { ...old.repeats };
        repeats[zone] = found[fishId] ? Math.min(3, (repeats[zone] || 0) + 1) : 0;
        found[fishId] = (found[fishId] || 0) + 1;
        this.maldives = { ...old, found, zone, repeats };
        this.gold += gold;
        if (!this.persist()) {
            this.maldives = old; this.gold = oldGold;
            return false;
        }
        this.listeners.forEach(callback => callback(this));
        return true;
    }

    addGold(amount) {
        this.gold += amount;
        this.notify();
    }

    addFish(fishId) {
        if (!this.fishCollection[fishId]) {
            this.fishCollection[fishId] = 0;
        }
        this.fishCollection[fishId] += 1;
        this.notify();
    }

    isTutorialBoostActive() {
        return !!this.tutorialBoostEndsAt && Date.now() < this.tutorialBoostEndsAt;
    }

    upgradeStat(statName, cost) {
        const maxLevels = {
            rodPower: 20,
            catchChance: 10,
            reelSpeed: 20,
            rodLuck: 5,
            focusRing: 3
        };

        const currentLevel = this.stats[statName];
        if (currentLevel >= maxLevels[statName]) {
            return false;
        }

        if (this.gold >= cost && currentLevel !== undefined) {
            this.gold -= cost;
            this.stats[statName] += 1;
            this.notify();
            return true;
        }
        return false;
    }

    registerEventCard(cardId) {
        if (!this.eventCards[cardId]) {
            this.eventCards[cardId] = {
                discovered: true,
                firstSeenDate: new Date().toISOString(),
                count: 1
            };
        } else {
            this.eventCards[cardId].count = (this.eventCards[cardId].count || 0) + 1;
        }
        this.progressDailyMission('event_card', 1, { cardId }, { silent: true });
        this.unlockPraise('event_card_found', { silent: true });
        this.notify();
    }

    purchaseSnack(snackId, cost) {
        if (this.gold >= cost) {
            this.gold -= cost;
            this.snacksPurchased[snackId] = (this.snacksPurchased[snackId] || 0) + 1;
            this.notify();
            return true;
        }
        return false;
    }

    purchaseDecor(decorId, cost) {
        if (this.gold >= cost) {
            this.gold -= cost;
            this.decorPurchased[decorId] = (this.decorPurchased[decorId] || 0) + 1;
            this.notify();
            return true;
        }
        return false;
    }

    purchaseBait(baitId, cost) {
        if (this.gold >= cost) {
            this.gold -= cost;
            this.baitInventory[baitId] = (this.baitInventory[baitId] || 0) + 1;
            this.selectedBaitId = baitId;
            this.notify();
            return true;
        }
        return false;
    }

    selectBait(baitId) {
        if (!baitId) {
            this.selectedBaitId = null;
            this.notify();
            return true;
        }

        if ((this.baitInventory?.[baitId] || 0) <= 0) {
            return false;
        }

        this.selectedBaitId = baitId;
        this.notify();
        return true;
    }

    consumeSelectedBait() {
        const baitId = this.selectedBaitId;
        if (!baitId) {
            return null;
        }

        if ((this.baitInventory?.[baitId] || 0) <= 0) {
            this.selectedBaitId = null;
            this.notify();
            return null;
        }

        this.baitInventory[baitId] -= 1;
        if (this.baitInventory[baitId] <= 0) {
            delete this.baitInventory[baitId];
            this.selectedBaitId = null;
        }
        this.baitUsageCounts[baitId] = (this.baitUsageCounts[baitId] || 0) + 1;
        this.notify();
        return baitId;
    }

    purchaseAquariumTank(level, cost) {
        if (level <= (this.aquariumTankLevel || 1)) {
            return false;
        }

        if (level !== (this.aquariumTankLevel || 1) + 1) {
            return false;
        }

        if (this.gold >= cost) {
            this.gold -= cost;
            this.aquariumTankLevel = level;
            this.notify();
            return true;
        }
        return false;
    }

    purchaseHonorTrophy(trophyId, cost) {
        if (this.honorTrophies?.[trophyId]) {
            return false;
        }

        if (this.gold >= cost) {
            this.gold -= cost;
            this.honorTrophies[trophyId] = {
                purchasedAt: new Date().toISOString()
            };
            this.notify();
            return true;
        }
        return false;
    }

    consumeSnack(snackId, amount = 1) {
        if (!this.snacksPurchased[snackId] || this.snacksPurchased[snackId] < amount) {
            return false;
        }

        this.snacksPurchased[snackId] -= amount;
        if (this.snacksPurchased[snackId] <= 0) {
            delete this.snacksPurchased[snackId];
        }
        this.notify();
        return true;
    }

    useSnack(snackId, amount = 1) {
        if (!this.snacksPurchased[snackId] || this.snacksPurchased[snackId] < amount) {
            return false;
        }

        this.snacksPurchased[snackId] -= amount;
        if (this.snacksPurchased[snackId] <= 0) {
            delete this.snacksPurchased[snackId];
        }
        this.specialSnackFedCount += amount;
        this.snackUsageCounts[snackId] = (this.snackUsageCounts[snackId] || 0) + amount;
        this.lastAquariumSnackAt = Date.now();
        this.notify();
        return true;
    }

    useSpecialSnack(snackId, amount = 1) {
        return this.useSnack(snackId, amount);
    }

    getSnackUsageCount(snackId) {
        return this.snackUsageCounts?.[snackId] || 0;
    }

    markSnackBehaviorSeen(behaviorId) {
        if (this.specialSnackBehaviorsSeen[behaviorId]) {
            return false;
        }
        this.specialSnackBehaviorsSeen[behaviorId] = true;
        this.notify();
        return true;
    }

    markAquariumMomentSeen(momentId) {
        if (this.aquariumMomentsSeen[momentId]) {
            return false;
        }
        this.aquariumMomentsSeen[momentId] = true;
        if (['coralThemeStory', 'moonThemeStory', 'pirateThemeStory', 'homeSeaStory'].includes(momentId)) {
            this.unlockPraise('aquarium_decor_theme', { silent: true });
        }
        if (momentId === 'recognitionStory') {
            this.unlockPraise('aquarium_recognition', { silent: true });
        }
        this.notify();
        return true;
    }

    markAquariumVisit() {
        this.lastAquariumVisitAt = Date.now();
        this.persist();
    }

    getUnlockedDecorCount() {
        return Object.values(this.decorPurchased || {}).filter((count) => count > 0).length;
    }

    getUnlockedCollectionStamps() {
        return getUnlockedCollectionStamps(this);
    }

    getCollectorTitle() {
        return getCollectorTitle(this);
    }

    ensureActiveComboGoals(count = 3) {
        const validGoalIds = (this.activeComboGoals || []).filter((comboId) => {
            const entry = getComboEntryById(comboId);
            if (!entry) return false;
            return !(this.comboBook[comboId]?.discovered);
        });

        let changed = validGoalIds.length !== (this.activeComboGoals || []).length;
        const recommended = getRecommendedComboGoalIds(this, count);

        for (const comboId of recommended) {
            if (validGoalIds.length >= count) break;
            if (!validGoalIds.includes(comboId)) {
                validGoalIds.push(comboId);
                changed = true;
            }
        }

        const nextGoals = validGoalIds.slice(0, count);
        if (!changed && nextGoals.length === (this.activeComboGoals || []).length) {
            const oldGoals = this.activeComboGoals || [];
            changed = nextGoals.some((comboId, index) => comboId !== oldGoals[index]);
        }

        this.activeComboGoals = nextGoals;
        return changed;
    }

    processComboUnlocks() {
        const unlocked = [];
        let rewardTotal = 0;

        COMBO_BOOK_ENTRIES.forEach((entry) => {
            const alreadyDiscovered = !!this.comboBook[entry.id]?.discovered;
            if (alreadyDiscovered || !isComboCompleted(entry, this)) {
                return;
            }

            this.comboBook[entry.id] = {
                discovered: true,
                discoveredAt: new Date().toISOString(),
                reward: entry.reward
            };
            this.gold += entry.reward;
            rewardTotal += entry.reward;
            unlocked.push(entry);
        });

        const goalStateChanged = this.ensureActiveComboGoals();
        const comboMissionResult = unlocked.length > 0
            ? this.progressDailyMission('combo_reward', unlocked.length, {}, { silent: true })
            : { changed: [], newlyCompleted: [] };
        const praiseUnlocked = unlocked.length > 0
            ? this.unlockPraise('first_combo_complete', { silent: true })
            : false;

        if (unlocked.length > 0 || goalStateChanged || comboMissionResult.changed.length > 0 || praiseUnlocked) {
            this.notify();
        }

        return { unlocked, rewardTotal };
    }

    processCollectionStampUnlocks() {
        const result = processCollectionStampUnlocks(this);
        if (result.unlocked.length > 0) {
            this.notify();
        }
        return result;
    }

    cheatSetAllFish(fishIds, count = 8) {
        fishIds.forEach((fishId) => {
            this.fishCollection[fishId] = count;
        });
        this.notify();
    }
}
