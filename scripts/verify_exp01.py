"""Reproduce the EXP-01 prompt and CSV checks in a disposable environment."""
import csv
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


def verify(work):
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
        else:
            mismatches.append(name)
    if mismatches:
        raise SystemExit("Missing or different CSV: " + ", ".join(mismatches))
    print("PASS: six prompts and five derived CSVs match. Manual boxes were used as input.")


if __name__ == "__main__":
    with TemporaryDirectory(prefix="bit-exp01-") as directory:
        verify(Path(directory))
