import { zones, fish, stories, record, encounter, nextLine } from '../data/MaldivesData.js';
import { holdRate } from '../utils/FamilyPlay.js';

const art = id => 'assets/painted/maldives/' + id + '.webp';
const button = (id, label, disabled = false) =>
    `<button data-action="${id}" ${disabled ? 'disabled' : ''}>${label}</button>`;

export default class MaldivesScene extends Phaser.Scene {
    constructor() { super('MaldivesScene'); }

    create() {
        const { playerModel: model, uiManager: ui } = window.gameManagers;
        if (model.maldives.stage !== 'ticket') return this.scene.start('IntroScene');
        this.model = model;
        this.ui = ui;
        ui.persistentContainer.hidden = true;
        const root = document.createElement('section');
        root.id = 'voyage';
        document.body.appendChild(root);
        this.root = root;
        this.events.once('shutdown', () => {
            ui.updatePersistentUI();
            cancelAnimationFrame(this.frame);
            root.remove();
            ui.persistentContainer.hidden = false;
            ui.renderPersistentUI();
        });
        const state = model.maldives;
        this.zone = zones.find(z => z[0] === state.zone);

        if (!state.dialog) {
            this.save(s => Object.assign(s, { dialog: ['pier'], line: 0, photos: {},
                found: {}, seen: {}, duplicates: {} }), () => this.resumeTrip());
        } else this.resumeTrip();
    }

    save(change, done, gold = 0) {
        const old = this.model.maldives;
        const next = structuredClone(old);
        change(next);
        this.model.maldives = next;
        this.model.gold += gold;
        if (!this.model.persist()) {
            this.model.maldives = old;
            this.model.gold -= gold;
            this.error('저장하지 못했어.', () => this.save(change, done, gold));
            return;
        }
        done();
    }

    error(message, retry) {
        this.root.innerHTML = `<div class="mv-panel">${message}${button('retry','다시 시도')}${button('home','집으로')}</div>`;
        this.root.querySelector('button').onclick = retry;
        this.root.querySelector('[data-action=home]').onclick = () => this.scene.start('IntroScene');
    }

    screen(bg, title, html, actions = {}) {
        cancelAnimationFrame(this.frame);
        const root = this.root;
        root.innerHTML = `<div class="mv-stage">
            <div class="mv-view ${bg}"><img class="mv-bg ${bg}" src="${art(bg)}" alt=""></div>
            <header>${button('home','집으로')}<b>${title}</b>${button('map','지도')}</header>
            ${html}</div>`;
        const active = { home: () => this.scene.start('IntroScene'), map: () => this.map(), ...actions };
        for (const b of root.querySelectorAll('button')) {
            b.onclick = active[b.dataset.action] || null;
        }
        for (const img of root.querySelectorAll('img')) {
            img.onerror = () => {
                if (root.contains(img)) this.error('그림을 불러오지 못했어.', () => this.resumeTrip());
            };
        }
    }

    resumeTrip() {
        const s = this.model.maldives;
        if (s.dialog.length) this.talk();
        else this.map();
    }

    talk() {
        const s = this.model.maldives;
        const key = s.dialog[0];
        const [name, text] = stories[key][s.line].split('|');
        const item = fish.find(f => f.id === key);
        const base = ['pier', 'together'].includes(key) ? 'pier' : this.zone[0];
        this.screen(base, item?.name || '네 장의 사진', `
            ${item ? this.sprite(item, true) : ''}
            <button data-action="next" class="mv-talk">
            <img class="mv-face" src="${art(name === '미루' ? 'miru' : name === '세연' ? 'seyeon' : 'brother')}" alt="">
            <strong>${name}</strong>${text}<small>눌러서 다음으로 ›</small></button>`, {
            map: () => this.map(),
            next: () => this.save(n => nextLine(n), () => {
                if (this.model.maldives.dialog.length) this.talk();
                else if (key === 'together') this.memory();
                else if (item) this.play(this.zone);
                else this.map();
            })
        });
    }

    map() {
        const s = this.model.maldives;
        const count = Object.keys(s.photos).length;
        const actions = { album: () => this.album(), resume: () => this.talk(),
            together: () => s.seen.together ? this.memory() :
                this.save(n => n.dialog.push('together'), () => this.talk()) };
        const choices = zones.map(([id, label], index) => {
            const open = !index || s.seen[zones[index - 1][2]];
            actions[id] = () => this.play(zones[index]);
            return button(id, `${s.photos[id] ? '✓' : index + 1}　${label}${open ? '' : ' 🔒'}`, !open);
        }).join('');
        this.screen('pier', '몰디브 여행', `<div class="mv-panel mv-map">
            <h2>바다 사진 ${count} / 4</h2>
            ${s.dialog.length ? button('resume','이야기 이어 보기') : choices}
            ${s.seen.wake && !s.dialog.length ? button('together', s.seen.together ? '기념사진 보기' : '다 같이 찍기') : ''}
            ${button('album','여행 도감　'+Object.keys(s.found).length+' / 20')}
            </div>`, actions);
    }

    memory() {
        const s = this.model.maldives;
        this.screen('pier', '우리 셋이 웃은 날', `<div class="mv-memory">
            <img src="${art('pier')}" alt="함께 웃는 세 친구">
            <div>${zones.map(([z]) => `<img src="${art(s.photos[z])}" alt="">`).join('')}</div>
            <b>우리 셋이 웃은 날</b></div>${button('album','여행 도감')}`, { album: () => this.album() });
    }

    album() {
        const s = this.model.maldives;
        const entries = fish.map(f => s.found[f.id] ? `<article>
            <img src="${art(f.id)}" alt=""><div><b>${f.name} · ${f.photo ? '사진' : '낚시'}</b>
            <small>${f.latin}</small>${f.info}</div></article>` :
            `<article>？　${zones.find(z => z[0] === f.id[0])[1]} · ${f.photo ? '사진' : '낚시'}</article>`).join('');
        this.screen('pier', '여행 도감', `<div class="mv-panel mv-album">
            ${s.seen.together ? button('memory','우리 셋이 웃은 날') : ''}${entries}</div>`,
        { memory: () => this.memory() });
    }

    sprite(f, big = false) {
        return `<img class="mv-fish ${big ? 'mv-big' : ''}" src="${art(f.id)}" alt="${f.name}">`;
    }

    play(zone, photo = true) {
        this.zone = zone;
        const [id, title] = zone;
        const f = encounter(this.model.maldives, id, photo);
        const hint = !photo ? '길게 누르거나 천천히 톡톡!' :
            this.model.maldives.photos[id] ? '또 어떤 친구가 있을까?' :
                id === 'O' ? '마지막 사진을 담아 봐!' : '사진을 찍어 다음 바다로!';
        this.screen(id, title, `${this.sprite(f)}
            <div class="mv-controls">
            <p>${hint}</p>${photo ? '' : '<progress value="0" max="100"></progress>'}
            <div>${button('photo', photo ? '사진 찍기' : '사진 모드')}
            ${button('rod', photo ? '낚시하기' : '꾹 당기기')}</div></div>`, {
            photo: () => photo ? this.reward(f) : this.play(zone),
            rod: photo ? () => this.play(zone, false) : null
        });
        const stage = this.root.querySelector('.mv-stage');
        if (photo) {
            stage.onclick = e => {
                if (!e.target.closest('button,header') && this.root.contains(stage)) this.reward(f);
            };
        } else this.reel(f);
    }

    reel(f) {
        const b = this.root.querySelector('[data-action=rod]');
        const gauge = this.root.querySelector('progress');
        const speed = holdRate(100, this.model.stats.reelSpeed, 10);
        let start, pointer, done = false;
        const gain = amount => {
            gauge.value += amount;
            if (!done && gauge.value >= 100) {
                done = true;
                cancelAnimationFrame(this.frame);
                this.reward(f);
            }
        };
        const tick = time => {
            if (pointer == null || done) return;
            gain(Math.max(0, Math.min(100, time - start)) * speed / 1000);
            start = time;
            if (!done) this.frame = requestAnimationFrame(tick);
        };
        b.onpointerdown = e => {
            if (pointer != null || done) return;
            pointer = e.pointerId;
            b.setPointerCapture(pointer);
            start = performance.now();
            gain(10);
            if (!done) this.frame = requestAnimationFrame(tick);
        };
        b.onlostpointercapture = b.onpointercancel = b.onpointerup = e => {
            if (pointer !== e.pointerId) return;
            pointer = null;
            cancelAnimationFrame(this.frame);
        };
        b.onclick = e => { if (!e.detail) gain(10); };
    }

    async reward(f) {
        const root = this.root;
        if (root.inert) return;
        root.inert = true;
        let gold = 0;
        if (!f.photo) {

            const result = await this.ui.showMathQuizSecondChance(1);
            this.ui.persistentContainer.hidden = true;

            gold = Math.floor([40,55,70][f.tier] * (result?.multiplier || 1));
        }
        root.inert = false;
        this.save(s => {
            record(s, f);
            s.zone = this.zone[0];
        }, () => {
            const next = () => this.model.maldives.dialog.length ? this.talk() : this.play(this.zone, f.photo);
            this.screen(this.zone[0], f.name, `${this.sprite(f,true)}
                <div class="mv-panel"><b>${f.photo ? '사진을 담았어!' : '다시 놓아줬어! +'+gold+'G'}</b>
                <p>${f.info}</p>${button('continue','계속')}</div>`, { continue: next });
        }, gold);
    }
}
