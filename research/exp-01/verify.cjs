// Run from any directory with Node and Python 3.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const matrix = JSON.parse(fs.readFileSync(path.join(__dirname, 'prompts_matrix.json')));
const python = JSON.parse(execFileSync(process.env.EXP01_PYTHON || 'python3', ['-B', '-c', `
import json, generate_prompts as g
print(json.dumps([[g.to_json_prompt(g.STYLE_DNA, s), g.to_plain_text_prompt(g.STYLE_DNA, s)] for s in g.SUBJECTS]))
`], { cwd: __dirname }));
const context = vm.createContext({});
for (const file of ['data/industrial.js', 'data/subjects.js', 'data/exp-01-prompts.js', 'js/prompts.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
}
const actual = vm.runInContext(`subjects.map(subject => {
  const prompt = buildPrompt(subject, originalAccent, industrialStyle);
  return ['json','text'].map(format => [formatPrompt(prompt, format), archivedPrompts[subject.id][format]]);
})`, context);
assert.equal(matrix.subjects.length, 3);
assert.equal(python.length, 3);
assert.equal(actual.length, 3);
matrix.subjects.forEach((subject, i) => {
  ['json', 'text'].forEach((format, j) => {
    const expected = subject[format + '_prompt'];
    for (const value of [python[i][j], ...actual[i][j]]) assert.equal(value, expected, subject.id + ' / ' + format);
  });
});
console.log('All six Python, JS and archive exports exactly match the EXP-01 matrix.');
