# bit. Studio

Static image prompt editor for EXP-01. Open index.html locally or serve the repository root on GitHub Pages.

Compare three archived JSON and three plain-text generations for each subject. Changing the accent updates both the palette and the relevant subject detail. Reset restores the original prompt. Images are WebP copies of the original experiment frames.

The industrial preset and subject catalog are in data/. Each subject supplies its object, details, and an asset directory containing json_01.webp through json_03.webp and text_01.webp through text_03.webp. Subject details use {accent} where the editable palette role applies. js/prompts.js resolves those roles before serializing either format. js/studio.js manages the interface.

Code license: MIT (see LICENSE). Experiment images are provided separately for viewing in this demo.
