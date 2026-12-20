"""Crea lo ZIP per Aruba Hosting Linux dalla build di rilascio in dist/."""
import argparse
from hashlib import sha256
from datetime import datetime
import json
from pathlib import Path
import re
import tempfile
from shutil import copyfileobj
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
SITE = "https://www.mdctopologicalmanifolds.it/"


def digest_file(path):
    digest = sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def validate():
    if DIST.is_symlink() or not DIST.is_dir():
        raise ValueError("Manca la cartella dist/ della build di rilascio.")
    files = {}
    for path in DIST.rglob("*"):
        if path.is_symlink() or not (path.is_dir() or path.is_file()):
            raise ValueError(f"Percorso non regolare in dist/ — {path}")
        if path.is_file():
            name = path.relative_to(DIST).as_posix()
            if name in {".htaccess", "LEGGIMI_ARUBA.txt"} or path.suffix.lower() == ".zip":
                raise ValueError(f"File estraneo alla build — {name}")
            files[name] = path

    required = {"index.html", "en/index.html", "404.html", "en/404.html", ".nojekyll",
                ".well-known/security.txt", "_headers", "build-info.json", "robots.txt",
                "sitemap.xml", "feed.xml", "en/feed.xml"}
    if not required.issubset(files):
        raise ValueError("File mancanti in dist/ — " + ", ".join(sorted(required - files.keys())))
    info = json.loads(files["build-info.json"].read_text(encoding="utf-8"))
    inventory = info.get("files", {})
    if not isinstance(inventory, dict) or set(inventory) != set(files) - {"build-info.json"}:
        raise ValueError("File mancanti o estranei rispetto alla build. Rigenera il sito.")
    for name, digest in inventory.items():
        if digest_file(files[name]) != digest:
            raise ValueError(f"File cambiato dopo la build — {name}")
    package = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    version = info["version"]
    if version != package["version"] or not re.fullmatch(r"\d+\.\d+\.\d+", version):
        raise ValueError("Versione della build diversa da package.json o non valida.")
    if info["preview"] or info["editorial"] or not info["indexable"] or info["languages"] != ["it", "en"]:
        raise ValueError("Occorre una build di rilascio indicizzabile IT/EN senza bozze.")

    pages = {name for name in files if name.endswith(".html")}
    it = {name for name in pages if "/" not in name}
    if (pages != it | {"en/" + name for name in it} or len(it) != info["pagesPerLanguage"]
            or len(pages) != info["pages"]):
        raise ValueError("Le pagine IT/EN non corrispondono alla build.")

    urls = set()
    for name in sorted(pages - {"404.html", "en/404.html"}):
        url = SITE + name.removesuffix("index.html") if name in {"index.html", "en/index.html"} else SITE + name
        urls.add(url)
        if f'<link rel="canonical" href="{url}">' not in files[name].read_text(encoding="utf-8"):
            raise ValueError(f"URL canonico errato in {name}. Rigenera la build con SITE_URL={SITE}")
    sitemap = ET.parse(files["sitemap.xml"])
    if {el.text for el in sitemap.iterfind(".//{*}loc")} != urls:
        raise ValueError("La sitemap non corrisponde agli URL pubblici Aruba.")
    if f"Sitemap: {SITE}sitemap.xml" not in files["robots.txt"].read_text(encoding="utf-8").splitlines():
        raise ValueError("Dominio errato in robots.txt.")
    for prefix in ("", "en/"):
        feed = ET.parse(files[prefix + "feed.xml"])
        if (feed.findtext("channel/link") != SITE + prefix + "blog.html"
                or any(el.text not in urls for el in feed.findall("channel/item/link"))):
            raise ValueError(f"Link errato in {prefix}feed.xml.")
    return files, info


def instructions(info):
    count = info["pagesPerLanguage"]
    return f"""TOPOLOGICAL MANIFOLDS {info['version']} — ARUBA HOSTING LINUX
{SITE}

Sito statico con {count} pagine in italiano e {count} in inglese.

1. Salva una copia del sito già pubblicato e del file .htaccess. Se contiene regole personalizzate, integrale con quelle dell’archivio prima del caricamento.
2. Estrai lo ZIP e trasferisci il contenuto via FTPS in una cartella pubblica pulita. Sovrascrivendo soltanto i file omonimi rimarrebbero online risorse di versioni precedenti. Conserva separatamente i file di configurazione del dominio e i contenuti estranei al sito. Mantieni index.html, en/, assets/, geometry/ e media/ allo stesso livello, senza cartelle intermedie.
3. Includi i file nascosti, in particolare .htaccess e .well-known/. Puoi lasciare questo promemoria sul tuo computer.
4. Verifica la home in entrambe le lingue, la ricerca di corsi e contatti, il CV in PDF, i laboratori, il confronto dei modelli e la mappa della ricerca e i tre PDF Uni.ON in Didattica. Prima del caricamento verifica lo spazio su disco e il limite di trasferimento per il volume di Chimica.

Il sito è già compilato. Per aggiornarne i sorgenti usa la repository GitHub.
"""


def package(output):
    files, info = validate()
    version = info["version"]
    config = (ROOT / "deploy/aruba/.htaccess").read_text(encoding="utf-8")
    extra = {".htaccess": config.replace("@VERSION@", version).encode("utf-8"),
             "LEGGIMI_ARUBA.txt": instructions(info).encode("utf-8")}
    if output.resolve().is_relative_to(DIST):
        raise ValueError("Scegli una cartella di destinazione esterna a dist/.")
    output.mkdir(parents=True, exist_ok=True)
    target = output / f"Topological_Manifolds_v{version}_ARUBA_LINUX_DEPLOY.zip"
    # Ordine, data e permessi indipendenti dalla macchina che confeziona lo ZIP.
    timestamp = datetime.fromisoformat(info["generatedAt"].replace("Z", "+00:00")).timetuple()[:6]
    with tempfile.TemporaryDirectory(dir=output) as temp:
        archive = Path(temp) / target.name
        with zipfile.ZipFile(archive, "w") as bundle:
            for name in sorted(files.keys() | extra.keys()):
                entry = zipfile.ZipInfo(name, timestamp)
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                if name in extra:
                    bundle.writestr(entry, extra[name], compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
                else:
                    entry.compress_type = zipfile.ZIP_DEFLATED
                    with files[name].open("rb") as source, bundle.open(entry, "w") as destination:
                        copyfileobj(source, destination, length=1024 * 1024)
        with zipfile.ZipFile(archive) as bundle:
            bad = bundle.testzip()
            if bad is not None:
                raise ValueError(f"Verifica CRC fallita per {bad}")
        archive.replace(target)
    print(f"{target} — {info['pages']} pagine, {len(files) + len(extra)} file, CRC verificato.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=ROOT / "reports",
                        help="Destinazione dello ZIP (predefinita reports/).")
    try:
        package(parser.parse_args().output_dir)
    except (OSError, ValueError, KeyError, ET.ParseError, zipfile.BadZipFile) as error:
        parser.error(str(error))
