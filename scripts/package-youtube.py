"""Package only the files used by the YouTube content script."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parent.parent
with ZipFile(root / "public/youtube-chat.zip", "w") as archive:
    for name in ("manifest.json", "share.js", "share.css", "icon.png"):
        data = (root / "youtube-chat" / name).read_bytes()
        if name != "icon.png":
            data = data.replace(b"\r\n", b"\n")
        info = ZipInfo(name)
        info.create_system = 3
        archive.writestr(info, data, compress_type=ZIP_DEFLATED)
