# bit. Studio

[Open the editor](https://vosikkk.github.io/bit-studio/#editor) or open index.html locally. This static site runs entirely in the browser.

Choose **My own subject**, describe the object, and optionally add one detail per line. Use role markers such as `{accent}` and `{metal}` to apply the active style to a part. Both JSON and Text are generated from the same resolved description. Copy the active format.

Edit palette and materials, lighting, camera or scene. A checked **Lock** protects that field from editing and from an applied preset. Save a named style in this browser, or export/import its values and locks as a JSON file. Saving again under the same name updates the local preset. Subject descriptions stay separate from preset files.

The gallery contains the 18 EXP-01 frames. Clicking a frame opens its archived prompt. **Return to my draft** restores the current editing session, including its subject, format and style. The full draft autosaves in this browser, including unfinished fields, style locks, and format. Use **Export draft** and **Import draft JSON** to transfer the entire draft between devices. Style preset files remain reusable independently of the subject.

## Responsive images

Run `python3 scripts/build_webp.py` with cwebp 1.6.0 on PATH. It reads the original JPEGs and writes 320, 640, 1024 and 2048 px WebP versions at quality 82, method 6, without metadata. The cover is prioritized and comparison frames use native lazy loading. Analysis scripts always use the original JPEGs.

## Research

[EXP-01](research/exp-01/) includes the original JPEGs, Python prompt generator, evaluation scripts, prompt matrix, bounding boxes and CSV results. The gallery serves WebP copies. The generator's output directory was made relative for portability.

### Verify EXP-01 from a clean clone

From the repository root, run:

```sh
python3 scripts/verify_exp01.py
```

The [Verify EXP-01 workflow](https://github.com/Vosikkk/bit-studio/actions/workflows/verify-exp01.yml) runs this command on pushes and pull requests that change the experiment, prompt data or generator, verification script, or workflow. You can also run it manually from the Actions tab. On Ubuntu, CI passes `--palette-tolerance`, which allows absolute differences up to `1e-13` in palette weights, ΔE and coverage metrics, and their summary statistics. Headers, row order, identifiers, color codes and both composition CSVs must match exactly. Nonfinite metric values fail verification. The local command above retains byte-for-byte comparison by default.

Use Python with venv and pip, Node.js on PATH, and access to the pinned Python packages. The clean-clone audit used Python 3.15.2 and Node.js 26.7.0. The command creates a temporary environment, installs [the analysis dependencies](research/exp-01/requirements.txt), and runs the original research scripts. A successful run ends with `PASS`. A failed check returns a nonzero exit code. All generated files stay in the temporary directory.

| Check | Clean-clone result at [a14c03b](https://github.com/Vosikkk/bit-studio/tree/a14c03b/research/exp-01) |
| --- | --- |
| Recorder, tamper and macropad, each in JSON and Text | All six Python exports, JS exports and archived prompts matched the published matrix exactly. The regenerated matrix also matched byte for byte. |
| Palette analysis from the 18 original JPEGs | `image_metrics.csv`, `pairwise_drift.csv` and `color_consistency.csv` matched byte for byte. |
| Composition analysis from the 18 annotated product bounds | `composition_pairs.csv` and `composition_summary.csv` matched byte for byte. |

**Manual input.** [bounding_boxes.csv](research/exp-01/results/bounding_boxes.csv) records one hand-drawn product box per JPEG. The command checks that the annotations cover all 18 images and uses them as input to the composition analysis. The five derived CSVs are generated in an initially empty results directory containing only that annotation file.

The six-key count is a separate visual inspection. The archived experiment does not identify the generation model version or seed. This check reproduces the analysis of the archived images.

Source code is available under the MIT license. Images are provided separately for viewing and inspecting this experiment.
