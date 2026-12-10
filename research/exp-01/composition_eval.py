
#!/usr/bin/env python3

from pathlib import Path
from itertools import combinations
import random

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

from PIL import Image
from matplotlib.widgets import RectangleSelector

ROOT = Path(__file__).resolve().parent
RESULTS = ROOT / "results"
RESULTS.mkdir(exist_ok=True)

CSV_FILE = RESULTS / "bounding_boxes.csv"

images = sorted(
    (ROOT / "outputs").glob("*/*.jpeg")
)

random.Random(42).shuffle(images)

if CSV_FILE.exists():
    records = pd.read_csv(CSV_FILE).to_dict("records")
else:
    records = []

completed = {
    r["file"] for r in records
}


def annotate(path, index):

    with Image.open(path) as source:
        image = np.array(source.convert("RGB"))

    height, width = image.shape[:2]

    selected = {}
    confirmed = {"value": False}

    fig, ax = plt.subplots(figsize=(9, 9))

    ax.imshow(image)
    ax.axis("off")

    ax.set_title(
        f"Image {index}/{len(images)}\n"
        "Drag a box around the product",
        fontsize=14
    )

    fig.text(
        0.5, 0.04,
        "ENTER = Save | R = Reset | ESC = Exit",
        ha="center",
        fontsize=12
    )

    def on_select(start, end):

        if None in (
            start.xdata, start.ydata,
            end.xdata, end.ydata
        ):
            return

        x1, x2 = sorted([start.xdata, end.xdata])
        y1, y2 = sorted([start.ydata, end.ydata])

        x1 = max(0, x1)
        y1 = max(0, y1)
        x2 = min(width, x2)
        y2 = min(height, y2)

        if x2 - x1 < 5 or y2 - y1 < 5:
            return

        selected.update({
            "x1": x1 / width,
            "y1": y1 / height,
            "x2": x2 / width,
            "y2": y2 / height
        })

    selector = RectangleSelector(
        ax,
        on_select,
        interactive=True,
        useblit=True,
        button=[1],
        props={
            "facecolor": "none",
            "edgecolor": "#00FF88",
            "linewidth": 2
        }
    )

    def on_key(event):

        if event.key == "enter" and selected:
            confirmed["value"] = True
            plt.close(fig)

        elif event.key == "r":
            selected.clear()
            selector.clear()
            fig.canvas.draw_idle()

        elif event.key == "escape":
            plt.close(fig)

    fig.canvas.mpl_connect(
        "key_press_event",
        on_key
    )

    plt.show()

    if not confirmed["value"]:
        return None

    x1 = selected["x1"]
    y1 = selected["y1"]
    x2 = selected["x2"]
    y2 = selected["y2"]

    w = x2 - x1
    h = y2 - y1

    return {
        "file": str(path.relative_to(ROOT)),
        "subject": path.parent.name,
        "format": path.stem.split("_")[0],
        "run": int(path.stem.split("_")[1]),
        **selected,
        "center_x": (x1 + x2) / 2,
        "center_y": (y1 + y2) / 2,
        "width": w,
        "height": h,
        "bbox_area_pct": w * h * 100,
        "aspect_ratio": (w * width) / (h * height)
    }


def analyze():

    df = pd.DataFrame(records)

    pairs = []

    for (subject, fmt), group in df.groupby(
        ["subject", "format"]
    ):

        rows = group.to_dict("records")

        for a, b in combinations(rows, 2):

            center_drift = np.hypot(
                a["center_x"] - b["center_x"],
                a["center_y"] - b["center_y"]
            ) * 100

            scale_drift = abs(
                a["bbox_area_pct"] -
                b["bbox_area_pct"]
            )

            aspect_drift = abs(
                np.log(
                    a["aspect_ratio"] /
                    b["aspect_ratio"]
                )
            ) * 100

            pairs.append({
                "subject": subject,
                "format": fmt,
                "run_a": a["run"],
                "run_b": b["run"],
                "center_drift_pct": center_drift,
                "scale_drift_pp": scale_drift,
                "aspect_log_drift_x100": aspect_drift
            })

    pair_df = pd.DataFrame(pairs)

    pair_df.to_csv(
        RESULTS / "composition_pairs.csv",
        index=False
    )

    metrics = [
        "center_drift_pct",
        "scale_drift_pp",
        "aspect_log_drift_x100"
    ]

    summary = pair_df.groupby(
        ["subject", "format"]
    )[metrics].mean()

    summary.to_csv(
        RESULTS / "composition_summary.csv"
    )

    print("\n=== COMPOSITION BY SUBJECT ===")
    print(summary.round(3).to_string())

    print("\n=== OVERALL COMPOSITION DRIFT ===")

    overall = pair_df.groupby(
        "format"
    )[metrics].mean()

    print(overall.round(3).to_string())

    print("\nLower values = higher consistency")


def main():

    if len(images) != 18:
        raise ValueError(
            f"Expected 18 images, found {len(images)}"
        )

    print(
        f"Already annotated: {len(completed)}/18"
    )

    for index, path in enumerate(images, 1):

        relative = str(path.relative_to(ROOT))

        if relative in completed:
            continue

        result = annotate(path, index)

        if result is None:
            print("\nStopped. Progress saved.")
            return

        records.append(result)

        pd.DataFrame(records).to_csv(
            CSV_FILE,
            index=False
        )

        print(f"Saved {len(records)}/18")

    if len(records) == 18:
        analyze()

        print("\nAnnotation complete.")
        print(f"Results saved to: {RESULTS}")


if __name__ == "__main__":
    main()
