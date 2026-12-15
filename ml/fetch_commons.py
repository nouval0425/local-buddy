import argparse
import csv
import hashlib
import shutil
from pathlib import Path
from time import sleep
from urllib.error import HTTPError
from urllib.parse import quote, unquote, urlparse
from urllib.request import Request, urlopen


def main():
    parser = argparse.ArgumentParser(description="Retrieve the recorded Wikimedia Commons files.")
    parser.add_argument("manifest", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--preview", action="store_true", help="Retrieve 960px JPEG previews for smoke tests.")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    unavailable = []
    with args.manifest.open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            page = urlparse(row["source_url"])
            name = unquote(page.path.removeprefix("/wiki/File:")).replace(" ", "_")
            file = Path(row["file"])
            if (page.scheme != "https" or page.netloc != "commons.wikimedia.org"
                    or not page.path.startswith("/wiki/File:") or not name or "/" in name
                    or file.name != row["file"] or file.name in {"", ".", ".."}):
                raise ValueError("Expected a Commons File page and a local filename.")
            destination = args.output / file
            if destination.exists():
                continue
            hashed = hashlib.md5(name.encode(), usedforsecurity=False).hexdigest()
            key = f"{hashed[0]}/{hashed[:2]}/{quote(name)}"
            if args.preview:
                if file.suffix.lower() not in {".jpg", ".jpeg"}:
                    raise ValueError("Preview download is only available for JPEG files.")
                url = f"https://thumb.wikimedia.org/wikipedia/commons/thumb/{key}/960px-{quote(name)}"
            else:
                url = f"https://upload.wikimedia.org/wikipedia/commons/{key}"
            request = Request(url, headers={"User-Agent": "Local-Buddy/0.1 (research smoke test)"})
            partial = destination.with_suffix(destination.suffix + ".download")
            try:
                try:
                    response = urlopen(request, timeout=40)
                except HTTPError as exc:
                    retry_after = exc.headers.get("Retry-After", "5")
                    if exc.code not in (429, 503) or not retry_after.isdecimal() or int(retry_after) > 30:
                        raise
                    exc.close()
                    sleep(int(retry_after))
                    response = urlopen(request, timeout=40)
                with response, partial.open("wb") as output:
                    shutil.copyfileobj(response, output)
                partial.replace(destination)
                print(f"{file} ({'preview' if args.preview else 'original'})", flush=True)
            except OSError as exc:
                unavailable.append(f"{file}: {exc}")
            finally:
                partial.unlink(missing_ok=True)
    if unavailable:
        raise SystemExit("\n".join(unavailable))


if __name__ == "__main__":
    main()
