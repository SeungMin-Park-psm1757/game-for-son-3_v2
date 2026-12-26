import { zones, voyageFish, voyageCollected, stories } from '../data/MaldivesData.js?v=tide1';
import { artUrl } from '../utils/PaintedArt.js?v=tide1';
import { tideProgress, tides } from '../data/Tide.js?v=tide1';

const button = (id, label) => `<button data-action="${id}">${label}</button>`;
const faces = { '미루': 'char_miru', '세연': 'char_seyeon', '정우': 'char_jeongwoo' };
const memories = { pier: '첫 만남', roots: '숨바꼭질', blades: '물속 풀밭', stripes: '줄무늬', wake: '하얀 길', together: '우리 셋' };

export default class MaldivesScene extends Phaser.Scene {
    constructor() { super('MaldivesScene'); }
    create() {
        const { playerModel: model, uiManager: ui } = window.gameManagers;
        if (model.maldives.stage !== 'ticket') return this.scene.start('IntroScene');
        this.model = model;
        ui.persistentContainer.hidden = true;
        const root = document.createElement('section');
        root.id = 'voyage';
        document.body.appendChild(root);
        this.root = root;
        this.events.once('shutdown', () => {
            root.remove();
            ui.persistentContainer.hidden = false;
            ui.updatePersistentUI();
            ui.renderPersistentUI();
        });
        this.map();
    }
    screen(title, html, actions = {}) {
        this.root.innerHTML = `<div class="mv-stage"><div class="mv-view pier"><img class="mv-bg pier" src="assets/painted/maldives/pier.webp" alt=""></div>
            <header>${button('home','집으로')}<b>${title}</b>${button('map','지도')}</header>${html}</div>`;
        const handlers = { home: () => this.scene.start('IntroScene'), map: () => this.map(), ...actions };
        for (const b of this.root.querySelectorAll('button')) b.onclick = handlers[b.dataset.action] || null;
    }
    map() {
        const s = this.model.maldives;
        const { level, total, event } = tideProgress(s);
        const next = event || tides[Math.floor(total / 3) % tides.length];
        const choices = zones.map(([id, name]) => button(id, `${name}　${voyageCollected(s,id)}/${voyageFish.filter(f=>f.id[0]===id).length}종`)).join('');
        const actions = Object.fromEntries(zones.map(([id]) => [id, () => this.scene.start('GameScene', { maldivesZone: id })]));
        this.screen('몰디브 낚시 여행', `<div class="mv-panel mv-map">
            <div class="mv-tide"><img src="assets/painted/tide/${next.id}.webp" alt="">
            <div><b>${event ? '지금' : (2 - total % 3) + '번 더 만나면'} · ${next.name}</b>
            <small>${next.hint}</small></div></div>
            <h2>어디에서 낚시할까?</h2>
            <p>탐험 Lv.${level} · ${level === 10 ? '최고 레벨' : '다음 레벨까지 ' + (4 - total % 4) + '번'}</p>
            ${choices}<div class="mv-links">${button('album', '여행 도감 ' + voyageCollected(s) + '/' + voyageFish.length)}
            ${button('talk', '미루와 이야기')}</div></div>`,
            { ...actions, album: () => this.album(), talk: () => this.talk('pier') });
    }
    // Replay is local to this screen. No story flags, rewards or travel gates.
    talk(id, index = 0, returnTo = () => this.map()) {
        const lines = stories[id];
        const [speaker, text] = lines[index].split('|');
        const last = index + 1 === lines.length;
        const next = last ? returnTo : () => this.talk(id, index + 1, returnTo);
        this.screen(memories[id] || voyageFish.find(f => f.id === id).name,
            `<div class="mv-conversation"><button data-action="focus" aria-label="얼굴 크게 보기" aria-pressed="false">
            <img src="${artUrl(faces[speaker])}" alt="${speaker}"></button>
            <div class="mv-line"><b>${speaker}　${index + 1}/${lines.length}</b><p>${text}</p>
            <div class="mv-links">${button('close','그만 보기')}${button('next',last ? '다 봤어!' : '다음 ▸')}</div></div></div>`,
            { next, close: returnTo, focus: e => {
                const b = e.currentTarget;
                const large = b.getAttribute('aria-pressed') !== 'true';
                b.setAttribute('aria-pressed', String(large));
                b.setAttribute('aria-label', large ? '얼굴 작게 보기' : '얼굴 크게 보기');
            } });
    }
    album(scroll = 0) {
        const s = this.model.maldives;
        const actions = {};
        const replay = (id, title) => {
            actions[id] = () => {
                const y = this.root.querySelector('.mv-album').scrollTop;
                this.talk(id, 0, () => this.album(y));
            };
            return button(id, title);
        };
        const entries = voyageFish.map(f => s.found?.[f.id] ? `<article><img src="${artUrl(f.id)}" alt=""><div>
            <b>${f.name} · ${s.found[f.id]}회 ${f.photo ? '관찰' : '낚시'}</b><small>${f.latin}</small>${f.info}
            ${replay(f.id, '대화 보기')}</div></article>` :
            `<article>？　${zones.find(z => z[0] === f.id[0])[1]}</article>`).join('');
        this.screen('여행 도감', `<div class="mv-panel mv-album"><h2>${voyageCollected(s)} / ${voyageFish.length}종</h2>
            <details><summary>지난 여행 이야기 · 6편</summary><div class="mv-links">
            ${Object.entries(memories).map(([id,name]) => replay(id,name)).join('')}</div></details>${entries}</div>`, actions);
        this.root.querySelector('.mv-album').scrollTop = scroll;
    }
}
