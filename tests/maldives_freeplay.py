
from playwright.sync_api import sync_playwright
from pathlib import Path
import time, os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
ThreadingHTTPServer.request_queue_size = 64
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(("127.0.0.1",0),QuietHandler)
Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
out=Path('test-output/tide/freeplay')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    for w,h in [(390,844),(1280,800)]:
        if os.environ.get("GAME_TEST_WIDTH") and int(os.environ["GAME_TEST_WIDTH"])!=w: continue
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=w<500)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
        p.on('requestfailed',lambda r:errors.append(f'{r.failure} {r.url}') if r.resource_type in ['script','image'] else None)
        p.set_default_timeout(15000)
        def waitscene(key):
            p.wait_for_function('(key)=>gameManagers?._phaserGame.scene.isActive(key)',arg=key)
        def press(sel):
            el=p.locator(sel)
            if w<500: el.tap()
            elif sel=='#shop-open-btn':
                r=el.bounding_box();p.mouse.click(r['x']+r['width']/2,r['y']+r['height']/2)
            else: el.click()
        def departure():
            waitscene('IntroScene')
            press('#shop-open-btn');press('#tab-seyeon');press('#depart')
            p.locator('#voyage').wait_for()
        def scenedata():
            return p.evaluate("()=>{const s=gameManagers._phaserGame.scene.getScene('GameScene');return {zone:s.maldivesZone,state:s.gameState,fish:s.currentFish?.id,bg:s.bg?.texture.key,active:s.scene.isActive(),gold:gameManagers.playerModel.gold,found:gameManagers.playerModel.maldives.found,canvas:{w:s.scale.width,h:s.scale.height},gauge:s.catchGauge}}")
        def pos(x,y):
            r=p.locator('canvas').bounding_box()
            return r['x']+r['width']*x,r['y']+r['height']*y
        def touch(x,y):
            if w<500: p.touchscreen.tap(x,y)
            else: p.mouse.click(x,y)
        def check_quiz():
            for _ in range(65):
                if p.locator('.choice-btn:visible:enabled').count():
                    p.locator('.choice-btn:visible:enabled').first.click(timeout=2500)
                    p.wait_for_timeout(300)
                elif scenedata()['state']=='IDLE' and p.evaluate('!gameManagers.uiManager.currentModalBackdrop && !gameManagers.uiManager.isQuizActive'):
                    return
                else: p.wait_for_timeout(200)
            raise Exception('reward did not finish '+str(scenedata()))
        p.goto(url)
        waitscene('IntroScene')
        p.evaluate("""()=>{localStorage.fishingGameData=JSON.stringify({currentChapter:5,highestChapter:5,gold:2000,stats:{rodPower:15,reelSpeed:12,catchChance:10,rodLuck:2,focusRing:3},fishCollection:{fish_carp:7},firstPlayStartedAt:0,tutorialBoostEndsAt:0,maldives:{version:1,stage:'ticket',found:{M1:2},photos:{M:'M1'},dialog:['roots'],seen:{pier:true},line:0,duplicates:{}}});localStorage['fishing.math']='2'}""")
        p.reload(); departure()
        for zone in 'MLRO':
            assert p.locator(f'[data-action={zone}]').is_enabled()
        p.screenshot(path=out/f'{w}-map.png')
        for zone in 'MLRO':
            press(f'[data-action={zone}]');waitscene('GameScene');p.wait_for_timeout(550)
            d=scenedata();assert d['zone']==zone and d['bg']=='voyage_'+zone and d['state']=='IDLE',d
            assert p.locator('#persistent-ui').is_visible()
            before=d['gold']; before_count=sum(d['found'].values())
            p.screenshot(path=out/f'{w}-{zone}-idle.png')
            press('#book-open-btn');p.locator('#voyage-book-popup').wait_for()
            assert p.locator('#voyage-book-popup .fish-card').count()==28
            press('#voyage-book-close')
            p.wait_for_timeout(200)
            # Cast at a real target, hold with pointer after bite.
            r=p.evaluate("""()=>{const s=gameManagers._phaserGame.scene.getScene('GameScene');return {x:s.targetRings[0].x/s.scale.width,y:s.targetRings[0].y/s.scale.height}}""")
            xx,yy=pos(r['x'],r['y']);touch(xx,yy)
            p.wait_for_function("()=>['BITE','CATCH'].includes(gameManagers._phaserGame.scene.getScene('GameScene').gameState)",timeout=10000)
            d=scenedata();assert d['fish'][0]==zone,d
            xx,yy=pos(.5,.49)
            if w<500:
                cdp=p.context.new_cdp_session(p)
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':xx,'y':yy}]})
            else:
                p.mouse.move(xx,yy);p.mouse.down()
            p.wait_for_function("()=>['CATCH','REWARD'].includes(gameManagers._phaserGame.scene.getScene('GameScene').gameState)",timeout=5000)
            p.screenshot(path=out/f'{w}-{zone}-reel.png')
            p.wait_for_function("()=>gameManagers._phaserGame.scene.getScene('GameScene').gameState==='REWARD'",timeout=16000)
            if w<500: cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
            else: p.mouse.up()
            check_quiz()
            d=scenedata();assert d['gold']>before and sum(d['found'].values())==before_count+1,d
            assert p.evaluate("gameManagers.playerModel.fishCollection.fish_carp")==7
            # The same canvas navigation button goes to the map.
            p.wait_for_timeout(350)
            b=p.evaluate("""()=>{const s=gameManagers._phaserGame.scene.getScene('GameScene');const b=s.children.list.find(x=>x.text==='← 몰디브 지도').getBounds();return {x:b.centerX/s.scale.width,y:b.centerY/s.scale.height}}""")
            x,y=pos(b['x'],b['y']);touch(x,y)
            waitscene('MaldivesScene');p.locator('#voyage').wait_for()
            print(w,zone,d['fish'],d['gold'],d['found'],flush=True)
        press('[data-action=album]'); assert p.locator('.mv-album').is_visible()
        p.screenshot(path=out/f'{w}-album.png')
        press('[data-action=home]');waitscene('IntroScene')
        p.reload();departure()
        data=p.evaluate("JSON.parse(localStorage.fishingGameData)")
        assert data['maldives']['photos']=={'M':'M1'} and data['maldives']['stage']=='ticket'
        assert sum(data['maldives']['found'].values())==6
        assert not errors,errors
        p.close()
    browser.close()
print('FREEPLAY BROWSER PASS')
