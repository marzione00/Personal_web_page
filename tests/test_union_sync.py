"""Offline tests for selecting and checking the Uni.ON source editions."""
from hashlib import sha256
import importlib.util
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch


script = Path(__file__).resolve().parents[1] / 'scripts/union-sync.py'
spec = importlib.util.spec_from_file_location('union_sync', script)
sync = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sync)

PDF = b'%PDF-1.6\n%%EOF'
HASH = sha256(PDF).hexdigest()
NEW_REF = 'b' * 40


def book(name):
    record = dict(id=sync.BOOKS[name], file=name, repo='example/' + Path(name).stem, ref='a' * 40,
                  sha256=HASH, bytes=len(PDF), pages=1)
    if name == 'chimica.pdf':
        record.update(release='sample-release', asset='UniON_Dispensa_example.pdf')
    else:
        record.update(path='edizione/libro.pdf')
    return record


def release():
    return dict(tag_name='sample-release', draft=False, prerelease=False, assets=[
        dict(name='example-cover.pdf'),
        dict(name='example-workbook.pdf'),
        dict(name='example-guide.pdf'),
        dict(name='UniON_Dispensa_example.pdf', id=42, size=len(PDF), digest='sha256:' + HASH),
    ])


class SourceEditions(unittest.TestCase):
    def setUp(self):
        stub = patch.object(sync, 'api')
        self.api = stub.start()
        self.addCleanup(stub.stop)

    def test_math_and_physics_resolve_both_files_at_one_revision(self):
        for name in ('matematica.pdf', 'fisica.pdf'):
            source = book(name)
            for latest in (False, True):
                with self.subTest(name=name, latest=latest):
                    base = 'repos/' + source['repo']
                    ref = NEW_REF if latest else source['ref']
                    url = base + '/contents/edizione/libro.pdf?ref=' + ref
                    calls = {
                        (base + '/contents/edizione/SHA256SUMS?ref=' + ref, True):
                            f"{'0' * 64}  edizione/other.pdf\n{HASH} *edizione/libro.pdf\n",
                        (url, False): {'size': len(PDF)},
                    }
                    if latest:
                        calls[(base + '/commits/main', False)] = {'sha': ref}
                    self.api.side_effect = lambda endpoint, raw=False: calls.pop((endpoint, raw))
                    self.assertEqual(sync.resolve(source, latest), (dict(source, ref=ref), url))
                    self.assertFalse(calls)

    def test_missing_or_duplicate_manual_checksum_is_rejected(self):
        line = HASH + '  edizione/libro.pdf\n'
        for checks in ('', line * 2):
            with self.subTest(checks=checks):
                self.api.return_value = checks
                with self.assertRaises(ValueError):
                    sync.resolve(book('matematica.pdf'), False)

    def test_changed_digest_at_registered_revision_is_rejected(self):
        self.api.side_effect = ['0' * 64 + '  edizione/libro.pdf\n', {'size': len(PDF)}]
        with self.assertRaises(ValueError):
            sync.resolve(book('fisica.pdf'), False)

    def test_chemistry_uses_full_volume_from_stable_release(self):
        source = book('chimica.pdf')
        base = 'repos/' + source['repo']
        for latest in (False, True):
            with self.subTest(latest=latest):
                data = release()
                if latest:
                    data.update(tag_name='ed9')
                    data['assets'][-1].update(name='UniON_Dispensa_ed9.pdf')
                tag = data['tag_name']
                ref = NEW_REF if latest else source['ref']
                calls = {
                    base + '/releases/' + ('latest' if latest else 'tags/' + tag): data,
                    base + '/commits/' + tag: {'sha': ref},
                }
                self.api.side_effect = calls.pop
                expected = dict(source, ref=ref, release=tag, asset=data['assets'][-1]['name'])
                self.assertEqual(sync.resolve(source, latest), (expected, base + '/releases/assets/42'))
                self.assertFalse(calls)

    def test_chemistry_prefers_reading_but_preserves_pinned_format(self):
        source = book('chimica.pdf')
        data = release()
        reading = dict(data['assets'][-1], name='UniON_Chimica_Lettura.pdf', id=43)
        data['assets'].extend([reading, dict(name='UniON_Chimica_Stampa.pdf')])
        pinned = dict(source, asset=reading['name'])
        for latest, record, expected, asset_id in (
                (True, source, pinned, 43), (False, source, source, 42), (False, pinned, pinned, 43)):
            with self.subTest(latest=latest, asset=record['asset']):
                self.api.side_effect = [data, {'sha': record['ref']}]
                selected, url = sync.resolve(record, latest)
                self.assertEqual(selected, expected)
                self.assertTrue(url.endswith('/releases/assets/' + str(asset_id)))

    def test_chemistry_rejects_invalid_reading_copy_even_if_archive_exists(self):
        for problem in ('missing digest', 'duplicate'):
            with self.subTest(problem=problem):
                data = release()
                reading = dict(data['assets'][-1], name='UniON_Chimica_Lettura.pdf', id=43)
                data['assets'].append(reading)
                if problem == 'duplicate':
                    data['assets'].append(dict(reading, id=44))
                else:
                    del reading['digest']
                self.api.return_value = data
                with self.assertRaises(ValueError):
                    sync.resolve(book('chimica.pdf'), True)

    def test_chemistry_rejects_missing_or_ambiguous_volume_and_incomplete_release(self):
        for problem in ('missing', 'ambiguous', 'draft', 'prerelease', 'digest'):
            with self.subTest(problem=problem):
                data = release()
                if problem == 'missing':
                    data['assets'].pop()
                elif problem == 'ambiguous':
                    data['assets'].append(dict(data['assets'][-1], id=44, name='UniON_Dispensa_extra.pdf'))
                elif problem == 'digest':
                    del data['assets'][-1]['digest']
                else:
                    data[problem] = True
                self.api.return_value = data
                with self.assertRaises(ValueError):
                    sync.resolve(book('chimica.pdf'), True)

    def test_local_validation_including_same_size_change(self):
        with TemporaryDirectory() as folder:
            path = Path(folder) / 'fisica.pdf'
            source = book(path.name)
            path.write_bytes(PDF)
            sync.validate(path, source)
            for data in (PDF[:-1], PDF.replace(b'PDF', b'XYZ'), PDF.replace(b'1.6', b'1.7')):
                with self.subTest(data=data):
                    path.write_bytes(data)
                    with self.assertRaises(ValueError):
                        sync.validate(path, source)
            self.api.assert_not_called()


class CatalogPrivacy(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)

        def patched(stub):
            value = stub.start()
            self.addCleanup(stub.stop)
            return value

        patched(patch.multiple(sync, ROOT=root, CACHE=root / 'cache', CATALOG=root / 'public.json',
                               SOURCES=root / 'private.json'))
        self.api = patched(patch.object(sync, 'api'))
        patched(patch.object(sync.subprocess, 'check_output', return_value='Pages: 12'))
        patched(patch('builtins.print'))
        self.sources = [book(name) for name in sync.BOOKS]
        self.public = [sync.public_record(b, 'union-old') for b in self.sources]
        sync.SOURCES.write_text(json.dumps(self.sources))
        sync.CATALOG.write_text(json.dumps(self.public))
        sync.CACHE.mkdir()
        for name in sync.BOOKS:
            (sync.CACHE / name).write_bytes(PDF)

    def test_offline_needs_no_local_sources_or_network(self):
        sync.SOURCES.unlink()
        sync.main(['--offline'])
        self.api.assert_not_called()

    def test_check_does_not_change_files(self):
        with patch.object(sync, 'resolve', side_effect=lambda b, latest: (b, 'unused')) as resolve:
            sync.main(['--check'])
            self.assertEqual(resolve.call_count, 3)
        self.api.assert_not_called()
        self.assertEqual(sync.SOURCES.read_text(), json.dumps(self.sources))
        self.assertEqual(sync.CATALOG.read_text(), json.dumps(self.public))

    def test_update_changes_only_public_fields_and_requires_new_tag(self):
        updated_pdf = PDF + b'\n'
        changed = dict(self.sources[0], ref=NEW_REF, bytes=len(updated_pdf), sha256=sha256(updated_pdf).hexdigest())

        def resolver(b, latest):
            return (changed if b['file'] == changed['file'] else b), 'example-api'

        self.api.side_effect = lambda endpoint, raw, output: output.write(updated_pdf)
        with patch.object(sync, 'resolve', side_effect=resolver):
            for args in ([], ['--release-tag', 'union-old']):
                with self.assertRaisesRegex(ValueError, 'release-tag'):
                    sync.main(['--update', *args])
            self.api.assert_not_called()
            sync.main(['--update', '--release-tag', 'union-new'])
        private = json.loads(sync.SOURCES.read_text())
        self.assertEqual(private[0], dict(changed, pages=12))
        public = json.loads(sync.CATALOG.read_text())
        self.assertEqual(len(public), 3)
        self.assertEqual(public[0]['sha256'], changed['sha256'])
        for row in public:
            self.assertEqual(set(row), {'id', 'file', 'pages', 'bytes', 'sha256', 'releaseTag'})
            self.assertEqual(row['releaseTag'], 'union-new')
        sync.main(['--offline'])


if __name__ == '__main__':
    unittest.main()
