# Inline the grunge mask into the high-energy reel page (Chrome won't load a CSS mask from file:// otherwise).
import base64, pathlib
here = pathlib.Path(__file__).parent
b = base64.b64encode((here / 'art/grunge.png').read_bytes()).decode()
src = (here / 'standfx.src.html').read_text()
(here / 'standfx.html').write_text(src.replace('url(GRUNGE)', 'url(data:image/png;base64,%s)' % b))
