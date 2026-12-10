const originalAccent = '#FF3B26';

function buildPrompt(subject, color, preset) {
  const { style_id, ...style } = preset;
  const p = style.palette;
  const accent = color === originalAccent ? 'vermilion red (#FF3B26)' : 'color ' + color;
  // The research generator used different wording for the same material across parts.
  // Preserve that wording only while the corresponding industrial material is active.
  const body = p.primary_body === industrialStyle.palette.primary_body;
  const metal = p.secondary_metal === industrialStyle.palette.secondary_metal;
  const roles = {
    body: body ? 'matte-black anodized aluminum' : p.primary_body,
    machined_body: body ? 'matte-black machined aluminum' : p.primary_body,
    metal: metal ? 'brushed dark titanium' : p.secondary_metal,
    key_metal: metal ? 'matte dark-titanium' : p.secondary_metal,
    knob_metal: metal ? 'brushed titanium' : p.secondary_metal,
    neutral: p.neutral_detail, accent
  };
  const resolve = text => text.replace(/\{(\w+)\}/g, (token, role) => Object.hasOwn(roles, role) ? roles[role] : token);
  return {
    task: 'generate_image',
    visual_style_dna: { ...style, palette: { ...p, accent: 'single crisp ' + accent } },
    subject: { object: resolve(subject.object), key_details: subject.key_details.map(resolve) }
  };
}

function formatPrompt(prompt, format) {
  if (format === 'json') return JSON.stringify(prompt, null, 2);
  const { subject, visual_style_dna: s } = prompt;
  const { lighting: l, camera: c, palette: p } = s;
  const details = subject.key_details.length ? ' featuring ' + subject.key_details.join(', ') : '';
  return [
    `Create a ${s.aspect_ratio} ${s.medium} of a ${subject.object}${details}.`,
    `Place it on a ${s.surface} against a ${s.background}.`,
    `Lighting: ${l.key}, with a ${l.rim} and a ${l.shadow}.`,
    `Color palette: primary body in ${p.primary_body}, secondary metal in ${p.secondary_metal}, neutral detail in ${p.neutral_detail}, and a ${p.accent} accent.`,
    `Camera: shot on an ${c.lens} at ${c.aperture}, ${c.angle}, ${c.composition}.`,
    `Strict constraints: ${s.constraints.join(', ')}.`
  ].join(' ');
}
