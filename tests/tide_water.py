"""Check actual waterline, angler, fish and casting positions in the eight fishing scenes."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class ArtServer(ThreadingHTTPServer):
    # Chrome can request many painted textures at once during the preload.
    request_queue_size = 64

    def __exit__(self, *args):
        self.shutdown()
        super().__exit__(*args)


out = Path("test-output/tide-water")
out.mkdir(exist_ok=True, parents=True)
with ArtServer(("127.0.0.1", 0), QuietHandler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(channel="chrome")
    for width, height in [(390, 844), (360, 640), (412, 915), (1280, 800)]:
        if os.getenv("GAME_TEST_WIDTH", str(width)) != str(width):
            continue
        page = browser.new_page(viewport={"width": width, "height": height}, has_touch=width < 500)
        page.set_default_timeout(25000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.on("console", lambda m: errors.append((m.location, m.text)) if m.type == 'error' else None)
        page.on("requestfailed", lambda r: errors.append((r.failure,r.url)) if r.resource_type in ("image","script") else None)

        def wait_for(key):
            try:
                page.wait_for_function("key => window.gameManagers?._phaserGame.scene.isActive(key)", arg=key)
            except Exception:
                print(width, key, errors, flush=True)
                raise

        def tap(selector):
            button = page.locator(selector)
            if width < 500:
                button.tap()
            elif selector == "#shop-open-btn":  # continuously pulses on desktop
                rect = button.bounding_box()
                page.mouse.click(rect["x"] + rect["width"]/2, rect["y"] + rect["height"]/2)
            else:
                button.click()

        def point(x, y):
            rect = page.locator("canvas").bounding_box()
            action = page.touchscreen.tap if width < 500 else page.mouse.click
            action(rect["x"] + rect["width"] * x, rect["y"] + rect["height"] * y)

        def press_canvas(label):
            x, y = page.evaluate("""label => {
                const scene = gameManagers._phaserGame.scene.getScenes(true)[0];
                const item = scene.children.list.find(o => (o.list?.[1] || o).text?.includes(label));
                const b = item.getBounds();
                return [b.centerX / scene.scale.width, b.centerY / scene.scale.height];
            }""", label)
            point(x, y)

        page.goto(f"http://127.0.0.1:{server.server_port}/")
        wait_for("IntroScene")
        page.evaluate("""() => {
            localStorage.fishingGameData = JSON.stringify({
                gold: 2000, currentChapter: 5, highestChapter: 5,
                stats: {rodPower: 1, focusRing: 3, reelSpeed: 8, catchChance: 5},
                maldives: {version: 1, stage: "ticket"}
            });
        }""")
        page.reload()
        wait_for("IntroScene")
        for area in "1234MLRO":
            level = 1 + "1234MLRO".index(area) % 4 * 5
            page.evaluate("level => {gameManagers.playerModel.stats.rodPower = level}", level)
            if area.isdigit():
                press_canvas("챕터 " + area + ":")
            else:
                if area == "M":
                    tap("#shop-open-btn")
                    tap("#tab-seyeon")
                    tap("#depart")
                tap(f"[data-action={area}]")
            wait_for("GameScene")
            page.wait_for_timeout(540)
            result = page.evaluate("""() => {
                const s = gameManagers._phaserGame.scene.getScene('GameScene');
                const {width:w, height:h} = s.scale;
                const {top, bottom} = s.openWater;
                const deck = s.children.list.find(o=>o.texture?.key?.startsWith('platform_'));
                const rect = s.character.getBounds();
                const goal = s.uiElements.goalText.getBounds();
                const back = s.children.list.find(o=>o.text?.startsWith('← ')).getBounds();
                const rings = s.targetRings;
                const r = rings[0].outer.radius * 1.15;
                const first = rings[0];
                return {
                    area: String(s.maldivesZone || s.region),
                    surface: s.waterlineY / h, x: first.x / w, y: first.y / h,
                    deck: Math.abs(deck.y - s.waterlineY) < 1 && Math.abs(rect.bottom - deck.y) < 10,
                    outfit: s.character.texture.key,
                    clear: top > deck.getBounds().bottom && goal.left > back.right &&
                        (s.maldivesZone ? back.top > s.uiElements.instruction.getBounds().bottom : rect.top > goal.bottom),
                    fish: s.wanderingFishes.every(f=>f.getBounds().top >= top && f.getBounds().bottom <= bottom),
                    rings: rings.every((a, i) => a.x >= r && a.x <= w-r && a.y >= top+r && a.y <= bottom-r &&
                        rings.slice(i+1).every(b=> Math.hypot(b.x-a.x,b.y-a.y) > 2*r))
                };
            }""")
            print(width, area, result, flush=True)
            assert result["area"] == area and result["outfit"] == f"char_lv{level}", result
            assert 0.15 <= result["surface"] <= (0.304 if area in "MO" else 0.256), result
            assert result["surface"] < result["y"] < 0.463, result
            assert all(result[k] for k in ("deck", "clear", "fish", "rings")), result
            page.screenshot(path=out / f"{width}-{area}.png")
            point(result["x"], result["y"])
            page.wait_for_function("""() => {
                const s = gameManagers._phaserGame.scene.getScene('GameScene');
                return s.approachFishes?.length && s.currentFish;
            }""")
            assert page.evaluate("""() => {
                const s = gameManagers._phaserGame.scene.getScene('GameScene');
                const t = s.targetRings[0], {top,bottom} = s.openWater;
                // Protected species use a ripple instead of a visible hook.
                return s.castingBonus === 3 && s.lure.visible === !s.currentFish.photo &&
                    Math.hypot(t.x-s.lure.x,t.y-s.lure.y) < 4 && s.approachPreview.length > 0 &&
                    s.approachPreview.every(r=>Math.hypot(t.x-r.x,t.y-r.y)<4) &&
                    s.approachFishes.every(f=>f.getBounds().top >= top-1 && f.getBounds().bottom <= bottom+1);
            }"""), (width, area)
            page.screenshot(path=out / f"{width}-{area}-cast.png")
            press_canvas("← ")
            wait_for("IntroScene" if area.isdigit() else "MaldivesScene")
            assert not errors, errors
        page.close()
    browser.close()
