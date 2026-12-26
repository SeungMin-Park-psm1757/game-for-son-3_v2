import { voyageFish, voyagePool } from './MaldivesData.js?v=tide1';

export const travelGear = [
    { id: 'glove', name: '별 장갑', price: 300, info: '천천히 톡톡! 한 번에 25% 더 차요.' },
    { id: 'scope', name: '산호 망원경', price: 600, info: '같은 바다에서 두 번 겹치면 다음은 새 친구!' },
    { id: 'reel', name: '햇살 릴', price: 900, info: '꾹 누를 때 20% 빨라져요.' },
    { id: 'purse', name: '조개 지갑', price: 1200, info: '바다 행사마다 20G를 더 받아요.' }
];

export const tides = [
    { id: 'school', name: '은빛 행렬', hint: '못 본 친구가 있으면 먼저 와요!', gold: 40 },
    { id: 'moon', name: '달빛 파도', hint: '시작부터 절반이 차요!', gold: 50 },
    { id: 'pearl', name: '진주 찾기', hint: '동그라미 안쪽은 60G 더!', gold: 60 },
    { id: 'beacon', name: '등대 불빛', hint: '반짝! 귀한 친구가 더 잘 보여요!', gold: 70 }
];

export function tideProgress(state) {
    const total = voyageFish.reduce((sum, f) => {
        const n = state?.found?.[f.id];
        return sum + (Number.isSafeInteger(n) && n > 0 ? n : 0);
    }, 0);
    const level = Math.min(10, 1 + Math.floor(total / 4));
    const event = total % 3 === 2 ? tides[Math.floor(total / 3) % tides.length] : null;
    return { level, event, total, speed: 1 + (level - 1) * 0.03 };
}

// Only the actual encounter uses the guaranteed discovery, never the scenery.
export function discoveryPool(state, zone, event) {
    const all = voyagePool(zone);
    const limit = state.gear?.scope ? 2 : 3;
    if (event?.id === 'school' || state.repeats?.[zone] >= limit) {
        const fresh = all.filter(f => !state.found?.[f.id]);
        if (fresh.length) return fresh;
    }
    return all;
}

export function tideBonus(state, cast) {
    const { event, total } = tideProgress(state);
    if (!event) return 0;
    const precision = event.id === 'pearl' && cast >= 2 ? 60 : 0;
    const repeat = total >= tides.length * 3;
    return (repeat ? event.gold / 2 : event.gold) + precision + (state.gear?.purse ? 20 : 0);
}
