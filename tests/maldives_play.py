from playwright.sync_api import sync_playwright
from pathlib import Path
out = Path('test-output/maldives-play')
out.mkdir(exist_ok=True, parents=True)
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    for w,h in [(360,640),(390,844),(1280,800)]:
        p = browser.new_page(viewport={'width':w,'height':h},has_touch=w<500)
        p.set_default_timeout(5000)
        p.on('pageerror',lambda err: errors.append(str(err)))
        p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
        def press(selector):
            el = p.locator(selector)
            if w<500: el.tap()
            elif selector=='#shop-open-btn':
                r=el.bounding_box()
                p.mouse.click(r['x']+r['width']/2,r['y']+r['height']/2)
            else: el.click()
        def act(key): press('[data-action="'+key+'"]')
        def photo(label):
            p.wait_for_timeout(280)
            p.screenshot(path=out/f'{w}-{label}.png')
        def start():
            p.wait_for_function("window.gameManagers?._phaserGame.scene.isActive('IntroScene')")
            press('#shop-open-btn')
            press('#tab-seyeon')
        def reload():
            p.reload()
            start()
            press('#depart')
            p.locator('#voyage').wait_for()
        def story():
            while p.locator('.mv-talk').count(): act('next')
        p.goto('http://127.0.0.1:8797/')
        start()
        assert not p.locator('#depart').count()
        p.evaluate("""()=>{localStorage.fishingGameData=JSON.stringify({currentChapter:5,highestChapter:5,
             gold:1000,fishCollection:{monkfish:7},maldives:{version:1,stage:'seen'}});localStorage['fishing.math']='2'}""")
        p.reload()
        start()
        press('#voyage-ticket')
        press('#depart')
        act('next')
        photo('pier')
        reload()
        assert '내 거야' in p.locator('.mv-talk').inner_text()
        story()
        for z in 'MLRO':
            act(z)
            photo(z)
            act('photo')
            photo(z+'-result')
            act('continue')
            story()
        act('together')
        story()
        photo('memory')
        act('album')
        photo('album')
        act('home')
        reload()
        assert '기념사진 보기' in p.locator('#voyage').inner_text()
        act('R')
        act('rod')
        photo('reel')
        p.evaluate('''()=>{
            const ui=gameManagers.uiManager, quiz=ui.showMathQuizSecondChance.bind(ui);
            ui.showMathQuizSecondChance=(region)=>{
                const random=Math.random;
                Math.random=()=>{Math.random=random;return 0};
                return quiz(region);
            }
        }''')
        if w==360:
            for _ in range(10):
                if not p.locator('[data-action=rod]').is_visible(): break
                act('rod')
                p.wait_for_timeout(450)
        else:
            r=p.locator('[data-action=rod]').bounding_box()
            p.mouse.move(r['x']+20,r['y']+20)
            p.mouse.down()
            p.locator('.quiz-question').wait_for(timeout=9000)
            p.mouse.up()
        photo('quiz')
        question=p.locator('.quiz-question').inner_text()
        a,op,b=question.split()[:3]
        answer=int(a)+int(b) if op=='+' else int(a)-int(b)
        press(f'[data-answer="{answer}"]')
        act('continue')
        story()
        act('home')
        p.wait_for_function("gameManagers._phaserGame.scene.isActive('IntroScene')")
        data=p.evaluate('JSON.parse(localStorage.fishingGameData)')
        print(w,data['maldives'],data['gold'],errors,flush=True)
        assert data['gold']==252 and data['fishCollection']['monkfish']==7
        assert p.evaluate("localStorage['fishing.math']")=='2'
        assert data['maldives']['seen']['together']
        p.close()
    assert not errors
    browser.close()
