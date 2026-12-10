// Editable fields are shared by the controls, preset files and lock handling.
const fieldGroups = {
  'Palette & materials': {
    'palette.primary_body': 'Body material and color',
    'palette.secondary_metal': 'Secondary material and color',
    'palette.neutral_detail': 'Neutral detail',
    accent: 'Accent color'
  },
  Lighting: { 'lighting.key': 'Key light', 'lighting.rim': 'Rim light', 'lighting.shadow': 'Shadow' },
  Camera: { 'camera.lens': 'Lens', 'camera.aperture': 'Aperture', 'camera.angle': 'Angle', 'camera.composition': 'Composition' },
  Scene: { medium: 'Medium', aspect_ratio: 'Aspect ratio', surface: 'Surface', background: 'Background', constraints: 'Constraints · one per line' }
};
const fieldKeys = Object.values(fieldGroups).flatMap(group => Object.keys(group));
const defaults = Object.fromEntries(fieldKeys.map(key => {
  if (key === 'accent') return [key, originalAccent];
  if (key === 'constraints') return [key, industrialStyle.constraints.join('\n')];
  return [key, key.split('.').reduce((value, part) => value[part], industrialStyle)];
}));
const basePreset = { version: 1, name: 'Industrial Studio', values: defaults, locks: [] };
const storageKey = 'bit.studio.presets.v1';

function validatePreset(preset) {
  if (preset?.version !== 1 || typeof preset.name !== 'string' || !preset.name.trim()
      || !fieldKeys.every(key => typeof preset.values?.[key] === 'string' && preset.values[key].trim())
      || !/^#[\da-f]{6}$/i.test(preset.values.accent)
      || !Array.isArray(preset.locks) || !preset.locks.every(key => fieldKeys.includes(key))) {
    throw Error('Invalid preset. Choose a bit. Studio preset JSON file.');
  }
  return preset;
}

function initEditor(change) {
  const values = { ...defaults };
  const locks = new Set();
  const inputs = new Map();
  const lockInputs = new Map();
  let saved = [];
  const feedback = message => { el('preset-status').textContent = message; };
  try {
    saved = JSON.parse(localStorage.getItem(storageKey) || '[]').map(validatePreset);
  } catch { feedback('Local presets unavailable. File import and export are available.'); }

  const selector = el('draft-subject');
  for (const item of subjects) selector.add(new Option(item.label, item.id));
  selector.add(new Option('My own subject', 'custom'));
  selector.onchange = () => {
    el('custom-fields').hidden = selector.value !== 'custom';
    change();
    if (selector.value === 'custom') el('object').focus();
  };
  el('object').oninput = el('details').oninput = change;

  for (const [group, fields] of Object.entries(fieldGroups)) {
    const section = document.createElement('details');
    section.open = group === 'Palette & materials';
    const title = document.createElement('summary');
    title.textContent = group;
    section.append(title);
    for (const [key, label] of Object.entries(fields)) {
      const row = document.createElement('div');
      row.className = 'field';
      const name = document.createElement('label');
      name.textContent = label;
      const input = document.createElement(key === 'constraints' ? 'textarea' : 'input');
      input.id = 'dna-' + key;
      name.htmlFor = input.id;
      if (key === 'accent') input.type = 'color';
      input.value = values[key];
      inputs.set(key, input);
      input.oninput = () => {
        values[key] = key === 'accent' ? input.value.toUpperCase() : input.value;
        change();
      };
      const lockLabel = document.createElement('label');
      const lock = document.createElement('input');
      lock.type = 'checkbox';
      lock.setAttribute('aria-label', 'Lock ' + label);
      lockInputs.set(key, lock);
      lock.onchange = () => {
        if (lock.checked) locks.add(key);
        else locks.delete(key);
        input.disabled = lock.checked;
      };
      lockLabel.append(lock, ' Lock');
      row.append(name, lockLabel, input);
      section.append(row);
    }
    el('dna-fields').append(section);
  }

  function listPresets(selected = 0) {
    el('presets').replaceChildren(...[basePreset, ...saved].map((p, i) => new Option(p.name, String(i))));
    el('presets').selectedIndex = selected;
  }
  function snapshot() {
    return validatePreset({ version: 1, name: el('preset-name').value.trim() || 'My studio style', values: { ...values }, locks: [...locks] });
  }
  function apply(preset) {
    validatePreset(preset);
    for (const key of fieldKeys) {
      if (locks.has(key)) continue;
      values[key] = preset.values[key];
      inputs.get(key).value = values[key];
      if (preset.locks.includes(key)) locks.add(key);
      lockInputs.get(key).checked = inputs.get(key).disabled = locks.has(key);
    }
    el('preset-name').value = preset.name;
    change();
    feedback('Applied ' + preset.name + '.');
  }
  el('load-preset').onclick = () => apply([basePreset, ...saved][el('presets').selectedIndex]);
  el('save-preset').onclick = () => {
    try {
      const preset = snapshot();
      const updated = [...saved.filter(p => p.name !== preset.name), preset];
      localStorage.setItem(storageKey, JSON.stringify(updated));
      saved = updated;
      listPresets(saved.length);
      feedback('Saved in this browser: ' + preset.name);
    } catch { feedback('Could not save. Check the fields or export your preset as JSON.'); }
  };
  el('download').onclick = () => {
    try {
      const file = new Blob([JSON.stringify(snapshot(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = 'bit-studio-preset.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch { feedback('Complete the style fields before exporting.'); }
  };
  el('import').onchange = async event => {
    const input = event.target;
    try {
      if (input.files[0]) apply(JSON.parse(await input.files[0].text()));
    } catch { feedback('Could not import. Choose a valid bit. Studio preset JSON file.'); }
    input.value = '';
  };
  listPresets();
  return () => {
    const subject = subjects.find(item => item.id === selector.value) ?? {
      object: el('object').value.trim(), key_details: el('details').value.split('\n').map(s => s.trim()).filter(Boolean)
    };
    if (!subject.object || fieldKeys.some(key => !values[key].trim())) return null;
    const style = structuredClone(industrialStyle);
    for (const [key, value] of Object.entries(values)) {
      if (key === 'accent') continue;
      const [group, field] = key.split('.');
      if (field) style[group][field] = value;
      else style[group] = key === 'constraints' ? value.split('\n').map(s => s.trim()).filter(Boolean) : value;
    }
    return buildPrompt(subject, values.accent.toUpperCase(), style);
  };
}
