"""Generate the web app version before deployment, after local customization."""
from pathlib import Path
import hashlib, re, sys
root=Path(__file__).parent/'veille'
version=sys.argv[1]
if not re.fullmatch(r'\d+\.\d+\.\d+',version): raise SystemExit('Expected X.Y.Z')
release=root/'release.js'
release.write_text(re.sub("export const version='[^']+';",f"export const version='{version}';",release.read_text()))
sw=root/'sw.js'
source=re.sub("const version=prefix\\+'[^']+';","const version=prefix+'BUILD';",sw.read_text())
digest=hashlib.sha256(source.encode())
for path in sorted(set(re.findall(r"'\./([^']+)'",source))):
 digest.update(path.encode());digest.update((root/path).read_bytes())
build=version+'-'+digest.hexdigest()[:12]
sw.write_text(source.replace("prefix+'BUILD'","prefix+'"+build+"'"))
print(build)
