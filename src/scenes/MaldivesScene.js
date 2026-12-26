import { zones, voyageFish, voyageCollected, stories } from '../data/MaldivesData.js?v=freeplay2';
const art = id => 'assets/painted/maldives/' + id + '.webp';
const button = (id, label) => `<button data-action="${id}">${label}</button>`;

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
        this.root.innerHTML = `<div class="mv-stage"><div class="mv-view pier"><img class="mv-bg pier" src="${art('pier')}" alt=""></div>
            <header>${button('home','집으로')}<b>${title}</b>${button('map','지도')}</header>${html}</div>`;
        const handlers = { home: () => this.scene.start('IntroScene'), map: () => this.map(), ...actions };
        for (const b of this.root.querySelectorAll('button')) b.onclick = handlers[b.dataset.action] || null;
    }
    map() {
        const s = this.model.maldives;
        const choices = zones.map(([id, name]) => button(id, `${name}　${voyageCollected(s,id)}/${voyageFish.filter(f=>f.id[0]===id).length}종`)).join('');
        const actions = Object.fromEntries(zones.map(([id]) => [id, () => this.scene.start('GameScene', { maldivesZone: id })]));
        this.screen('몰디브 낚시 여행', `<div class="mv-panel mv-map">
            <h2>어디에서 낚시할까?</h2><p>네 바다를 자유롭게 오가며 직접 낚시해 봐!</p>${choices}
            ${button('album','여행 도감　' + voyageCollected(s) + ' / 20')}</div>`,
            { ...actions, album: () => this.album() });
    }
    album() {
        const s = this.model.maldives;
        const entries = voyageFish.map(f => s.found?.[f.id] ? `<article><img src="${art(f.id)}" alt=""><div>
            <b>${f.name} · ${s.found[f.id]}회 발견</b><small>${f.latin}</small>${f.info}
            <small>${stories[f.id].map(line => line.replace('|', ': ')).join('<br>')}</small></div></article>` :
            `<article>？　${zones.find(z => z[0] === f.id[0])[1]}</article>`).join('');
        this.screen('여행 도감', `<div class="mv-panel mv-album"><h2>${voyageCollected(s)} / 20종</h2>${entries}</div>`);
    }
}
