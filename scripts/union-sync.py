"""Read only the three full Uni.ON editions. No push, upload, or publication."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / 'content/union.json'
CACHE = ROOT / '.union-cache'
SOURCES = ROOT / '.union-sources.json'
BOOKS = {'matematica.pdf': 'union-math', 'fisica.pdf': 'union-phys', 'chimica.pdf': 'union-chem'}
PUBLIC_FIELDS = {'id', 'file', 'pages', 'bytes', 'sha256', 'releaseTag'}
CHEM_READING = 'UniON_Chimica_Lettura.pdf'


def records(path):
    if path.is_symlink() or not path.is_file():
        raise ValueError('File locale mancante o non valido — ' + path.name)
    rows = json.loads(path.read_text(encoding='utf-8'))
    if len(rows) != len(BOOKS) or {r['file']: r['id'] for r in rows} != BOOKS:
        raise ValueError('Catalogo Uni.ON non valido')
    return {row['file']: row for row in rows}


def public_record(book, tag):
    # Only these fields may leave the editor's machine.
    return dict(id=BOOKS[book['file']], file=book['file'], pages=book['pages'],
                bytes=book['bytes'], sha256=book['sha256'], releaseTag=tag)


def api(endpoint, raw=False, output=None):
    cmd = ['gh', 'api', '--hostname', 'github.com', endpoint]
    if raw:
        cmd.extend(['-H', 'Accept: application/octet-stream' if '/releases/assets/' in endpoint
                    else 'Accept: application/vnd.github.raw+json'])
    result = subprocess.run(cmd, check=True, stdout=output or subprocess.PIPE)
    if output is None:
        return result.stdout.decode('utf-8') if raw else json.loads(result.stdout)


def resolve(book, latest):
    repo = 'repos/' + book['repo']
    selected = book.copy()
    if book['file'] == 'chimica.pdf':
        endpoint = 'latest' if latest else 'tags/' + book['release']
        release = api(repo + '/releases/' + endpoint)
        # A pinned edition keeps its original format even if a reading copy
        # was added later. Reject an invalid preferred asset instead of silently
        # switching to a different edition.
        assets = [a for a in release['assets'] if a['name'] == CHEM_READING]
        use_reading = bool(assets) if latest else book['asset'] == CHEM_READING
        if not use_reading:
            assets = [a for a in release['assets'] if re.fullmatch(r'UniON_Dispensa_[A-Za-z0-9._-]+\.pdf', a['name'])]
        if len(assets) != 1 or release['draft'] or release['prerelease']:
            raise ValueError('Controllare la release di Chimica. Volume definitivo non univoco.')
        asset = assets[0]
        digest = asset.get('digest') or ''
        if not re.fullmatch(r'sha256:[a-f0-9]{64}', digest):
            raise ValueError('Impronta della release assente')
        tag = release['tag_name']
        if not re.fullmatch(r'[A-Za-z0-9._-]+', tag):
            raise ValueError('Tag non valido')
        selected.update(release=tag, asset=asset['name'], bytes=asset['size'],
                        ref=api(repo + '/commits/' + tag)['sha'], sha256=digest[7:])
        url = repo + '/releases/assets/' + str(asset['id'])
    else:
        rev = api(repo + '/commits/main')['sha'] if latest else book['ref']
        checks = api(repo + '/contents/edizione/SHA256SUMS?ref=' + rev, raw=True)
        matches = re.findall(r'^([0-9a-f]{64})[ \t]+\*?edizione/libro\.pdf\s*$', checks, re.M)
        if len(matches) != 1:
            raise ValueError('Verificare edizione/SHA256SUMS di ' + book['repo'])
        url = repo + '/contents/edizione/libro.pdf?ref=' + rev
        selected.update(ref=rev, sha256=matches[0], bytes=api(url)['size'], path='edizione/libro.pdf')
    if not latest and selected != book:
        raise ValueError('La versione registrata è cambiata. Verificare ' + book['repo'])
    return selected, url


def validate(path, book):
    if path.is_symlink() or path.stat().st_size != book['bytes']:
        raise ValueError('Dimensione errata per ' + book['file'])
    digest = sha256()
    with path.open('rb') as pdf:
        if pdf.read(5) != b'%PDF-':
            raise ValueError('PDF non valido')
        pdf.seek(0)
        for block in iter(lambda: pdf.read(1024 * 1024), b''):
            digest.update(block)
    if digest.hexdigest() != book['sha256']:
        raise ValueError('Impronta errata per ' + book['file'])


def sync(edition, *, check, release_tag):
    sources = records(SOURCES)
    resolved = {}
    changed = False
    for name in BOOKS:
        book = sources[name]
        if not re.fullmatch(r'[A-Za-z0-9-]+/[A-Za-z0-9_.-]+', book['repo']):
            raise ValueError('Repository non valida')
        new, url = resolve(book, latest=True)
        different = new['sha256'] != edition[name]['sha256']
        print(name, 'nuova edizione' if different else 'stessa edizione')
        changed |= different
        resolved[name] = (new, url)
    if check:
        return
    if changed and (not release_tag or release_tag in {b['releaseTag'] for b in edition.values()}):
        raise ValueError('Per aggiornare i PDF specifica un nuovo --release-tag pubblico')
    CACHE.mkdir(mode=0o700, exist_ok=True)
    with TemporaryDirectory(dir=ROOT) as folder:
        pending, updated = [], []
        for name, (new, url) in resolved.items():
            current = CACHE / name
            if new['sha256'] == edition[name]['sha256']:
                new['pages'] = edition[name]['pages']
                if current.exists():
                    validate(current, new)
                    updated.append(new)
                    continue
            path = Path(folder) / name
            with path.open('wb') as output:
                api(url, raw=True, output=output)
            validate(path, new)
            info = subprocess.check_output(['pdfinfo', str(path)], text=True)
            pages = re.search(r'^Pages:\s+([1-9]\d*)', info, re.M)
            if not pages:
                raise ValueError('Numero di pagine non disponibile per ' + name)
            new['pages'] = int(pages[1])
            pending.append((path, current))
            updated.append(new)
        private = Path(folder) / 'sources.json'
        private.write_text(json.dumps(updated, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        private.chmod(0o600)
        if changed:
            public = Path(folder) / 'union.json'
            rows = [public_record(b, release_tag) for b in updated]
            public.write_text(json.dumps(rows, indent=2) + '\n', encoding='utf-8')
        for source, target in pending:
            source.replace(target)
        private.replace(SOURCES)
        if changed:
            public.replace(CATALOG)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--check', action='store_true', help='Confronta le edizioni senza scaricarle.')
    mode.add_argument('--update', action='store_true', help='Verifica e aggiorna le edizioni locali e il catalogo.')
    mode.add_argument('--offline', action='store_true', help='Verifica i PDF già presenti senza usare la rete.')
    parser.add_argument('--release-tag', help='Tag della nuova raccolta pubblica, ad esempio union-AAAA-MM-GG.')
    args = parser.parse_args(argv)
    if args.release_tag is not None and (not args.update or not re.fullmatch(r'union-[A-Za-z0-9_-]+', args.release_tag)):
        parser.error('Usare --release-tag union-AAAA-MM-GG solo con --update')
    edition = records(CATALOG)
    if any(set(row) != PUBLIC_FIELDS for row in edition.values()) or len({r['releaseTag'] for r in edition.values()}) != 1:
        raise ValueError('Catalogo pubblico Uni.ON non valido')
    if CACHE.is_symlink():
        raise ValueError('Cartella non valida')
    if args.offline:
        for name, book in edition.items():
            validate(CACHE / name, book)
            print(name, 'verificato')
    else:
        sync(edition, check=args.check, release_tag=args.release_tag)


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError, KeyError) as error:
        raise SystemExit(str(error))
