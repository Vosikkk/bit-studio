const el = id => document.getElementById(id);
let subject = subjects[0];
let accent = originalAccent;
let format = 'json';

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
  el('prompt').value = formatPrompt(buildPrompt(subject, accent, industrialStyle), format);
  el('hex').value = accent;
  el('reset').disabled = accent === originalAccent;
  el('status').textContent = '';
}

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
        img.alt = subject.name + ', original ' + label + ' generation ' + run;
      };
      const button = choice(runs, run, show);
      button.setAttribute('aria-label', label + ' run ' + run);
      if (run === '01') { select(runs, button); show(); }
      else button.setAttribute('aria-pressed', 'false');
    }
    caption.append(title, runs);
    figure.append(img, caption);
    el('frames').append(figure);
  }
}

for (const item of subjects) {
  const button = choice(el('subjects'), item.label, () => {
    subject = item;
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
