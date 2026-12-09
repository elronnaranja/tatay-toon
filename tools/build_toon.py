"""Bundle the character code into web/toon.js for a film.

Usage:  python tools/build_toon.py projects/<film>

toon.js = engine/web/toonbase.js
        + characters/tatay.js     (own scope; exports tatay, rick (old alias), OUTFIT, PROPS, HATS, FACES, SIT_LIFT, handAt, headOf, DRAW; its SKIN is exported as TSKIN
                                   because toonbase.js already exports a SKIN)
        + characters/animals.js   (own scope; every animal function and ANIMALS)
        + the film's *_ext.js     (own scope, sees __tatay and __animals; exports what its `// BUNDLE-EXPORTS:` line lists)
        + the film's *_cast.js    (own scope; exports CAST).
Each file is wrapped in its own function scope, so files may share helper names without clashing, and their import/export lines are rewritten
so the bundle is one valid ES module. Re-run after ANY edit to the character, animal, ext or cast files, or the render uses stale characters.
(--look tatay is still accepted; the Tatay toon look is the only look.)
"""
import sys, os, glob, re

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:] if not a.startswith("--")]
look = "tatay"
if "--look" in sys.argv:
    look = sys.argv[sys.argv.index("--look") + 1]; args = [a for a in args if a != look]
proj = os.path.abspath(args[0])
rd = lambda p: open(p, encoding="utf-8-sig").read()

def unmodule(src):
    """strip import lines and turn exports into plain declarations (the file becomes a function body)"""
    src = re.sub(r"^\s*import\s[^\n]*\n", "", src, flags=re.M)
    src = re.sub(r"^\s*export\s*\{[^}]*\};?\s*$", "", src, flags=re.M)
    src = re.sub(r"^\s*export\s+(const|let|function|class)\s", r"\1 ", src, flags=re.M)
    return src

parts = [rd(os.path.join(root, "engine/web/toonbase.js"))]
ret = "tatay, rick, OUTFIT, PROPS, HATS, FACES, SKIN, SIT_LIFT, handAt, headOf, DRAW"
parts.append("const __tatay = (() => {\n" + unmodule(rd(os.path.join(root, "characters/tatay.js"))) + "\nreturn { " + ret + " };\n})();\n"
             "export const { tatay, rick, OUTFIT, PROPS, HATS, FACES, SIT_LIFT, handAt, headOf, DRAW } = __tatay;\nexport const TSKIN = __tatay.SKIN;\n")
asrc = unmodule(rd(os.path.join(root, "characters/animals.js")))
anames = re.findall(r"^export const (\w+) = \(g,", rd(os.path.join(root, "characters/animals.js")), flags=re.M) or ["goat", "pigeon", "dog", "duck", "ox"]   # every animal function (2026-12-03: no more hard-coded list)
alist = ", ".join([n for n in anames if n != "ANIMALS"] + ["ANIMALS"])
parts.append("const __animals = (() => {\nconst { DRAW } = __tatay;\n" + asrc + "\nreturn { " + alist + " };\n})();\n"
             "export const { " + alist + " } = __animals;\n")
for ext in sorted(glob.glob(os.path.join(proj, "*_ext.js"))):
    body = unmodule(rd(ext))
    names = re.search(r"//\s*BUNDLE-EXPORTS:\s*([^\n]+)", body)
    ex = [n.strip() for n in names.group(1).split(",")] if names else []
    parts.append("const __ext = (() => {\nconst { tatay, DRAW, PROPS, SKIN, handAt, headOf, OUTFIT, HATS, FACES } = __tatay;\nconst { " + alist + " } = __animals;\n" + body
                 + "\nreturn { " + ", ".join(ex) + " };\n})();\n" + ("export const { " + ", ".join(ex) + " } = __ext;\n" if ex else ""))
for cast in glob.glob(os.path.join(proj, "*_cast.js")):
    parts.append("const __cast = (() => {\nconst { SKIN } = __tatay;\n" + unmodule(rd(cast)) + "\nreturn { CAST };\n})();\nexport const CAST = __cast.CAST;\n")
out = os.path.join(proj, "web/toon.js")
open(out, "w", encoding="utf-8").write("\n".join(parts))
print("wrote", out, f"(look={look})")
