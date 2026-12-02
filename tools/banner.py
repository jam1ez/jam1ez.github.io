"""Render the blossom art as light and dark banners for the GitHub profile README.

Usage: python3 tools/banner.py OUT_DIR
Writes OUT_DIR/banner-light.png and OUT_DIR/banner-dark.png (transparent, 2x).
Needs Google Chrome in /Applications.
"""
import pathlib, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
W, H = 1280, 560

THEMES = {
    "light": {"fg": "#1f2328", "mute": "#8c8c87", "pink": "#e8467c"},
    "dark":  {"fg": "#e6edf3", "mute": "#7d8590", "pink": "#ff6f9f"},
}

html = (ROOT / "index.html").read_text()
art = re.search(r'<pre class="art"[^>]*>.*?</pre>', html, re.S).group(0)

def page(t):
    return f"""<!doctype html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=JetBrains+Mono&display=swap" rel="stylesheet">
<style>
  html, body {{ margin: 0; background: transparent; }}
  body {{ width: {W}px; height: {H}px; position: relative; overflow: hidden;
         font-family: Inter, sans-serif; color: {t['fg']}; }}
  .art {{ position: absolute; right: 0; top: 46%; transform: translateY(-50%);
          font: 5.6px/1 'JetBrains Mono', monospace; margin: 0; color: {t['fg']};
          -webkit-mask-image: linear-gradient(to bottom, #000 80%, transparent); }}
  .art i, .art em {{ font-style: normal; color: {t['pink']}; }}
  .txt {{ position: absolute; left: 56px; bottom: 64px; }}
  h1 {{ font: 500 64px/1 Inter, sans-serif; letter-spacing: -0.045em; margin: 0 0 20px; }}
  p {{ font: 400 20px/1.5 Inter, sans-serif; margin: 0; }}
  p span {{ color: {t['mute']}; }}
  .tag {{ position: absolute; left: 56px; top: 56px; font: 15px 'JetBrains Mono', monospace; color: {t['mute']}; }}
</style>
<div class="tag">@jam1ez</div>
{art}
<div class="txt">
  <h1>jamie</h1>
  <p>vex 96Z ctrl z <span>· formerly 9568Z</span></p>
  <p>ranked first at vex worlds in 2025 and 2026</p>
</div>"""

out = pathlib.Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    for name, t in THEMES.items():
        src = pathlib.Path(tmp) / f"{name}.html"
        src.write_text(page(t))
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                        "--force-device-scale-factor=2", "--default-background-color=00000000",
                        f"--window-size={W},{H}", "--virtual-time-budget=5000",
                        f"--screenshot={out / f'banner-{name}.png'}", src.as_uri()],
                       check=True, capture_output=True)
        print("wrote", out / f"banner-{name}.png")
