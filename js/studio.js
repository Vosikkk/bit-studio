const el = id => document.getElementById(id);
let subject = subjects[0];
let accent = originalAccent;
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
  const original = accent === originalAccent;
  const source = subject.label + ' / ' + format.toUpperCase() + ' / run ' + runsByFormat[format];
  el('provenance').textContent = (original ? 'Original EXP–01 · ' : 'Your version · Based on ') + source;
  el('prompt').value = original ? archivedPrompts[subject.id][format]
    : formatPrompt(buildPrompt(subject, accent, industrialStyle), format);
  el('accent').value = accent;
  select(el('formats'), el('formats').querySelector('[data-format="' + format + '"]'));
  el('hex').value = accent;
  el('reset').disabled = accent === originalAccent;
  el('status').textContent = '';
}

function openFrame(key, run) {
  format = key;
  accent = originalAccent;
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
function updateCover() {
  const image = el('cover');
  image.src = 'assets/' + subject.id + '/' + coverFormat + '_01.webp';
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
        img.src = 'assets/' + subject.id + '/' + key + '_' + run + '.webp';
        link.setAttribute('aria-label', 'Open original prompt for ' + subject.label + ', ' + label + ' run ' + run);
        img.alt = subject.name + ', original ' + label + ' generation ' + run;
      };
      const button = choice(runs, run, () => {
        runsByFormat[key] = run;
        format = key;
        accent = originalAccent;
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
    runsByFormat.json = runsByFormat.text = '01';
    showFrames();
    updatePrompt();
  });
  button.setAttribute('aria-pressed', String(item === subject));
}
for (const key of ['json','text']) {
  const button = choice(el('formats'), key === 'json' ? 'JSON' : 'Text', () => {
    format = key;
    updatePrompt();
  });
  button.dataset.format = key;
  button.setAttribute('aria-pressed', String(key === format));
}
el('accent').oninput = event => {
  accent = event.target.value.toUpperCase();
  updatePrompt();
};
el('reset').onclick = () => {
  accent = originalAccent;
  el('accent').value = accent;
  updatePrompt();
};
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
