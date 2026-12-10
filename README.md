# bit. Studio

[Open the editor](https://vosikkk.github.io/bit-studio/#editor) or open index.html locally. This static site runs entirely in the browser.

Choose **My own subject**, describe the object, and optionally add one detail per line. Use role markers such as `{accent}` and `{metal}` to apply the active style to a part. Both JSON and Text are generated from the same resolved description. Copy the active format.

Edit palette and materials, lighting, camera or scene. A checked **Lock** protects that field from editing and from an applied preset. Save a named style in this browser, or export/import its values and locks as a JSON file. Saving again under the same name updates the local preset. Subject descriptions stay separate from preset files.

The gallery contains the 18 EXP-01 frames. Clicking a frame opens its archived prompt. **Return to my draft** restores the current editing session, including its subject, format and style. The full draft autosaves in this browser, including unfinished fields, style locks, and format. Use **Export draft** and **Import draft JSON** to transfer the entire draft between devices. Style preset files remain reusable independently of the subject.

## Responsive images

Run `python3 scripts/build_webp.py` with cwebp 1.6.0 on PATH. It reads the original JPEGs and writes 320, 640, 1024 and 2048 px WebP versions at quality 82, method 6, without metadata. The cover is prioritized and comparison frames use native lazy loading. Analysis scripts always use the original JPEGs.

## Research

[EXP-01](research/exp-01/) includes the original JPEGs, Python prompt generator, evaluation scripts, prompt matrix, bounding boxes and CSV results. The gallery serves WebP copies. The generator's output directory was made relative for portability.

From the repository root, run `node research/exp-01/verify.cjs` with Python 3 on PATH to compare the Python generators, both JS exporters and all archived prompts against the saved matrix byte for byte.

To rerun the image analysis in an isolated Python environment, install `research/exp-01/requirements.txt`, then run:

    python research/exp-01/generate_prompts.py
    python research/exp-01/evaluate.py
    python research/exp-01/composition_eval.py

The last script reuses the supplied 18 manual annotations. The analysis recomputes palette and composition statistics; the six-key count is a separate visual inspection. The archived experiment does not identify the model version or generation seed. Reanalysis of the images and regeneration of identical pixels are different tasks.

Source code is available under the MIT license. Images are provided separately for viewing and inspecting this experiment.
