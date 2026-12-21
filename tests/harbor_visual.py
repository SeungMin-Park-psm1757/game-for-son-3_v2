"""Focused art smoke test. Run from repo root with local server on 8796."""
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path("test-output/painted/visual")
out.mkdir(exist_ok=True, parents=True)
keys = {file.stem for file in Path("assets/painted").glob("*.*")}
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width":360,"height":640},has_touch=True)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("response", lambda res: errors.append(res.url) if res.status >= 400 else None)
    page.on("requestfailed", lambda req: errors.append(req.url))
    page.goto("http://127.0.0.1:8796/")
    page.wait_for_function("window.gameManagers?._phaserGame.scene.isActive('IntroScene')")
    missing = page.evaluate("""keys=>{
        window.manager=gameManagers._phaserGame.scene;
        const t=gameManagers._phaserGame.textures;
        return keys.filter(k=>!t.exists(k)||!t.get(k).getSourceImage().naturalWidth)
    }""",sorted(keys | {'harbor'}))
    assert not missing, missing
    print('textures',len(keys))
    def photo(label):
        page.wait_for_timeout(420)
        page.screenshot(path=out/(label+'.png'))
        assert page.evaluate('Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)'),label
    def scene(key,data):
        page.evaluate("""([key,data])=>{
            for(const s of manager.getScenes(true))manager.stop(s.scene.key);
            manager.start(key,data)
        }""",[key,data])
        page.wait_for_function("k=>manager.isActive(k)",arg=key)
    page.locator('#shop-open-btn').click()
    photo('shop')
    page.locator('#shop-close-btn').click()
    # Populate the ephemeral browser only, so the real book and aquarium show new art.
    page.evaluate("""async()=>{
        const { FISH_TYPES }=await import('/src/models/FishData.js');
        gameManagers.playerModel.fishCollection=Object.fromEntries(FISH_TYPES.map(f=>[f.id,5]));
    }""")
    page.locator('#book-open-btn').click()
    photo('book')
    page.locator('img[src$="fish_moray_eel.webp"]').first.scroll_into_view_if_needed(timeout=3000)
    photo('species')
    page.locator('#book-close-btn').click()
    for i in range(1,5):
        scene('GameScene',{'region':i})
        photo('region'+str(i))
        assert page.evaluate("manager.getScene('GameScene').bg.texture.key")==['bg_freshwater','bg_coast','bg_sea','bg_treasure_island'][i-1]
    page.locator('canvas').tap(position={'x':144,'y':272})
    photo('line')
    scene('StoryScene',{'storyData':[{'speaker':'낚시꾼','portrait':'char_jeongwoo','text':'보물섬에 다녀올게!'}]})
    photo('story')
    scene('AquariumScene',{})
    photo('aquarium')
    assert page.evaluate('''()=>{
        const a=manager.getScene('AquariumScene');
        const rects=[a.backBtn,a.upgradeBtn,a.shopBtn,a.magBtn].map(b=>b.getBounds());
        return rects.every((r,i)=>r.top>=a.statusText.getBounds().bottom &&
            r.bottom<=a.topUiSafeY && (i===0||r.left>rects[i-1].right))
    }''')
    scene('EndingScene',{})
    page.wait_for_timeout(1000)
    photo('ending')
    page.set_viewport_size({'width':1280,'height':800})
    scene('GameScene',{'region':4})
    photo('desktop')
    print('errors',errors)
    assert not errors
