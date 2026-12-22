from playwright.sync_api import sync_playwright
from pathlib import Path
out=Path('test-output/maldives-ticket')
out.mkdir(exist_ok=True,parents=True)
url='http://127.0.0.1:8797/'
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel="chrome")
    for w,h,ch,gold in [(390,844,5,0),(360,640,4,30000),(430,932,4,0)]:
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=True)
        p.set_default_timeout(5500)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        p.on('requestfailed',lambda r:errors.append(r.url))
        def enter():
            p.wait_for_function("window.gameManagers?._phaserGame.scene.isActive('IntroScene')")
        def shop():
            p.locator('#shop-open-btn').tap()
            p.locator('#tab-seyeon').tap()
        def photo(name):
            p.wait_for_timeout(250)
            p.screenshot(path=out/f'{w}-{name}.png')
        def check(stage,g):
            data=p.evaluate('JSON.parse(localStorage.fishingGameData)')
            print(w,data['maldives'],data['gold'])
            assert (data['maldives']['stage'],data['gold'])==(stage,g)
            assert data['fishCollection']['monkfish']==7 and p.evaluate("localStorage['fishing.math']")=='2'
        p.goto(url)
        enter()
        p.evaluate("""([chapter,gold])=>{
            localStorage.fishingGameData=JSON.stringify({currentChapter:chapter,highestChapter:chapter,gold,fishCollection:{monkfish:7}});
            localStorage['fishing.math']='2'
        }""",[ch,gold])
        p.reload()
        enter()
        shop()
        assert not p.locator('#voyage-ticket').count()
        photo('gift')
        if w==430:
            p.locator('.voyage-item summary').tap()
            check('legacy',0)
            p.locator('#restore-gift').tap()
        else:
            p.locator('#ending-item-btn').tap()
        p.wait_for_function("gameManagers._phaserGame.scene.isActive('EndingScene')")
        p.wait_for_timeout(1150)
        assert not p.locator('#persistent-ui').is_visible()
        photo('story')
        canvas=p.locator('canvas')
        story_rect=canvas.bounding_box()
        def tap(y):
            rect=canvas.bounding_box()
            canvas.tap(position={'x':rect['width']*.5,'y':rect['height']*y})
            p.wait_for_timeout(95)
        for i in range(5):
            tap(.48)
            assert p.evaluate('''()=>{
                const scene=gameManagers._phaserGame.scene.getScene('EndingScene')
                const r=scene.dialogText.getBounds()
                return r.bottom < scene.continueHint.getBounds().top && r.right < scene.dialogBg.getBounds().right
            }'''),i
        photo('last')
        check('gift',0)
        tap(.48)
        tap(.48)
        check('seen',1000)
        photo('credits')
        assert canvas.bounding_box() == story_rect
        tap(.75)
        enter()
        shop()
        photo('ticket')
        p.locator('#voyage-ticket').tap()
        check('ticket',200)
        p.reload()
        enter()
        shop()
        assert '왕복 티켓 보유' in p.locator('#content-seyeon').inner_text()
        assert p.locator('#voyage-ticket').count()==0
        check('ticket',200)
        photo('owned')
        p.close()
    print(errors)
    assert not errors
    browser.close()
