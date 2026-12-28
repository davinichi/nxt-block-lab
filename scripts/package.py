"""Build portable NBL archives from the checked-out source; no credentials required."""
from pathlib import Path
import hashlib
import json
import zipfile
ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'source'
VERSION = json.loads((SOURCE / 'package.json').read_text(encoding='utf-8'))['version']
RELEASES = ROOT / 'releases'
RELEASES.mkdir(exist_ok=True)

def entries():
    for folder in ('dist', 'out', 'tests', 'tools', 'types', 'typecheck'):
        yield from (p for p in sorted((SOURCE / folder).rglob('*')) if p.is_file())
    for name in ('package.json', 'package-lock.json', 'typecheck.config.json', 'stage.mjs', 'server.mjs', '.gitattributes', '.gitignore'):
        yield SOURCE / name

def write_zip(path, files):
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as archive:
        for actual, name in files:
            info = zipfile.ZipInfo(name, (2026, 11, 29, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, actual.read_bytes())
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None

web = [(p, p.relative_to(SOURCE/'out').as_posix()) for p in sorted((SOURCE/'out').rglob('*')) if p.is_file()]
write_zip(RELEASES / f'nbl-web-{VERSION}.zip', web)
source = [(p, p.relative_to(ROOT).as_posix()) for p in entries()]
source += [(p, p.relative_to(ROOT).as_posix()) for p in sorted((ROOT/'docs').rglob('*')) if p.is_file()]
source += [(ROOT/name, name) for name in ('LICENSE.txt', 'README.md', 'CHANGELOG.md', 'scripts/package.py', '.gitignore')]
write_zip(RELEASES / f'nbl-source-{VERSION}.zip', source)
manifest = {'version': VERSION, 'provenance': json.loads((ROOT/'docs/PROVENANCE.json').read_text(encoding='utf-8')), 'web_files': {name: hashlib.sha256(p.read_bytes()).hexdigest() for p, name in web}}
(RELEASES/'MANIFEST.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
(RELEASES/'SHA256SUMS.txt').write_text(''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.name+'\n' for p in sorted(RELEASES.glob('*.zip'))), encoding='utf-8')
print(f'Created web and source archives for {VERSION}; {len(web)} public files.')
