from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 for w,h in [(360,640),(1280,800)]:
  p=b.new_page(viewport=dict(width=w,height=h),has_touch=True)
  p.on('pageerror',lambda e:print(e))
  p.on('requestfailed',lambda r:print(r.url,r.failure))
  p.goto('http://127.0.0.1:8796/')
  p.wait_for_function("window.gameManagers?._phaserGame.scene.isActive('IntroScene')",timeout=10000)
  p.wait_for_timeout(400)
  p.screenshot(path=f'intro{w}.png')
  rect=p.locator('canvas').bounding_box()
  assert abs(rect['x']+rect['width']/2-w/2)<3, rect
  def point(y):
   box=p.locator('canvas').bounding_box()
   return box['x']+box['width']/2,box['y']+box['height']*y/1280
  p.touchscreen.tap(*point(p.evaluate("window.gameManagers._phaserGame.scene.getScene('IntroScene').introElements.subtitle.y")))
  p.locator('#math-settings input[value="2"]').tap()
  p.locator('#math-settings .resume').tap()
  p.reload()
  p.wait_for_function("window.gameManagers?._phaserGame.scene.isActive('IntroScene')")
  assert p.evaluate("localStorage.getItem('fishing.math')")=='2'
  p.evaluate("""()=>{const r=Math.random; let first=true; Math.random=()=>first?(first=false,0):r();
   window.result=gameManagers.uiManager.showMathQuizSecondChance(4); Math.random=r}""")
  a,op,c,*_=p.locator('.quiz-question').inner_text().split()
  assert 10<=int(a)<=99 and int(c)<10
  ans=int(a)+(1 if op=='+' else -1)*int(c)
  p.locator(f'[data-answer="{ans}"]').click()
  assert p.evaluate('result.multiplier || result.then(x=>x.multiplier)')==1.3
  for name in (['광어','아귀','곰치','산갈치'] if w==360 else ['산갈치']):
   p.evaluate("""async name=>{
    window.f=(await import('/src/models/FishData.js')).FISH_TYPES.find(x=>x.name===name);
    const m=gameManagers._phaserGame.scene;
    for(const s of m.getScenes(true))m.stop(s.scene.key);
    m.start('GameScene',{region:f.region});window.g=m.getScene('GameScene')
   }""",name)
   p.wait_for_function("g.scene.isActive() && g.uiElements.instruction && g.region===f.region")
   p.wait_for_timeout(400)
   p.evaluate("""()=>{g.currentFish={...f};g.lure.setPosition(360,720).setVisible(true);
    g.gameState='BITE';}""")
   x,y=point(750)
   if name=='광어':
    for _ in range(21):
     p.touchscreen.tap(x,y)
     p.wait_for_timeout(470)
     if p.evaluate("g.gameState=='REWARD'"):break
   else:
    if w==360:
     touch=p.context.new_cdp_session(p)
     touch.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=x,y=y)]))
    else:
     p.mouse.move(x,y)
     p.mouse.down()
    p.wait_for_timeout(850)
    p.screenshot(path=f'catch{w}.png')
    p.wait_for_function("g.gameState=='REWARD'",timeout=15000)
    if w==360:touch.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    else:p.mouse.up()
   print(w,name,p.evaluate('[g.gameState,g.catchGauge,g.catchMax]'),flush=True)
   assert p.evaluate('g.gameState==="REWARD" && g.currentFish.name===f.name')
