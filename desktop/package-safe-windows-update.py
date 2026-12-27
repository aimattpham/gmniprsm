"""Build the in-place Windows update without copying user data or secrets."""
from pathlib import Path
import hashlib
import json
import tempfile
import zipfile

root = Path(__file__).resolve().parent.parent
out = root / "GMNI-PRSM-Safe-Windows-Update.zip"
prefix = "GMNI PRSM Safe Update"
files = {}
for source in (root / "frontend/dist").rglob("*"):
    if source.is_file() and source.suffix.lower() in {".html", ".js", ".css", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".ico", ".woff", ".woff2", ".json", ".mp4", ".webm"}:
        files[source.relative_to(root).as_posix()] = source
for source in (root / "backend/app").iterdir():
    if source.is_file() and source.suffix in {".py", ".ps1"}:
        files[source.relative_to(root).as_posix()] = source
files["backend/server_standalone.py"] = root / "backend/server_standalone.py"
for name in ("launch_app.ps1", "launch_hidden.vbs"):
    files[name] = root / "desktop/windows" / name
assert "frontend/dist/index.html" in files
manifest = []
for name, source in sorted(files.items()):
    if source.is_symlink():
        raise ValueError(f"Unexpected link: {source}")
    manifest.append({"path": name, "sha256": hashlib.sha256(source.read_bytes()).hexdigest()})

readme = """GMNI PRSM Windows update

1. Extract the entire ZIP to a folder.
2. Close GMNI PRSM windows.
3. Double-click Update GMNI PRSM.bat.
4. Follow the screen. If multiple installs are found, choose the one to update.

The updater reuses the existing Python environment. It preserves progress,
settings, keys, uploads, caches and existing assets. Changed application files
are backed up under .gmni-update-backups in the selected installation.
An interrupted update is recovered on the next run. Startup is checked before
the extra D:\\Downloads\\gmni browser profile is moved to the Recycle Bin.
If that folder cannot be safely identified or is in use, it is left untouched
and the updater displays a warning. Close the relevant browser and rerun if
needed. The audible test uses the Windows default sound device.

This package updates an existing installation. It does not install Python or
replace the existing virtual environment. Keep this folder until update ends.
"""
with tempfile.NamedTemporaryFile(dir=root, suffix=".zip", delete=False) as tmp:
    temp = Path(tmp.name)
try:
    with zipfile.ZipFile(temp, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for name, source in sorted(files.items()):
            archive.write(source, f"{prefix}/payload/{name}")
        for name in ("update_existing.ps1", "Update GMNI PRSM.bat"):
            archive.write(root / "desktop/windows" / name, f"{prefix}/{name}")
        archive.writestr(f"{prefix}/manifest.json", json.dumps(manifest, indent=2))
        archive.writestr(f"{prefix}/README.txt", readme)
    temp.replace(out)
finally:
    temp.unlink(missing_ok=True)
print(f"{out} ({out.stat().st_size:,} bytes, {len(files)} application files)")
