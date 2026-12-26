"""Isolated Chrome profiles. Guide only the encounter draw and quiz chance."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

class Server(ThreadingHTTPServer):
    request_queue_size = 64
    def __exit__(self, *args):
        self.shutdown()
        super().__exit__(*args)

class Local(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, *args):
        pass

out = Path('test-output/tide')
out.mkdir(parents=True, exist_ok=True)
cases = [(360, 640, 2, ['M5','L7']), (390, 844, 5, ['O7','R8']),
         (412, 915, 8, ['M6','L6']), (1280, 800, 11, ['R7','O6'])]

def run(browser, url, w, h, count, ids):
    p = browser.new_page(viewport=dict(width=w,height=h),has_touch=w<500)
    p.set_default_timeout(12000)
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    def press(sel):
        target = p.locator(sel)
        if w<500:
            target.tap()
        elif sel=='#shop-open-btn':
            r=target.bounding_box()
            p.mouse.click(r['x']+r['width']/2,r['y']+r['height']/2)
        else:
            target.click()
    def shot(label):
        p.wait_for_timeout(310)
        p.screenshot(path=out/f'{w}-{label}.png')
    def scene(name):
        p.wait_for_function('key=>window.gameManagers?._phaserGame.scene.isActive(key)',arg=name)
    def save():
        return p.evaluate('JSON.parse(localStorage.fishingGameData)')
    def settings(n):
        press('#settings-open-btn')
        press(f'#math-settings input[value="{n}"]')
        press('#math-settings .resume')
        p.reload()
        scene('IntroScene')
        assert p.evaluate("localStorage['fishing.math']")==str(n)
    def check_panel():
        assert p.evaluate("""() => [...document.querySelectorAll('#voyage button')].every(el=>{
            const r=el.getBoundingClientRect();return r.width>=44 && r.height>=44 && r.x>=0 &&
                r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight && el.scrollWidth<=el.clientWidth+1;
        })""")
    p.goto(url)
    scene('IntroScene')
    press('#shop-open-btn')
    assert not p.locator('#tab-travel').count()
    press('#shop-close-btn')
    p.evaluate("""n=>{localStorage.fishingGameData=JSON.stringify({
        currentChapter:5,highestChapter:5,gold:5000,fishCollection:{fish_monkfish:7},
        firstPlayStartedAt:1,tutorialBoostEndsAt:1,
        maldives:{version:1,stage:'ticket',found:{M1:n},photos:{M:'M1'},seen:{pier:true},dialog:['roots'],line:2}
    })}""",count)
    p.reload()
    scene('IntroScene')
    settings(2)
    press('#shop-open-btn')
    shot('shop')
    press('#tab-travel')
    shot('gear')
    assert p.locator('[data-gear]').count()==4
    if w!=390: # keep one basic rod profile
        for item in ['glove','scope','reel','purse']:
            press(f'[data-gear={item}]')
            assert p.locator(f'[data-gear={item}]').is_disabled()
    start=save()
    assert start['gold']==(5000 if w==390 else 2000)
    press('#shop-close-btn')
    p.reload()
    scene('IntroScene')
    press('#shop-open-btn')
    press('#tab-travel')
    assert p.locator('[data-gear]:disabled').count()==(0 if w==390 else 4)
    press('#tab-seyeon')
    shot('gift')
    press('#depart')
    shot('map')
    check_panel()
    press('[data-action=talk]')
    press('[data-action=next]')
    shot('miru')
    check_panel()
    small=p.locator('.mv-conversation img').bounding_box()
    press('[data-action=focus]')
    shot('miru-full')
    check_panel()
    big=p.locator('.mv-conversation img').bounding_box()
    assert big['width']>small['width']*1.2 and big['y']>=p.locator('#voyage header').bounding_box()['height']-1
    assert big['y']+big['height']<=p.locator('.mv-line').bounding_box()['y']+1
    assert p.locator('.mv-conversation img').evaluate("e=>e.alt==='미루' && e.naturalWidth>0 && getComputedStyle(e).objectFit==='contain'")
    press('[data-action=close]')
    assert save()['maldives']==start['maldives']
    if os.getenv('LAYOUT_ONLY'):
        assert not errors,errors
        p.close()
        return

    for i,ident in enumerate(ids):
        if i==1 and w==360:
            press('[data-action=home]')
            scene('IntroScene')
            settings(1)
            press('#shop-open-btn')
            press('#tab-seyeon')
            press('#depart')
        press(f'[data-action={ident[0]}]')
        scene('GameScene')
        p.wait_for_timeout(500)
        before=save()
        # Use the normal weighted pool. Only search for a deterministic RNG input.
        p.evaluate("""id=>{
            const s=window.s=gameManagers._phaserGame.scene.getScene('GameScene');
            const draw=s.pickFish.bind(s);
            s.pickFish=(...args)=>{
                if(!args[6])return draw(...args);
                const random=Math.random;
                try{
                    for(let i=1;i<1001;i++){
                        Math.random=()=>i/1001;
                        const f=draw(...args);
                        if(f.id===id)return f;
                    }
                    throw Error('unreachable '+id);
                }finally{Math.random=random;delete s.pickFish}
            };
            const quiz=s.showCatchBonusQuiz.bind(s);
            s.showCatchBonusQuiz=()=>{
                const rand=Math.random;
                Math.random=()=>{Math.random=rand;return ['M5','L7'].includes(id)?0:.95};
                try{return quiz()}finally{Math.random=rand;delete s.showCatchBonusQuiz}
            };
        }""",ident)
        def coords(expr):
            return p.evaluate("""()=>{const r=s.game.canvas.getBoundingClientRect();
                const b="""+expr+""";return [r.x+b.x*r.width/s.scale.width,r.y+b.y*r.height/s.scale.height]}""")
        tap=p.touchscreen.tap if w<500 else p.mouse.click
        tap(*coords('s.targetRings[0]'))
        p.wait_for_function("s.gameState==='BITE' || s.gameState==='CATCH'")
        assert p.evaluate('s.currentFish.id')==ident and not p.evaluate('s.lure.visible')
        tap(*coords('({x:360,y:720})'))
        p.wait_for_function("s.gameState==='CATCH'")
        assert p.evaluate('s.fish.visible && !s.lure.visible')
        p.wait_for_timeout(160)
        assert p.evaluate('s.cameras.main.zoom===1 && s.uiElements.goalText.getBounds().bottom<=s.scale.height')
        if count==5 and not i:
            assert p.evaluate('s.catchGauge >= s.catchMax*.5')
        shot(ident+'-observe')
        x,y=coords('({x:360,y:720})')
        if ident=='O7':
            for step in range(18):
                tap(x,y)
                p.wait_for_timeout(510)
                if p.evaluate("s.gameState==='REWARD'"): break
            print('slow taps',step+1,flush=True)
        else:
            if w<500:
                cdp=p.context.new_cdp_session(p)
                cdp.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=x,y=y)]))
            else:
                p.mouse.move(x,y)
                p.mouse.down()
            p.wait_for_function("s.gameState==='REWARD'",timeout=9500)
            if w<500:
                cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
                cdp.detach()
            else:
                p.mouse.up()
        assert p.evaluate("s.gameState==='REWARD'")
        shot(ident+'-reward')
        base=p.evaluate('s.currentFish.baseReward')
        if w==360:
            a,op,b,*_=p.locator('.quiz-question').inner_text().split()
            assert (int(a)>=10)==(i==0) and int(b)<10
            shot(ident+'-quiz')
            ans=int(a)+(1 if op=='+' else -1)*int(b)
            press(f'[data-answer="{ans}"]')
            base=int(base*(1.3 if not i else 1.2))
        p.wait_for_function("s.gameState==='IDLE'")
        shot(ident+'-paid')
        after=save()
        add=after['gold']-before['gold']
        bonus={2:60,5:50,8:140,11:90}[count] if not i else 0
        assert base+bonus==add or 20<=add-base-bonus<=60,(base,bonus,add)
        assert after['maldives']['found'][ident]==1
        assert p.evaluate('s.tide.level')==1+(count+i+1)//4
        print(w,ident,base,bonus,add,flush=True)
        tap(*coords("s.children.list.find(o=>o.text==='← 몰디브 지도').getCenter()"))
        scene('MaldivesScene')
    press('[data-action=album]')
    press(f'[data-action={ids[0]}]')
    press('[data-action=next]')
    press('[data-action=close]')
    assert p.locator('.mv-album').is_visible()
    p.reload()
    scene('IntroScene')
    result=save()
    assert result['gold']==after['gold'] and result['fishCollection']==start['fishCollection']
    assert result['maldives']==after['maldives']
    for key in ['photos','dialog','line','seen','stage','gear']:
        assert result['maldives'].get(key)==start['maldives'].get(key)
    assert not errors,errors
    p.close()

with Server(('127.0.0.1',0),Local) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(channel='chrome')
    for case in cases:
        if str(case[0]) in os.getenv('GAME_TEST_WIDTH',str(case[0])).split(','):
            run(browser,f'http://127.0.0.1:{server.server_port}/',*case)
    browser.close()
print('TIDE PASS')
