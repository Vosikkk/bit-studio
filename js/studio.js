const el = id => document.getElementById(id);
let subject = subjects[0];
let archiveMode = false;
let draftFormat = 'json';
let format = 'json';
const runsByFormat = { json: '01', text: '01' };

function choice(parent, label, action) {
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = () => {
    select(parent, button);
    action();
  };
  parent.append(button);
  return button;
}

function select(group, active) {
  for (const button of group.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button === active));
  }
}

function updatePrompt() {
  const activeFormat = archiveMode ? format : draftFormat;
  const draft = editor.build();
  const source = subject.label + ' / ' + format.toUpperCase() + ' / run ' + runsByFormat[format];
  el('provenance').textContent = archiveMode ? 'Original EXP–01 · ' + source : 'Your draft';
  el('resume').hidden = !archiveMode;
  el('prompt').value = archiveMode ? archivedPrompts[subject.id][format]
    : draft ? formatPrompt(draft, activeFormat) : '';
  el('prompt').placeholder = 'Complete your subject and style fields to create a prompt.';
  el('copy').disabled = !el('prompt').value;
  select(el('formats'), el('formats').querySelector('[data-format="' + activeFormat + '"]'));
  el('status').textContent = '';
}

function openFrame(key, run) {
  format = key;
  archiveMode = true;
  runsByFormat[key] = run;
  showFrames();
  updatePrompt();
  el('prompt').focus({ preventScroll: true });
  el('prompt').scrollIntoView({ block: 'center' });
}
el('cover-link').onclick = event => {
  event.preventDefault();
  openFrame(coverFormat, '01');
};

let coverFormat = 'json';
function setFrameSource(image, key, run) {
  const stem = 'assets/' + subject.id + '/' + key + '_' + run;
  image.srcset = [320, 640, 1024, 2048].map(width =>
    stem + (width === 2048 ? '' : '-' + width) + '.webp ' + width + 'w'
  ).join(', ');
  image.src = stem + '-640.webp';
}
function updateCover() {
  const image = el('cover');
  setFrameSource(image, coverFormat, '01');
  image.alt = subject.name + ', ' + coverFormat.toUpperCase() + ' run 01';
  el('cover-label').textContent = subject.label + ' / run 01';
}
for (const key of ['json', 'text']) {
  const button = choice(el('cover-formats'), key === 'json' ? 'JSON' : 'Text', () => {
    coverFormat = key;
    updateCover();
  });
  button.setAttribute('aria-pressed', String(key === coverFormat));
}
function showFrames() {
  updateCover();
  el('subject-name').textContent = subject.name;
  el('frames').replaceChildren();
  for (const key of ['json', 'text']) {
    const label = key === 'json' ? 'JSON' : 'Text';
    const figure = document.createElement('figure');
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.sizes = 'auto, (min-width: 1560px) 710px, 46vw';
    img.width = img.height = 2048;
    const link = document.createElement('a');
    link.href = '#prompt';
    link.onclick = event => {
      event.preventDefault();
      openFrame(key, runsByFormat[key]);
    };
    link.append(img);
    const caption = document.createElement('figcaption');
    const title = document.createElement('strong');
    title.textContent = label;
    const runs = document.createElement('div');
    runs.className = 'runs';
    runs.setAttribute('role', 'group');
    runs.setAttribute('aria-label', label + ' runs');
    for (const run of ['01','02','03']) {
      const show = () => {
        setFrameSource(img, key, run);
        link.setAttribute('aria-label', 'Open original prompt for ' + subject.label + ', ' + label + ' run ' + run);
        img.alt = subject.name + ', original ' + label + ' generation ' + run;
      };
      const button = choice(runs, run, () => {
        runsByFormat[key] = run;
        format = key;
        archiveMode = true;
        show();
        updatePrompt();
      });
      button.setAttribute('aria-label', label + ' run ' + run);
      if (run === runsByFormat[key]) { select(runs, button); show(); }
      else button.setAttribute('aria-pressed', 'false');
    }
    caption.append(title, runs);
    figure.append(link, caption);
    el('frames').append(figure);
  }
}

for (const item of subjects) {
  const button = choice(el('subjects'), item.label, () => {
    subject = item;
    archiveMode = true;
    runsByFormat.json = runsByFormat.text = '01';
    showFrames();
    updatePrompt();
  });
  button.setAttribute('aria-pressed', String(item === subject));
}
for (const key of ['json','text']) {
  const button = choice(el('formats'), key === 'json' ? 'JSON' : 'Text', () => {
    if (archiveMode) format = key;
    else {
      draftFormat = key;
      saveDraft();
    }
    updatePrompt();
  });
  button.dataset.format = key;
  button.setAttribute('aria-pressed', String(key === format));
}
function resumeDraft() {
  archiveMode = false;
  updatePrompt();
}
const draftKey = 'bit.studio.draft.v1';
const editor = initEditor(() => {
  resumeDraft();
  saveDraft();
});
function snapshotDraft() {
  return { kind: 'bit.studio.draft', version: 1, format: draftFormat, ...editor.snapshot() };
}
function saveDraft() {
  try {
    localStorage.setItem(draftKey, JSON.stringify(snapshotDraft()));
    el('draft-status').textContent = 'Draft saved in this browser.';
  } catch {
    el('draft-status').textContent = 'Local saving unavailable. Export your draft to keep it.';
  }
}
function restoreDraft(data) {
  if (data?.kind !== 'bit.studio.draft' || data.version !== 1 || !['json','text'].includes(data.format)) {
    throw Error('Unsupported draft');
  }
  editor.restore(data);
  draftFormat = data.format;
  resumeDraft();
}
try {
  const previous = localStorage.getItem(draftKey);
  if (previous) {
    restoreDraft(JSON.parse(previous));
    el('draft-status').textContent = 'Saved draft restored.';
  }
} catch { el('draft-status').textContent = 'Could not restore the local draft.'; }
el('draft-download').onclick = () => downloadJSON(snapshotDraft(), 'bit-studio-draft.json');
el('draft-import').onchange = async event => {
  const input = event.target;
  try {
    if (input.files[0]) {
      restoreDraft(JSON.parse(await input.files[0].text()));
      saveDraft();
    }
  } catch { el('draft-status').textContent = 'Could not import this draft. Choose a bit. Studio draft file.'; }
  input.value = '';
};
el('resume').onclick = resumeDraft;
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(el('prompt').value);
    el('status').textContent = 'Copied';
  } catch {
    el('prompt').focus();
    el('prompt').select();
    el('status').textContent = document.execCommand('copy') ? 'Copied' : 'Press Ctrl+C or ⌘C';
  }
};
showFrames();
updatePrompt();
