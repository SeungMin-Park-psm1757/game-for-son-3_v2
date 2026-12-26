"""Run python -X utf8 tests/tide_tank.py from the repository root with Chrome installed."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass


out = Path("test-output/tide-tank")
out.mkdir(parents=True, exist_ok=True)


def exercise(browser, url, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=width < 500)
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda msg: errors.append((msg.text, msg.location["url"])) if msg.type == "error" else None)
    page.goto(url)
    page.wait_for_function("window.gameManagers?._phaserGame?.scene.isActive('IntroScene')")
    fish = page.evaluate("async()=> (await import('/src/data/MaldivesData.js?v=tide1')).voyageFish")

    def snap(label):
        page.screenshot(path=out / f"{width}-{label}.png")

    def press(selector):
        target = page.locator("#sea-window " + selector)
        target.tap() if width < 500 else target.click()

    def canvas_press(key):
        x, y = page.evaluate("""key => {
            const scene = gameManagers._phaserGame.scene.getScenes(true)[0];
            const r = scene.game.canvas.getBoundingClientRect();
            const btn = key === 'tank' ? scene.introElements.actions.find(c=>c.list[1].text.includes('수족관'))
                : key === 'close' ? scene.children.list.find(c=>c.text==='✕') : scene[key];
            const b = btn.getBounds();
            return [r.x + b.centerX * r.width / scene.scale.width, r.y + b.centerY * r.height / scene.scale.height];
        }""", key)
        page.touchscreen.tap(x, y) if width < 500 else page.mouse.click(x, y)

    def enter():
        page.wait_for_function("window.gameManagers?._phaserGame?.scene.isActive('IntroScene')")
        canvas_press("tank")
        page.wait_for_function("gameManagers._phaserGame.scene.isActive('AquariumScene')")
        page.evaluate("window.tank=gameManagers._phaserGame.scene.getScene('AquariumScene')")
        assert page.evaluate("""() => {
            const btns = [tank.backBtn,tank.upgradeBtn,tank.shopBtn,tank.magBtn,tank.seaBtn].filter(b=>b?.scene);
            const scale = tank.game.canvas.getBoundingClientRect().width / tank.scale.width;
            const bounds = btns.map(b=>b.getBounds());
            return bounds.every((r,i)=>r.top>=tank.statusText.getBounds().bottom && r.bottom<=tank.topUiSafeY
                && r.width*scale>=44 && r.height*scale>=44 && r.right<=tank.scale.width && (!i||r.left>bounds[i-1].right));
        }"""), "toolbar overlap or small targets"

    def check_layout():
        page.wait_for_function("Array.from(document.querySelectorAll('#sea-window img')).every(i=>i.complete && i.naturalWidth>0)")
        assert page.evaluate("""() => {
            const dlg = document.querySelector('#sea-window[open]');
            const controls = [...dlg.querySelectorAll('button:not([hidden])')].map(b=>b.getBoundingClientRect());
            return controls.every((r,i)=>r.width>=44 && r.height>=44 && r.top>=0 && r.bottom<=innerHeight &&
                r.left>=0 && r.right<=innerWidth && controls.slice(0,i).every(q=>
                    q.right<=r.left||r.right<=q.left||q.bottom<=r.top||r.bottom<=q.top)) &&
                dlg.querySelector('footer').getBoundingClientRect().bottom<=innerHeight;
        }"""), "sea window layout"

    def image_scale(selector):
        return page.locator("#sea-window " + selector + " img").evaluate("""img => {
            const r = img.getBoundingClientRect(), slot = img.parentElement.getBoundingClientRect();
            if (r.left < slot.left || r.right > slot.right || r.top < slot.top || r.bottom > slot.bottom) {
                throw Error('Image exceeds swim slot: ' + img.alt);
            }
            return Math.min(r.width/img.naturalWidth, r.height/img.naturalHeight);
        }""")

    enter()
    assert not page.locator("#sea-window").count(), "no ticket"
    canvas_press("backBtn")
    page.wait_for_function("gameManagers._phaserGame.scene.isActive('IntroScene')")
    for found in [None, {"R1": 1}, {f["id"]: i + 1 for i, f in enumerate(fish)}]:
        page.evaluate("""found => {
            const save = JSON.parse(localStorage.fishingGameData);
            Object.assign(save,{currentChapter:5,highestChapter:5,gold:2300,fishCollection:{fish_carp:8,fish_moray_eel:7},
                maldives:{...save.maldives,stage:'ticket',found:found??undefined}});
            localStorage.fishingGameData=JSON.stringify(save);
        }""", found)
        page.reload()
        enter()
        before = page.evaluate("localStorage.fishingGameData")
        assert page.evaluate("tank.fishes.length") == 2
        snap("tank")
        for opener, panel in [("shopBtn", "shopUi"), ("upgradeBtn", "upgradeShopUi")]:
            canvas_press(opener)
            assert page.evaluate("tank." + panel + ".length") > 0
            canvas_press("close")
            assert page.evaluate("tank." + panel + ".length") == 0
        canvas_press("magBtn")
        assert page.evaluate("tank.isMagnifying")
        canvas_press("seaBtn")
        page.locator("#sea-window[open]").wait_for()
        assert not page.evaluate("tank.isMagnifying")
        if found is None:
            assert page.locator("#sea-window [data-fish]").count() == 0
            assert page.locator("#sea-window footer strong").inner_text().endswith("0/6종")
            check_layout()
        elif len(found) == 1:
            assert page.locator("#sea-window").get_attribute("data-zone") == "R"
            assert page.locator("#sea-window [data-fish]").count() == 1
            press("nav [data-zone=O]")
            assert page.locator("#sea-window [data-fish]").count() == 0
            check_layout()
        else:
            for zone in "MLRO":
                press(f"nav [data-zone={zone}]")
                species = [f for f in fish if f["id"].startswith(zone)]
                assert page.locator("#sea-window [data-fish]").count() == len(species)
                check_layout()
                snap(zone)
                for f in species:
                    selector = f'[data-fish={f["id"]}]'
                    normal = image_scale(selector)
                    press(selector)
                    check_layout()
                    assert image_scale(selector) > normal * 1.3 > 0, f["name"]
                    assert page.locator("#sea-window [data-fish]:visible").count() == 1
                    assert page.locator("#sea-window footer p").inner_text() == f["info"]
                    assert page.locator("#sea-window footer strong").inner_text() == f["name"]
                    if f == species[-1]:
                        snap(f["id"] + "-zoom")
                    press("footer button")
        press("header button")
        assert not page.locator("#sea-window[open]").count()
        assert page.evaluate("localStorage.fishingGameData") == before
        assert page.evaluate("tank.fishes.length===2 && !tank.isFeeding && !tank.shopUi.length && !tank.upgradeShopUi.length")
        canvas_press("backBtn")
        page.wait_for_function("gameManagers._phaserGame.scene.isActive('IntroScene')")
        assert not page.locator("#sea-window").count()
    assert not errors, errors
    print(f"{width}x{height} PASS {len(fish)} species, no ticket, new ticket, partial, full, save intact", flush=True)
    page.close()


with ThreadingHTTPServer(("127.0.0.1", 0), QuietHandler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        browser = pw.chromium.launch(channel="chrome", headless=True)
        for size in [(360, 640), (390, 844), (412, 915), (1280, 800)]:
            exercise(browser, f"http://127.0.0.1:{server.server_port}/", *size)
        browser.close()
    finally:
        server.shutdown()
