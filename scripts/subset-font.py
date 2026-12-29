# Makes the two font files of the site from the full Anek Latin (https://github.com/EkType/Anek).
# uv run --with fonttools --with brotli python scripts/subset-font.py design/prototype/dist/anek.woff2
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ENGLISH = [*range(0x20, 0x7F), 0xA0, 0xA3, 0xA9, 0xB0, 0xB7, 0xD7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x20AC, 0x2212]
FILES = {
    # Every page loads this one.
    "anek-latin": ENGLISH,
    # The browser loads this one when a name or a text has an accent. Its range is also in src/app/layout.tsx.
    "anek-accents": [c for c in range(0xC0, 0x180) if c != 0xD7],
}

for name, characters in FILES.items():
    # The weights and widths that the styles use. The headlines stretch from the thin and narrow end.
    font = instancer.instantiateVariableFont(TTFont(sys.argv[1]), {"wght": (200, 500, 750)})
    for glyph in font.getGlyphOrder():
        font["gvar"].variations.setdefault(glyph, [])
    options = subset.Options()
    options.layout_features = ["kern"]
    options.hinting = False
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=characters)
    subsetter.subset(font)
    font.flavor = "woff2"
    path = f"src/fonts/{name}.woff2"
    font.save(path)
    print(path, round(os.path.getsize(path) / 1024, 1), "KB")
