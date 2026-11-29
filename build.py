#!/usr/bin/env python3
"""Sestaví jeden soubor dist/index.html ze zdrojů v src/."""
import pathlib
root = pathlib.Path(__file__).parent
src = root / 'src'
order = ['data.js', 'state.js', 'portal.js', 'audio.js', 'art.js', 'meta.js', 'game.js', 'ui.js', 'main.js']
js = '\n'.join((src / f).read_text(encoding='utf-8') for f in order)
import base64, shutil
def font(f, rng):
    d = base64.b64encode((src / f).read_bytes()).decode()
    return "@font-face{font-family:'Lilita One';font-style:normal;font-weight:400;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}\n" % (d, rng)
css = font('lilita-one-latin-400-normal.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD')
css += font('lilita-one-latin-ext-400-normal.woff2', 'U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF')
css += (src / 'style.css').read_text(encoding='utf-8')
html = (src / 'index.html').read_text(encoding='utf-8')
html = html.replace('/*CSS*/', css).replace('<script>/*JS*/</script>', '<script>\n' + js.replace('</script', '<\\/script') + '\n</script>')
out = root / 'dist'
out.mkdir(exist_ok=True)
(out / 'index.html').write_text(html, encoding='utf-8')
if (out / 'zvuky').exists(): shutil.rmtree(out / 'zvuky')
shutil.copytree(src / 'zvuky', out / 'zvuky')
print('dist/index.html', len(html) // 1024, 'KB')
