"""Reproduce the EXP-01 prompt and CSV checks in a disposable environment."""
import argparse
import csv
from decimal import Decimal, InvalidOperation
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import venv

ROOT = Path(__file__).resolve().parents[1]
STUDY = ROOT / "research" / "exp-01"
DERIVED = (
    "image_metrics.csv",
    "pairwise_drift.csv",
    "color_consistency.csv",
    "composition_pairs.csv",
    "composition_summary.csv",
)


def describe_difference(reference, output):
    if not output.exists():
        return "missing output"
    with reference.open(newline="") as left, output.open(newline="") as right:
        expected, actual = list(csv.reader(left)), list(csv.reader(right))
    if len(expected) != len(actual) or expected[0] != actual[0]:
        return "different row count or header"
    changed = nonnumeric = 0
    maximum = Decimal(0)
    example = ""
    for line, (before, after) in enumerate(zip(expected[1:], actual[1:]), 2):
        if len(before) != len(after):
            return f"different column count on line {line}"
        for field, x, y in zip(expected[0], before, after):
            if x == y:
                continue
            changed += 1
            try:
                delta = abs(Decimal(x) - Decimal(y))
                if delta > maximum:
                    maximum = delta
                    example = f" (line {line}, {field}: {x} vs {y})"
            except InvalidOperation:
                nonnumeric += 1
    return f"{changed} changed cells, {nonnumeric} nonnumeric, max absolute delta {maximum}{example}"


PALETTE_TOLERANCE = Decimal("1e-13")
PALETTE_FIELDS = {
    "image_metrics.csv": {
        *(f"weight_{i}" for i in range(1, 9)),
        *(f"{role}_{metric}" for role in ("background", "surface", "body", "metal", "neutral", "accent")
          for metric in ("delta_e", "coverage_pct")),
    },
    "pairwise_drift.csv": {"palette_drift_delta_e"},
    "color_consistency.csv": {"mean", "std", "min", "max"},
}


def palette_matches(reference, output):
    allowed = PALETTE_FIELDS.get(reference.name)
    if not allowed or not output.is_file():
        return False
    with reference.open(newline="") as left, output.open(newline="") as right:
        expected, actual = list(csv.reader(left)), list(csv.reader(right))
    if not expected or len(expected) != len(actual) or expected[0] != actual[0]:
        return False
    for before, after in zip(expected[1:], actual[1:]):
        if len(before) != len(expected[0]) or len(after) != len(before):
            return False
        for field, x, y in zip(expected[0], before, after):
            if field in allowed:
                try:
                    a, b = Decimal(x), Decimal(y)
                except InvalidOperation:
                    return False
                if not a.is_finite() or not b.is_finite() or abs(a - b) > PALETTE_TOLERANCE:
                    return False
            elif x != y:
                return False
    return True


def verify(work, palette_tolerance=False):
    node = shutil.which("node")
    if not node:
        raise SystemExit("Install Node.js and put node on PATH, then retry.")
    env = dict(os.environ, EXP01_PYTHON=sys.executable, MPLBACKEND="Agg",
               MPLCONFIGDIR=str(work / "mpl"), XDG_CACHE_HOME=str(work / "cache"),
               OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1")
    subprocess.run([node, STUDY / "verify.cjs"], env=env, check=True)

    # The original scripts locate inputs and outputs relative to their own files.
    results = work / "results"
    results.mkdir()
    for script in ("generate_prompts.py", "evaluate.py", "composition_eval.py"):
        shutil.copyfile(STUDY / script, work / script)
    subprocess.run([sys.executable, work / "generate_prompts.py"], check=True)
    if (work / "prompts_matrix.json").read_bytes() != (STUDY / "prompts_matrix.json").read_bytes():
        raise SystemExit("Mismatch: prompts_matrix.json")

    shutil.copytree(STUDY / "outputs", work / "outputs")
    boxes = STUDY / "results" / "bounding_boxes.csv"
    with boxes.open(newline="", encoding="utf-8") as source:
        annotations = [row["file"] for row in csv.DictReader(source)]
    images = {path.relative_to(work).as_posix() for path in (work / "outputs").glob("*/*.jpeg")}
    if len(annotations) != 18 or len(images) != 18 or set(annotations) != images:
        raise SystemExit("Expected one manual bounding box for each of the 18 original JPEGs.")
    shutil.copyfile(boxes, results / boxes.name)

    venv.EnvBuilder(with_pip=True).create(work / "venv")
    python = work / "venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    subprocess.run([python, "-m", "pip", "install", "-r", STUDY / "requirements.txt"], check=True)
    for script in ("evaluate.py", "composition_eval.py"):
        subprocess.run([python, work / script], env=env, check=True)

    mismatches = []
    for name in DERIVED:
        output = results / name
        if output.is_file() and output.read_bytes() == (STUDY / "results" / name).read_bytes():
            print(f"MATCH  {name}")
        elif palette_tolerance and palette_matches(STUDY / "results" / name, output):
            print(f"MATCH within 1e-13  {name}: {describe_difference(STUDY / 'results' / name, output)}")
        else:
            print(f"DIFF   {name}: {describe_difference(STUDY / 'results' / name, output)}")
            mismatches.append(name)
    if mismatches:
        raise SystemExit("Missing or different CSV: " + ", ".join(mismatches))
    print("PASS: six prompts and five derived CSVs match. Manual boxes were used as input.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--palette-tolerance", action="store_true",
                        help="Allow absolute error up to 1e-13 only in palette metric columns.")
    args = parser.parse_args()
    with TemporaryDirectory(prefix="bit-exp01-") as directory:
        verify(Path(directory), args.palette_tolerance)
