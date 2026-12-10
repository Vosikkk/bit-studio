"""Build the site's responsive images from the original EXP-01 JPEGs."""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "research" / "exp-01" / "outputs"
WIDTHS = (320, 640, 1024, 2048)


def main():
    for source in sorted(SOURCE.glob("*/*.jpeg")):
        folder = ROOT / "assets" / source.parent.name
        folder.mkdir(parents=True, exist_ok=True)
        for width in WIDTHS:
            suffix = "" if width == 2048 else f"-{width}"
            output = folder / f"{source.stem}{suffix}.webp"
            subprocess.run([
                "cwebp", "-quiet", "-q", "82", "-m", "6",
                "-metadata", "none", "-resize", str(width), "0",
                str(source), "-o", str(output),
            ], check=True)


if __name__ == "__main__":
    main()
