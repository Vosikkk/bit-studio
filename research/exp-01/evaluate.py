
#!/usr/bin/env python3

from pathlib import Path
from itertools import combinations

import numpy as np
import pandas as pd
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt
from PIL import Image
from sklearn.cluster import KMeans
from scipy.optimize import linear_sum_assignment
from skimage.color import rgb2lab, deltaE_ciede2000

ROOT = Path(__file__).resolve().parent
OUTPUTS = ROOT / "outputs"
RESULTS = ROOT / "results"
RESULTS.mkdir(exist_ok=True)

SUBJECTS = [
    "S1_recorder",
    "S2_tamper",
    "S3_macropad"
]

FORMATS = ["json", "text"]

TARGET_COLORS = {
    "background": "#0B0B0C",
    "surface": "#141417",
    "body": "#1A1B1E",
    "metal": "#2A2C30",
    "neutral": "#F2EFE9",
    "accent": "#FF3B26"
}


def hex_to_rgb(value):
    value = value.lstrip("#")
    return np.array([
        int(value[i:i+2], 16)
        for i in (0, 2, 4)
    ]) / 255.0


def rgb_to_hex(rgb):
    rgb = np.clip(np.round(rgb * 255), 0, 255).astype(int)
    return "#{:02X}{:02X}{:02X}".format(*rgb)


def load_image(path):
    with Image.open(path) as img:
        return np.asarray(
            img.convert("RGB").resize(
                (256, 256),
                Image.Resampling.LANCZOS
            )
        ) / 255.0


def extract_palette(image, n_colors=8):
    pixels = image.reshape(-1, 3)

    model = KMeans(
        n_clusters=n_colors,
        random_state=42,
        n_init=10
    )

    labels = model.fit_predict(rgb2lab(pixels))
    counts = np.bincount(labels, minlength=n_colors)
    order = np.argsort(counts)[::-1]

    centers = np.array([
        pixels[labels == i].mean(axis=0)
        for i in range(n_colors)
    ])

    weights = counts / len(pixels)

    return centers[order], weights[order]


def target_distances(image):
    pixels = rgb2lab(image.reshape(-1, 3))
    results = {}

    for name, hex_value in TARGET_COLORS.items():
        target = rgb2lab(hex_to_rgb(hex_value).reshape(1, 3))[0]

        distances = deltaE_ciede2000(
            pixels,
            np.broadcast_to(target, pixels.shape),
            channel_axis=-1
        )

        results[name + "_delta_e"] = float(
            np.percentile(distances, 1)
        )

        results[name + "_coverage_pct"] = float(
            np.mean(distances <= 5) * 100
        )

    return results


def palette_drift(palette_a, palette_b):
    lab_a = rgb2lab(palette_a)
    lab_b = rgb2lab(palette_b)

    costs = deltaE_ciede2000(
        lab_a[:, None, :],
        lab_b[None, :, :]
    )

    rows, cols = linear_sum_assignment(costs)

    return float(costs[rows, cols].mean())


def create_contact_sheet(subject):
    fig, axes = plt.subplots(2, 3, figsize=(12, 8))

    for row, fmt in enumerate(FORMATS):
        for col in range(3):
            path = OUTPUTS / subject / f"{fmt}_{col+1:02d}.jpeg"

            with Image.open(path) as img:
                axes[row, col].imshow(img)

            axes[row, col].set_title(
                f"{fmt.upper()} / Run {col+1}"
            )
            axes[row, col].axis("off")

    fig.suptitle(subject, fontsize=18)
    fig.tight_layout()

    fig.savefig(
        RESULTS / f"{subject}_comparison.png",
        dpi=180,
        bbox_inches="tight"
    )

    plt.close(fig)


def main():
    image_rows = []
    drift_rows = []

    for subject in SUBJECTS:
        print(f"\nAnalyzing {subject}...")

        for fmt in FORMATS:
            palettes = []

            for run in range(1, 4):
                path = (
                    OUTPUTS / subject /
                    f"{fmt}_{run:02d}.jpeg"
                )

                image = load_image(path)
                palette, weights = extract_palette(image)

                palettes.append(palette)

                row = {
                    "subject": subject,
                    "format": fmt,
                    "run": run,
                    "file": path.name
                }

                for i, (color, weight) in enumerate(
                    zip(palette, weights), 1
                ):
                    row[f"color_{i}"] = rgb_to_hex(color)
                    row[f"weight_{i}"] = round(
                        float(weight * 100), 3
                    )

                row.update(target_distances(image))
                image_rows.append(row)

                print(f"  {fmt}_{run:02d}: analyzed")

            for a, b in combinations(range(3), 2):
                drift_rows.append({
                    "subject": subject,
                    "format": fmt,
                    "run_a": a + 1,
                    "run_b": b + 1,
                    "palette_drift_delta_e": palette_drift(
                        palettes[a],
                        palettes[b]
                    )
                })

        create_contact_sheet(subject)

    images_df = pd.DataFrame(image_rows)
    drift_df = pd.DataFrame(drift_rows)

    images_df.to_csv(
        RESULTS / "image_metrics.csv",
        index=False
    )

    drift_df.to_csv(
        RESULTS / "pairwise_drift.csv",
        index=False
    )

    summary = drift_df.groupby(
        ["subject", "format"]
    )["palette_drift_delta_e"].agg(
        ["mean", "std", "min", "max"]
    ).reset_index()

    summary.to_csv(
        RESULTS / "color_consistency.csv",
        index=False
    )

    print("\n=== COLOR CONSISTENCY ===")
    print(summary.round(3).to_string(index=False))

    print("\n=== OVERALL PALETTE DRIFT ===")
    print(
        drift_df.groupby("format")[
            "palette_drift_delta_e"
        ].mean().round(3)
    )

    print(f"\nResults saved to: {RESULTS}")


if __name__ == "__main__":
    main()
