"""Local QA only. Run with python -X utf8 tests/maldives_species.py on port 8797."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

out = Path("test-output/flora-review")
out.mkdir(parents=True, exist_ok=True)
errors = []


def press(selector):
    el = page.locator(selector)
    el.wait_for()
    if width < 500:
        el.tap()
    elif selector == '#shop-open-btn':
        rect = el.bounding_box()
        page.mouse.click(rect['x'] + rect['width']/2, rect['y'] + rect['height']/2)
    else:
        el.click()


def action(key):
    press(f'[data-action="{key}"]')


def depart():
    page.reload()
    page.wait_for_function("window.gameManagers?._phaserGame.scene.isActive('IntroScene')")
    press('#shop-open-btn')
    press('#tab-seyeon')
    press('#depart')
    page.locator('#voyage').wait_for()


def dialogue():
    lines = 0
    while page.locator('.mv-talk').count():
        action('next')
        lines += 1
        assert lines < 15
    return lines


def capture(name):
    page.evaluate("Promise.all([...document.querySelectorAll('#voyage img')].map(i=>i.decode()))")
    assert page.evaluate("""() => {
        const bounds = e => e.getBoundingClientRect();
        return [...document.querySelectorAll('#voyage button')].every(e=>{
            const r = bounds(e);
            return r.width>=44 && r.height>=44 && r.left>=0 && r.right<=innerWidth
                && r.top>=0 && r.bottom<=innerHeight;
        }) && bounds(document.querySelector('.mv-fish')).bottom <
            bounds(document.querySelector('.mv-controls')).top;
    }""")
    page.screenshot(path=out/f'{width}-{name}.png')


def discover(f):
    if f['photo']:
        action('photo')
    else:
        for _ in range(10):
            if not page.locator('progress').count():
                break
            action('rod')
    page.locator('[data-action=continue]').wait_for()
    actual = page.locator('.mv-big').get_attribute('src')
    assert actual.endswith('/'+f['id']+'.webp'), (f['id'], actual)
    action('continue')
    return dialogue()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    for width, height in [(360, 640), (390, 844), (1280, 800)]:
        page = browser.new_page(viewport={'width':width,'height':height}, has_touch=width<500)
        page.set_default_timeout(18000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('response', lambda r: errors.append(r.url) if r.status>=400 else None)
        page.on('requestfailed', lambda r: errors.append(r.url))
        page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
        page.goto('http://127.0.0.1:8797/')
        page.wait_for_function("window.gameManagers?._phaserGame.scene.isActive('IntroScene')")
        page.evaluate("""localStorage.fishingGameData = JSON.stringify({
            currentChapter:5, highestChapter:5, gold:200, maldives:{version:1,stage:'ticket'}})""")
        depart()
        assert dialogue() == 5
        species = page.evaluate("import('./src/data/MaldivesData.js').then(m=>m.fish)")
        for zone in 'MLRO':
            action(zone)
            capture(zone)
            first = next(f for f in species if f['id'] == zone+'1')
            assert discover(first) == 6
        action('together')
        assert dialogue() == 7
        action('map')
        print(width, 'four photos and ending OK', flush=True)
        if width == 390:
            # One random draw in the chosen button's click. Never change the book or catch result.
            for f in species:
                pool = [s for s in species if s['photo']==f['photo'] and s['id'][0]==f['id'][0]]
                weights = [[6,3,1][s['tier']] for s in pool]
                roll = (sum(weights[:pool.index(f)]) + .5) / sum(weights)
                if not f['photo']:
                    action(f['id'][0])
                key = f['id'][0] if f['photo'] else 'rod'
                page.evaluate("""([key,roll])=>{
                    const el=document.querySelector('[data-action="'+key+'"]');
                    el.addEventListener('click',()=>{
                        const prev=Math.random;
                        Math.random=()=>{Math.random=prev;return roll};
                        setTimeout(()=>{Math.random=prev},0);
                    },{once:true,capture:true});
                }""",[key,roll])
                action(key)
                if not f['photo']:
                    # Suppress optional random quizzes for this species-only run.
                    page.evaluate("""()=>{
                        const ui=gameManagers.uiManager, orig=ui.showMathQuizSecondChance;
                        ui.showMathQuizSecondChance=function(...args){
                            ui.showMathQuizSecondChance=orig;
                            const prev=Math.random;
                            try { Math.random=()=>.99; return orig.apply(ui,args); }
                            finally { Math.random=prev; }
                        };
                    }""")
                capture(f['id'])
                assert discover(f) == (0 if f['id'].endswith('1') else 2), f
                action('map')
            action('home')
            depart()
            action('album')
            page.wait_for_function("document.querySelectorAll('.mv-album article img').length===20")
            assert page.evaluate("""() => [...document.querySelectorAll('.mv-album article')].map(
                a=>a.querySelector('small').innerText)""") == [f['latin'] for f in species]
            page.evaluate("Promise.all([...document.querySelectorAll('.mv-album img')].map(i=>i.decode()))")
            state = page.evaluate("JSON.parse(localStorage.fishingGameData).maldives")
            assert len(state['found']) == 20 and len(state['seen']) == 26
            (out/'species.json').write_text(json.dumps(state, indent=2),encoding='utf8')
            print('20 discoveries, 26 stories, 20 album entries after reload OK', flush=True)
        page.close()
    browser.close()
    assert not errors, errors
