"""Playwright UI check for Apple Music sections (Explore: Radio + Charts +
Browse) + radio stream wiring. Run against a local server on :5000.
Writes screenshots + a log to shots/apple/.

VM limits (honest, not hidden): this VM's Chromium cannot reach ANY
external host (egress proxy tunnel fails for fonts/mzstatic/tunein), so
cover images render as grey placeholders and audible in-browser radio
playback cannot be proven headless here. The script therefore asserts
the player wiring (audio src = our /stream endpoint, server 302s) and
the signed HLS itself is verified live via curl in tests/test_apple.py
(200 + #EXTM3U for all 6 stations). "Failed to load resource" console
noise from the blocked egress is filtered out of the JS-error count.
"""
import json, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:5000"
OUT = Path(__file__).resolve().parent.parent / "shots" / "apple"
OUT.mkdir(parents=True, exist_ok=True)
LOG = []

def log(msg):
    LOG.append(msg)
    print(msg, flush=True)

def check_page(pw, width, height, tag):
    b = pw.chromium.launch()
    pg = b.new_page(viewport={"width": width, "height": height})
    errors, failed = [], []
    pg.on("console", lambda m: errors.append(m.text)
          if m.type == "error" and "Failed to load resource" not in m.text else None)
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("requestfailed", lambda r: failed.append(f"{r.url[:120]} {r.failure}"))
    pg.goto(BASE + "/", wait_until="load", timeout=60000)
    pg.wait_for_selector("#view", timeout=30000)
    # Desktop uses the icon rail; mobile (<=900px) uses the bottom bar.
    nav = ".abb-btn[data-nav='explore']" if width <= 900 else ".rail-btn[data-nav='explore']"
    pg.locator(nav).first.wait_for(state="visible", timeout=60000)
    pg.wait_for_timeout(1000)
    pg.locator(nav).first.click()
    for name in ("Apple Music Radio", "Apple Top Songs", "Browse Apple Music by Genre"):
        try:
            pg.wait_for_selector(f"text={name}", timeout=60000)
            log(f"[{tag}] section found: {name}")
        except Exception:
            log(f"[{tag}] SECTION MISSING: {name}")
    # Let the three async loaders finish + settle (each re-renders #view).
    pg.wait_for_timeout(5000)
    radio = pg.locator(".am-live").count()
    log(f"[{tag}] LIVE badges: {radio} (expect 6)")
    charts_rows = pg.locator("section:has(h2:text('Apple Top Songs')) >> tr").count()
    log(f"[{tag}] chart rows: {charts_rows} (expect 10)")
    genre_chips = pg.locator("section:has(h2:text('Browse Apple Music by Genre')) >> button.chip").count()
    log(f"[{tag}] genre chips: {genre_chips} (expect 12)")
    overflow = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    log(f"[{tag}] horizontal overflow: {overflow}")
    pg.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    pg.wait_for_timeout(800)
    pg.screenshot(path=str(OUT / f"apple-{tag}-explore.png"), full_page=False)
    genre_ok = False
    try:
        pg.locator("button.chip", has_text="Pop").first.click()
        pg.wait_for_selector("#appleGenreBox table", timeout=60000)
        genre_ok = True
        log(f"[{tag}] genre Pop table: OK")
        pg.screenshot(path=str(OUT / f"apple-{tag}-genre-pop.png"))
    except Exception as e:
        log(f"[{tag}] genre Pop FAILED: {e}")
    radio_ok = False
    try:
        pg.locator(".am-live").first.locator("xpath=ancestor::div[contains(@class,'track-card')]").click()
        time.sleep(4)
        st = pg.evaluate("""() => {
            const a = document.getElementById('audio');
            return {src: (a.currentSrc || a.src || '').slice(0, 120),
                    paused: a.paused, time: a.currentTime,
                    readyState: a.readyState};
        }""")
        log(f"[{tag}] radio audio state: {json.dumps(st)}")
        radio_ok = "/api/apple/radio/apple-music-1/stream" in st["src"]
        log(f"[{tag}] radio stream wired: {radio_ok} (audible playback VM-blocked — see header)")
        pg.screenshot(path=str(OUT / f"apple-{tag}-radio-playing.png"))
    except Exception as e:
        log(f"[{tag}] radio click FAILED: {e}")
    try:
        search_nav = ".abb-btn[data-nav='search']" if width <= 900 else ".rail-btn[data-nav='search']"
        pg.locator(search_nav).first.click()
        time.sleep(1)
        pg.locator("button[data-source='apple']").first.click()
        log(f"[{tag}] Apple source chip: present + clickable")
    except Exception as e:
        log(f"[{tag}] Apple source chip FAILED: {e}")
    log(f"[{tag}] JS errors (excl. blocked-egress resource noise): {len(errors)} {errors[:3]}")
    ext_failed = [f for f in failed if "127.0.0.1" not in f]
    log(f"[{tag}] failed requests: total {len(failed)} (local {len(failed) - len(ext_failed)}, external/blocked-egress {len(ext_failed)})")
    b.close()
    return {"tag": tag, "live_badges": radio, "chart_rows": charts_rows,
            "genre_chips": genre_chips, "genre_ok": genre_ok,
            "overflow": overflow, "radio_wired": radio_ok,
            "js_errors": errors}

with sync_playwright() as pw:
    r1 = check_page(pw, 1920, 1080, "1920")
    r2 = check_page(pw, 390, 844, "390")
(OUT / "apple-ui-test.log").write_text("\n".join(LOG) + "\n")
ok = (r1["live_badges"] == 6 and r2["live_badges"] == 6
      and r1["chart_rows"] == 10 and r2["chart_rows"] == 10
      and r1["genre_chips"] == 12 and r2["genre_chips"] == 12
      and r1["genre_ok"] and r2["genre_ok"]
      and not r1["overflow"] and not r2["overflow"]
      and r1["radio_wired"] and r2["radio_wired"]
      and not r1["js_errors"] and not r2["js_errors"])
print("RESULT:", "PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
