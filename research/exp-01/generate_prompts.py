#!/usr/bin/env python3
"""
Controlled A/B Experiment: Visual Style DNA (JSON vs Plain Text)
Matrix: 3 subjects x 2 formats (identical attributes) x 3 runs = 18 generations.
"""
import json
import os

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
os.makedirs(OUT_DIR, exist_ok=True)

STYLE_DNA = {
    "style_id": "bit_industrial_studio_v1",
    "medium": "studio product macro photograph",
    "aspect_ratio": "1:1",
    "surface": "matte dark architectural slate (#141417)",
    "background": "deep matte obsidian studio backdrop (#0B0B0C)",
    "lighting": {
        "key": "directional softbox from upper-left at 45 degrees, neutral 5200K",
        "rim": "crisp subtle edge highlight separating object from backdrop",
        "shadow": "soft grounded contact shadow on slate"
    },
    "palette": {
        "primary_body": "matte black anodized aluminum (#1A1B1E)",
        "secondary_metal": "brushed dark titanium (#2A2C30)",
        "neutral_detail": "warm ceramic off-white (#F2EFE9)",
        "accent": "single crisp vermilion red (#FF3B26)"
    },
    "camera": {
        "lens": "85mm macro lens",
        "aperture": "f/4",
        "angle": "three-quarter elevated angle at 30 degrees",
        "composition": "object centered with 35 percent clean negative space"
    },
    "constraints": [
        "no text",
        "no logos",
        "no watermarks",
        "no human hands",
        "no neon glow"
    ]
}

SUBJECTS = [
    {
        "id": "S1_recorder",
        "name": "Pocket Field Audio Recorder",
        "object": "compact rectangular matte-black machined aluminum pocket field audio recorder",
        "details": [
            "brushed dark titanium rotary volume dial on the top-right",
            "fine circular machined speaker grille",
            "single square vermilion red (#FF3B26) tactile record button on the face",
            "small warm ceramic off-white (#F2EFE9) index line beside the dial"
        ]
    },
    {
        "id": "S2_tamper",
        "name": "Precision Espresso Tamper",
        "object": "minimalist precision-machined matte-black anodized aluminum espresso tamper",
        "details": [
            "brushed dark titanium flat base",
            "thin vermilion red (#FF3B26) anodized calibration ring around the collar",
            "resting neatly on a circular warm ceramic off-white (#F2EFE9) coaster"
        ]
    },
    {
        "id": "S3_macropad",
        "name": "6-Key Mechanical Macropad",
        "object": "minimalist 6-key machined matte-black anodized aluminum mechanical macropad",
        "details": [
            "five matte dark-titanium blank sculpted keycaps",
            "one brushed titanium knurled rotary encoder knob on the upper-right",
            "single square vermilion red (#FF3B26) escape keycap on the upper-left",
            "thin warm ceramic off-white (#F2EFE9) side bevel accent"
        ]
    }
]

def to_json_prompt(dna: dict, subj: dict) -> str:
    payload = {
        "task": "generate_image",
        "visual_style_dna": {
            k: v for k, v in dna.items() if k != "style_id"
        },
        "subject": {
            "object": subj["object"],
            "key_details": subj["details"]
        }
    }
    return json.dumps(payload, indent=2)

def to_plain_text_prompt(dna: dict, subj: dict) -> str:
    details_str = ", ".join(subj["details"])
    constraints_str = ", ".join(dna["constraints"])
    return (
        f"Create a {dna['aspect_ratio']} {dna['medium']} of a {subj['object']} featuring {details_str}. "
        f"Place it on a {dna['surface']} against a {dna['background']}. "
        f"Lighting: {dna['lighting']['key']}, with a {dna['lighting']['rim']} and a {dna['lighting']['shadow']}. "
        f"Color palette: primary body in {dna['palette']['primary_body']}, secondary metal in {dna['palette']['secondary_metal']}, "
        f"neutral detail in {dna['palette']['neutral_detail']}, and a {dna['palette']['accent']} accent. "
        f"Camera: shot on an {dna['camera']['lens']} at {dna['camera']['aperture']}, {dna['camera']['angle']}, "
        f"{dna['camera']['composition']}. "
        f"Strict constraints: {constraints_str}."
    )

def main():
    matrix = {"style_dna": STYLE_DNA, "subjects": []}
    for s in SUBJECTS:
        jp = to_json_prompt(STYLE_DNA, s)
        tp = to_plain_text_prompt(STYLE_DNA, s)
        matrix["subjects"].append({
            "id": s["id"],
            "name": s["name"],
            "json_prompt": jp,
            "text_prompt": tp,
            "json_chars": len(jp),
            "text_chars": len(tp)
        })
    out_file = os.path.join(OUT_DIR, "prompts_matrix.json")
    with open(out_file, "w") as f:
        json.dump(matrix, f, indent=2)
    print(f"Saved controlled 3x2 prompt matrix to {out_file}")
    for item in matrix["subjects"]:
        print(f"  {item['id']:14s} | JSON={item['json_chars']} chars | PlainText={item['text_chars']} chars")

if __name__ == "__main__":
    main()
