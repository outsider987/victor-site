"""Record short loops of the public works running: python3 tools/capture/clips.py [id ...]
Needs Playwright, Chrome, ffmpeg and ImageMagick. Writes public/works/<id>/clip.mp4 and poster.webp.
CypherLab and Mediconcen are not public: their clips are drawn in scenes/, with made-up data, once per language."""
import base64
import math
import sys
import tempfile
from pathlib import Path
from subprocess import run

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SECONDS = 9


def dismiss(page):
    for name in ("只用必要的", "拒絕", "我同意", "同意"):
        button = page.get_by_role("button", name=name, exact=True)
        if button.count():
            button.first.click()
            page.wait_for_timeout(600)
            return


def glide(distance):
    """Scroll down and back so the loop has no jump."""
    def act(page):
        steps = SECONDS * 30
        page.evaluate(
            """([d, ms]) => { document.documentElement.style.scrollBehavior = 'auto';
              const t0 = performance.now();
              const f = (t) => { const k = Math.min(1, (t - t0) / ms); scrollTo(0, d * (1 - Math.cos(k * 2 * Math.PI)) / 2); if (k < 1) requestAnimationFrame(f); };
              requestAnimationFrame(f); }""",
            [distance, steps / 30 * 1000],
        )
    return act


def boot_slot(page):
    page.wait_for_function("+(document.getElementById('bootSplash')?.getAttribute('aria-valuenow') ?? 100) >= 100", timeout=35000)
    page.wait_for_timeout(1500)
    for x, y, wait in ((640, 680, 4000), (1008, 611, 3000)):  # start, then the first machine
        page.mouse.click(x, y)
        page.wait_for_timeout(wait)


def spin(page):
    page.mouse.click(1192, 560)


def hide_alerts(page):
    page.add_style_tag(content="#duel-flash, #callout { display: none !important }")
    page.wait_for_timeout(1500)  # the first frame must be painted without them


SCENES = (Path(__file__).parent / "scenes").as_uri()


def play(page):
    page.evaluate("play()")


# id: (address, viewport height at 1280 wide, set up, act while recording[, seconds])
CLIPS = {
    "cypherlab": (f"{SCENES}/cypherlab.html", 800, None, play, 54.3),
    "cypherlab.zh": (f"{SCENES}/cypherlab.html?lang=zh", 800, None, play, 54.3),
    "mediconcen": (f"{SCENES}/mediconcen.html", 800, None, play, 20),
    "mediconcen.zh": (f"{SCENES}/mediconcen.html?lang=zh", 800, None, play, 20),
    "vote": ("https://vote.outsider987.workers.dev/?source=replay&mode=mayor&t=0.5&intro=0&c=63000", 800, hide_alerts, lambda p: p.mouse.click(50, 762)),
    "3ccash": ("https://3ccash.com/", 800, dismiss, glide(1500)),
    "temple": ("https://courage-mazu.com/shop", 800, dismiss, glide(1100)),
    "xiyou": ("https://xiyou-demo.outsider987.workers.dev/", 720, boot_slot, spin),
    "betcorgi": ("https://casino-ail.pages.dev/casino/crashGame", 800, None, None),
}


def record(browser, name):
    url, height, before, during, seconds = (*CLIPS[name], SECONDS)[:5]
    work, _, lang = name.partition(".")
    end = f".{lang}" if lang else ""
    page = browser.new_page(viewport={"width": 1280, "height": height}, device_scale_factor=1.25, locale="zh-TW")
    page.goto(url, wait_until="load", timeout=45000)
    page.wait_for_timeout(5000)
    if before:
        before(page)
    frames = []
    cdp = page.context.new_cdp_session(page)

    def on_frame(event):
        frames.append((event["metadata"]["timestamp"], base64.b64decode(event["data"])))
        if not page.is_closed():
            cdp.send("Page.screencastFrameAck", {"sessionId": event["sessionId"]})

    cdp.on("Page.screencastFrame", on_frame)
    cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 92, "maxWidth": 1600, "maxHeight": 1000})
    if during:
        during(page)
    page.wait_for_timeout(seconds * 1000)
    cdp.remove_listener("Page.screencastFrame", on_frame)
    cdp.send("Page.stopScreencast")
    page.close()
    assert len(frames) > seconds * 8, f"{name}: only {len(frames)} frames"
    out = ROOT / "public/works" / work / f"clip{end}.mp4"
    out.parent.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        lines = []
        for i, (at, data) in enumerate(frames):
            (Path(tmp) / f"{i}.jpg").write_bytes(data)
            hold = frames[i + 1][0] - at if i + 1 < len(frames) else 1 / 30
            lines.append(f"file '{i}.jpg'\nduration {max(hold, 0.001):.4f}")
        (Path(tmp) / "list.txt").write_text("\n".join(lines))
        run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-i", f"{tmp}/list.txt", "-t", str(seconds),
             "-vf", "fps=30,scale=1600:-2:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow",
             "-crf", "29", "-movflags", "+faststart", "-an", str(out)], check=True)
        run(["ffmpeg", "-v", "error", "-y", "-i", str(out), "-frames:v", "1", "-quality", "84", str(out.with_name(f"poster{end}.webp"))], check=True)
    if url.startswith(SCENES):
        page = browser.new_page(viewport={"width": 640, "height": 800})
        page.goto(f"{url}{'&' if '?' in url else '?'}phone")
        page.wait_for_timeout(1500)
        page.screenshot(path=f"{tmp}.png")
        page.close()
        run(["convert", f"{tmp}.png", "-strip", "-quality", "84", str(out.with_name(f"phone{end}.webp"))], check=True)
        Path(f"{tmp}.png").unlink()
    print(name, len(frames), "frames", f"{math.ceil(out.stat().st_size / 1024)} KB", flush=True)


with sync_playwright() as p:
    chrome = p.chromium.launch(channel="chrome", args=["--enable-gpu", "--use-angle=gl", "--ozone-platform=x11", "--ignore-gpu-blocklist"])
    for work in sys.argv[1:] or CLIPS:
        record(chrome, work)
    chrome.close()
