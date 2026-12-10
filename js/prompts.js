const originalAccent = '#FF3B26';

function buildPrompt(subject, color, preset) {
  const { style_id, ...style } = preset;
  const accent = color === originalAccent ? 'vermilion red (#FF3B26)' : 'color ' + color;
  return {
    task: 'generate_image',
    visual_style_dna: { ...style, palette: { ...style.palette, accent: 'single crisp ' + accent } },
    subject: {
      object: subject.object,
      key_details: subject.key_details.map(detail => detail.replace('{accent}', accent))
    }
  };
}

function formatPrompt(prompt, format) {
  if (format === 'json') return JSON.stringify(prompt, null, 2);
  const { subject, visual_style_dna: s } = prompt;
  const { lighting: l, camera: c, palette: p } = s;
  return [
    `Create a ${s.aspect_ratio} ${s.medium} of a ${subject.object} featuring ${subject.key_details.join(', ')}.`,
    `Place it on a ${s.surface} against a ${s.background}.`,
    `Lighting: ${l.key}, with a ${l.rim} and a ${l.shadow}.`,
    `Color palette: primary body in ${p.primary_body}, secondary metal in ${p.secondary_metal}, neutral detail in ${p.neutral_detail}, and a ${p.accent} accent.`,
    `Camera: shot on an ${c.lens} at ${c.aperture}, ${c.angle}, ${c.composition}.`,
    `Strict constraints: ${s.constraints.join(', ')}.`
  ].join(' ');
}
