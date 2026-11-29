#!/usr/bin/env python3
"""Sestaví jeden soubor dist/index.html ze zdrojů v src/."""
import pathlib
root = pathlib.Path(__file__).parent
src = root / 'src'
order = ['data.js', 'state.js', 'portal.js', 'audio.js', 'art.js', 'meta.js', 'game.js', 'ui.js', 'main.js']
js = '\n'.join((src / f).read_text(encoding='utf-8') for f in order)
css = (src / 'style.css').read_text(encoding='utf-8')
html = (src / 'index.html').read_text(encoding='utf-8')
html = html.replace('/*CSS*/', css).replace('<script>/*JS*/</script>', '<script>\n' + js.replace('</script', '<\\/script') + '\n</script>')
out = root / 'dist'
out.mkdir(exist_ok=True)
(out / 'index.html').write_text(html, encoding='utf-8')
print('dist/index.html', len(html) // 1024, 'KB')
