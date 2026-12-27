/** Verify observable compatibility using synthetic data and expected results. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { SKILL_DIR, parseFrontmatter, resolvePath } from '../personas.mjs';
import { colorOf, formatDate, loadMessages, renderSummary, shorten, toSlug, toTimestamp } from '../meeting.mjs';

/** Synthetic logs and previously captured expected results. */
const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
const EXPECTED = JSON.parse(readFileSync(join(FIXTURES, 'expected.json'), 'utf8'));

/** Isolate each home directory and remove only test data after the case. */
function workspace(t) {
  const root = mkdtempSync(join(tmpdir(), 'animals-node-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const home = join(root, 'Hôme with spaces');
  const project = join(root, 'Project with spaces');
  mkdirSync(home);
  mkdirSync(project);
  return { root, home, project };
}

/** Invoke Node directly with an empty PATH to avoid external command dependencies. */
function run(script, args, dirs) {
  return spawnSync(process.execPath, [join(SKILL_DIR, 'scripts', script), ...args], {
    cwd: dirs.project, encoding: 'utf8',
    env: { ...process.env, HOME: dirs.home, USERPROFILE: dirs.home, PATH: '', TZ: 'Asia/Tokyo' },
  });
}

/** Create a test definition in its scope directory. */
function persona(root, name, fields = '', id = 'custom') {
  const dir = join(root, '.agents', 'animals-en', 'personas');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${id}.md`), `\uFEFF---\r\nname: ${name}\r\nid: ${id}\r\n${fields}---\r\nDefinition\r\n`, 'utf8');
}

test('List all ten standard animals without categories and initialize a meeting with everyone', t => {
  const dirs = workspace(t);
  const expected = {
    usagi: '🐰 Rabbit', fukurou: '🦉 Owl', oowashi: "🦅 Steller's Sea Eagle",
    risu: '🐿️ Squirrel', neko: '🐱 Cat', lion: '🦁 Lion',
    hebi: '🐍 Snake', kujaku: '🦚 Peacock', karasu: '🐦‍⬛ Crow',
    kitsune: '🦊 Fox',
  };
  const result = run('personas.mjs', ['list', '--json'], dirs);
  assert.equal(result.status, 0, result.stderr);
  const { personas, warnings } = JSON.parse(result.stdout);
  assert.deepEqual(warnings, []);
  assert.deepEqual(personas.map(p => p.id), Object.keys(expected));
  const list = run('personas.mjs', ['list'], dirs);
  assert.equal(list.status, 0, list.stderr);
  assert.match(list.stdout, /^## Animals \(10\)/);
  assert.doesNotMatch(list.stdout, /^#+ .*\bpersonas?\b|^#+ (Main|Sub) animals/im);
  const listedIds = [...list.stdout.matchAll(/\(id: ([a-z0-9-]+)\)/g)].map(match => match[1]);
  assert.deepEqual(listedIds, Object.keys(expected));
  const readme = readFileSync(join(SKILL_DIR, 'README.md'), 'utf8');
  const rows = [...readme.matchAll(/^\| ([^|\n]+) \|/gm)].map(match => match[1]);
  assert.deepEqual(rows.filter(label => Object.values(expected).includes(label)), Object.values(expected));
  for (const [index, p] of personas.entries()) {
    assert.equal(p.display_order, String((index + 1) * 10));
    assert.equal(`${p.emoji} ${p.name}`, expected[p.id]);
    assert.equal(p.scope, 'standard');
    assert(!('category' in p));
    const [front, body] = parseFrontmatter(readFileSync(p.path, 'utf8'));
    assert(!('category' in front));
    for (const field of ['summary', 'tone', 'work', 'meeting']) assert(p[field]?.trim(), `${p.id}: ${field}`);
    const remarks = body.split(/^### Representative remarks\s*$/m)[1]?.split(/^#{1,3} /m)[0];
    assert(remarks, p.id);
    const lines = remarks.trim().split(/\r?\n/);
    assert(lines.length >= 3 && lines.length <= 5, p.id);
    assert.equal(new Set(lines).size, lines.length, p.id);
    for (const line of lines) {
      assert.match(line, /^- “.+”$/, p.id);
      assert.doesNotMatch(line, /[!！]/, p.id);
    }
    assert(list.stdout.includes(`Problem solving: ${p.work}`));
    assert(list.stdout.includes(`Meeting: ${p.meeting}`));
  }
  const names = personas.map(p => p.name).join(',');
  const init = run('meeting.mjs', ['init', 'Everyone', '--participants', names], dirs);
  assert.equal(init.status, 0, init.stderr);
  const meetings = join(dirs.home, '.agents', 'animals-en', 'meetings');
  const meeting = join(meetings, readdirSync(meetings).find(name => name !== '.gitignore'));
  const meta = JSON.parse(readFileSync(join(meeting, 'meta.json'), 'utf8'));
  assert.deepEqual(meta.participants.map(p => p.id), Object.keys(expected));
  assert(meta.participants.every(p => !('category' in p)));
});

test('Sort after overrides and keep discovery order for ties and unnumbered personas', t => {
  const dirs = workspace(t);
  persona(dirs.home, 'Original', 'display_order: 1\n', 'custom');
  persona(dirs.project, 'Custom', 'display_order: 15\n', 'custom');
  persona(dirs.project, 'First', 'display_order: 0\n', 'first');
  persona(dirs.home, 'Tie', 'display_order: 20\n', 'tie');
  persona(dirs.project, 'Missing', '', 'missing');
  persona(dirs.home, 'Invalid', 'display_order: -5\n', 'invalid');
  const result = run('personas.mjs', ['list', '--json'], dirs);
  assert.equal(result.status, 0, result.stderr);
  const ids = JSON.parse(result.stdout).personas.map(p => p.id);
  assert.deepEqual(ids.slice(0, 5), ['first', 'usagi', 'custom', 'tie', 'fukurou']);
  assert.deepEqual(ids.slice(-3), ['kitsune', 'missing', 'invalid']);
  assert.equal(ids.length, 15);
});

test('Distinguish namesakes by ID and resolve plain names in scope order', t => {
  const dirs = workspace(t);
  persona(dirs.project, 'Rabbit', '', 'rabbit');
  const { personas } = JSON.parse(run('personas.mjs', ['list', '--json'], dirs).stdout);
  const ids = personas.map(p => p.id);
  assert.equal(ids.length, 11);

  // Reject duplicate IDs even when one selection uses a plain name.
  const meetings = join(dirs.home, '.agents', 'animals-en', 'meetings');
  for (const members of ['id:unknown', 'Rabbit,Rabbit', 'Rabbit,id:rabbit']) {
    const invalid = run('meeting.mjs', ['init', 'Invalid participants', '--participants', members], dirs);
    assert.equal(invalid.status, 1);
    assert.doesNotMatch(invalid.stderr, /\bpersonas?\b/i);
    if (members === 'id:unknown') {
      assert.match(invalid.stderr, /animals not found/);
      assert.match(invalid.stderr, /Registered animals/);
    }
    assert(!existsSync(meetings));
  }

  // Include both namesakes in the metadata, counts, and report.
  const init = run('meeting.mjs', ['init', 'Everyone', '--participants', ids.map(id => `id:${id}`).join(',')], dirs);
  assert.equal(init.status, 0, init.stderr);
  const meeting = join(meetings, readdirSync(meetings).find(name => name !== '.gitignore'));
  const render = run('meeting.mjs', ['render', meeting], dirs);
  assert.equal(render.status, 0, render.stderr);
  const meta = JSON.parse(readFileSync(join(meeting, 'meta.json'), 'utf8'));
  assert.deepEqual(meta.participants.map(p => p.id), ids);
  assert.equal(meta.stats.participants, ids.length);
  assert.deepEqual(meta.participants.filter(p => p.name === 'Rabbit').map(p => p.id), ['usagi', 'rabbit']);
  const html = readFileSync(join(meeting, 'report.html'), 'utf8');
  assert(html.includes('Rabbit (rabbit)'));
  assert(html.includes('Rabbit (usagi)'));
});

test('Preserve statistics and reports when raw is missing or is a file', t => {
  const dirs = workspace(t);
  const meta = JSON.stringify({ participants: [], stats: { rounds: 2, messages: 4 } });
  const path = join(dirs.project, 'meta.json');
  const report = join(dirs.project, 'report.html');
  writeFileSync(path, meta);
  writeFileSync(report, 'Existing report');
  for (const file of [false, true]) {
    if (file) writeFileSync(join(dirs.project, 'raw'), 'File');
    const result = run('meeting.mjs', ['render', dirs.project], dirs);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /raw/);
    assert.equal(readFileSync(path, 'utf8'), meta);
    assert.equal(readFileSync(report, 'utf8'), 'Existing report');
  }
});

test('The manual meeting template matches init and supports later HTML rendering', t => {
  const dirs = workspace(t);
  const meta = JSON.parse(readFileSync(join(SKILL_DIR, 'assets', 'meeting-meta.json'), 'utf8'));
  const init = run('meeting.mjs', ['init', 'Compatibility', '--participants', 'Rabbit'], dirs);
  assert.equal(init.status, 0, init.stderr);
  const meetings = join(dirs.home, '.agents', 'animals-en', 'meetings');
  const original = join(meetings, readdirSync(meetings).find(name => name !== '.gitignore'));
  const expected = JSON.parse(readFileSync(join(original, 'meta.json'), 'utf8'));
  const fields = Object.keys(meta.participants[0]);
  meta.topic = expected.topic;
  meta.started_at = expected.started_at;
  meta.participants = expected.participants.map(p => Object.fromEntries(fields.map(key => [key, p[key]])));
  assert.deepEqual(meta, expected);

  const meeting = join(dirs.home, 'Manual meeting');
  mkdirSync(join(meeting, 'raw'), { recursive: true });
  meta.mode = 'relay';
  meta.conclusion = 'Keep existing logs';
  meta.stances.usagi = 'Use the current format.\nIt simplifies migration.';
  const path = join(meeting, 'meta.json');
  writeFileSync(path, '\uFEFF' + JSON.stringify(meta));
  writeFileSync(join(meeting, 'raw', '1-usagi-01.md'),
    '---\nfrom: usagi\nto: all\nround: 1\nkind: initial opinion\nsent_at: 2026-12-20T10:00:00\nsummary: |\n  Keep compatibility\n---\nKeep existing logs readable.');
  const render = run('meeting.mjs', ['render', meeting], dirs);
  assert.equal(render.status, 0, render.stderr);
  assert.doesNotMatch(render.stdout, /Warning/);
  assert.match(readFileSync(join(meeting, 'report.html'), 'utf8'), /Keep compatibility/);
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), { ...meta, stats: { participants: 1, rounds: 1, messages: 1 } });
});

test('List JSON ignores legacy categories and preserves scope precedence and warnings', t => {
  const dirs = workspace(t);
  persona(dirs.home, 'Rabbit', 'summary: User version\r\n', 'usagi');
  persona(dirs.home, 'Another name');
  persona(dirs.project, 'Rabbit', 'summary: Project version\r\ncategory: sub\r\n', 'usagi');
  persona(dirs.project, 'Added', 'category: invalid\r\nwork: Batch checks\r\nmeeting: Alternative views\r\n');
  persona(dirs.home, 'Cat', '', 'noraneko');
  persona(dirs.home, 'Multiline', 'summary: >\r\n  Continuation\r\n', 'multiline');
  const dir = join(dirs.project, '.agents', 'animals-en', 'personas');
  writeFileSync(join(dir, 'COMMON.md'), 'Body only');
  writeFileSync(join(dir, 'broken.md'), 'Body only');
  writeFileSync(join(dir, 'Légacy.md'), '---\nname: Légacy\nid: legacy\n---\nBody');
  const result = run('personas.mjs', ['list', '--project-dir', dirs.project, '--json'], dirs);
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  const rabbit = output.personas.find(p => p.name === 'Rabbit');
  assert.equal(rabbit.summary, 'Project version');
  assert(!('category' in rabbit));
  assert(!('work' in rabbit) && !('meeting' in rabbit));
  assert.deepEqual(rabbit.overrides, ['user', 'standard']);
  // Match overrides by ID, using the higher scope even when names differ
  const added = output.personas.find(p => p.id === 'custom');
  assert.equal(added.name, 'Added');
  assert(!('category' in added));
  assert.deepEqual(added.overrides, ['user']);
  assert(!output.personas.some(p => p.name === 'Another name'));

  // Retain definitions with duplicate names across IDs and warn
  assert.equal(output.personas.filter(p => p.name === 'Cat').length, 2);
  assert(output.warnings.some(w => w.includes('name "Cat"') && w.includes('is duplicated')));

  // Warn about unsupported multiline frontmatter
  assert(output.warnings.some(w => w.includes('multiline.md') && w.includes('summary: >')));
  assert(output.warnings.some(w => w.includes('Continuation')));

  assert(!output.personas.some(p => p.name === 'COMMON' || p.name === 'Broken definition'));
  assert(!output.warnings.some(w => w.includes('category')));
  assert(output.warnings.some(w => w.includes('missing frontmatter name') && w.includes('animal definition')));
  assert(output.warnings.some(w => w.includes('<id>.md')));
  assert(!output.personas.some(p => p.name === 'Légacy'));
  assert(!output.warnings.some(w => w.includes('usagi.md')));

  // Read home only once as user scope when also used as the project
  const homeList = run('personas.mjs', ['list', '--project-dir', dirs.home, '--json'], dirs);
  const homeRabbit = JSON.parse(homeList.stdout).personas.find(p => p.name === 'Rabbit');
  assert.equal(homeRabbit.scope, 'user');
  assert.deepEqual(homeRabbit.overrides, ['standard']);
  const textList = run('personas.mjs', ['list'], dirs);
  assert.match(textList.stdout, /Rabbit .*Project version/);
  assert.match(textList.stdout, /Problem solving: Batch checks/);
  assert.match(textList.stdout, /Meeting: Alternative views/);
});

test('Preserve BOM, CRLF, and single-line frontmatter handling', () => {
  const [front, body] = parseFrontmatter('\uFEFF---\r\nname: "Rabbit"\r\nsummary: \'a:b\'\r\n # Ignore: x\r\n---\r\nBody');
  assert.equal(front.name, 'Rabbit');
  assert.equal(front.summary, 'a:b');
  assert.equal(body, 'Body');
  assert.equal(parseFrontmatter('Body')[0], null);
  assert.deepEqual(parseFrontmatter('---\nname: Rabbit\nsummary: |\n  a\n- b\n---\n')[2], ['summary: |', 'a', '- b']);
});

test('Read "|" multiline values only for allowed keys', () => {
  const text = '---\r\nfrom: usagi\r\nsummary: |\r\n  Paragraph one\r\n  continues\r\n\r\n  - Item\r\n    indented\r\n\r\nround: 2\r\n---\r\nBody';
  const [front, body, unsupported] = parseFrontmatter(text, { blockKeys: ['summary'] });
  assert.equal(front.summary, 'Paragraph one\ncontinues\n\n- Item\n  indented');
  assert.equal(front.round, '2');
  assert.equal(body, 'Body');
  assert.deepEqual(unsupported, []);
  assert.equal(parseFrontmatter('---\nsummary: |\nround: 1\n---\n', { blockKeys: ['summary'] })[0].summary, '');
  assert.deepEqual(parseFrontmatter(text)[2], ['summary: |', 'Paragraph one', 'continues', '- Item', 'indented']);
});

test('Convert summary Markdown to paragraphs, lists, bold, and code', () => {
  assert.equal(renderSummary('Intro\n- High: <a> **bold** `x`\n  more\n\n- Mid: b\n\nBefore release\n3. Three\n4. Four'),
    '<p>Intro</p><ul><li>High: &lt;a&gt; <strong>bold</strong> <code>x</code><br>more</li><li>Mid: b</li></ul>'
    + '<p>Before release</p><ol start="3"><li>Three</li><li>Four</li></ol>');
  assert.equal(renderSummary('Line 1\nLine 2\n\nNext paragraph'), '<p>Line 1<br>Line 2</p><p>Next paragraph</p>');
});

test('Render multiline summaries as Markdown', t => {
  const dirs = workspace(t);
  const meeting = join(dirs.project, 'meeting');
  mkdirSync(join(meeting, 'raw'), { recursive: true });
  writeFileSync(join(meeting, 'meta.json'), JSON.stringify({ topic: 'Topic', participants: [], conclusion: 'Done' }));
  writeFileSync(join(meeting, 'raw', '1-moderator-01.md'), '---\nfrom: moderator\nround: 1\nsent_at: 2026-11-29T00:00:00Z\nsummary: |\n  First\n\n  - Second\n---\nBody');
  assert.equal(run('meeting.mjs', ['render', meeting], dirs).status, 0);
  assert.match(readFileSync(join(meeting, 'report.html'), 'utf8'), /<div class="text"><p>First<\/p><ul><li>Second<\/li><\/ul><\/div>/);
});

test('Show stances before the conclusion in participant order and warn about missing, unknown, and long stances', t => {
  const dirs = workspace(t);
  const meeting = join(dirs.project, 'meeting');
  mkdirSync(join(meeting, 'raw'), { recursive: true });
  const participants = [['usagi', 'Rabbit', '🐰'], ['neko', 'Cat', '🐱'], ['hebi', 'Snake', '🐍']]
    .map(([id, name, emoji]) => ({ id, name, emoji }));
  const write = stances => writeFileSync(join(meeting, 'meta.json'), JSON.stringify({ topic: 'Topic', participants, conclusion: 'Done', stances }));
  for (const [file, from, kind] of [['1-usagi-01.md', 'usagi', 'initial opinion'], ['3-usagi-02.md', 'usagi', 'final opinion'], ['1-neko-01.md', 'neko', 'initial opinion']]) {
    writeFileSync(join(meeting, 'raw', file), `---\nfrom: ${from}\nround: ${file[0]}\nkind: ${kind}\nsent_at: 2026-11-29T00:00:0${file[0]}Z\nsummary: Summary\n---\nBody`);
  }

  // Order by participants rather than messages, and link to the last message
  write({ neko: 'Sounds like a hassle.', usagi: 'Build it first.\n- **Measure** to decide', ghost: 'Who?' });
  const result = run('meeting.mjs', ['render', meeting], dirs);
  assert.equal(result.status, 0, result.stderr);
  const report = readFileSync(join(meeting, 'report.html'), 'utf8');
  assert.doesNotMatch(report, /\bpersonas?\b/i);
  const section = report.slice(report.indexOf('<h2>Each animal\'s stance</h2>'), report.indexOf('<h2>Conclusion</h2>'));
  assert(section.indexOf('Rabbit') < section.indexOf('Cat'));
  assert.match(section, /<div class="text"><p>Build it first.<\/p><ul><li><strong>Measure<\/strong> to decide<\/li><\/ul><\/div><div class="reply"><a href="#3-usagi-02.md">↪ Go to final opinion<\/a><\/div>/);
  assert(!section.includes('Snake') && !section.includes('Who?'));
  assert.match(result.stdout, /meta\.json stances contains ghost, who is not a participant/);
  assert.doesNotMatch(result.stdout, /stance entered for 🐍/);

  // Warn about participants who spoke without a stance and stances far outside the guide
  write({ usagi: Array.from({ length: 5 }, () => 'a').join('\n') });
  const warned = run('meeting.mjs', ['render', meeting], dirs).stdout;
  assert.match(warned, /No stance entered for 🐱 Cat in meta\.json stances/);
  assert.match(warned, /Stance for 🐰 Rabbit has 5 lines and 9 characters, which may be too long for the 2-3 line guide/);

  // Omit the section when there are no stances
  write({});
  assert.equal(run('meeting.mjs', ['render', meeting], dirs).status, 0);
  assert(!readFileSync(join(meeting, 'report.html'), 'utf8').includes('stance</h2>'));
});

test('Synthetic messages, ordering, HTML, and stats match expected results', t => {
  const dirs = workspace(t);
  const meeting = join(dirs.project, 'Existing meeting');
  mkdirSync(join(meeting, 'raw'), { recursive: true });
  copyFileSync(join(FIXTURES, 'meeting', 'meta.json'), join(meeting, 'meta.json'));
  for (const file of readdirSync(join(FIXTURES, 'meeting', 'raw'))) {
    copyFileSync(join(FIXTURES, 'meeting', 'raw', file), join(meeting, 'raw', file));
  }
  const meta = JSON.parse(readFileSync(join(meeting, 'meta.json'), 'utf8'));
  // Preserve both the rendered output and the participant data of older meetings.
  meta.participants[0].category = 'main';
  meta.participants[1].category = 'sub';
  writeFileSync(join(meeting, 'meta.json'), JSON.stringify(meta));
  const participants = new Map(meta.participants.map(p => [p.id, p]));
  const loaded = loadMessages(join(meeting, 'raw'), participants);
  assert.deepEqual(loaded.messages, EXPECTED.messages);
  assert.deepEqual(loaded.notices, EXPECTED.notices);
  const result = run('meeting.mjs', ['render', meeting], dirs);
  assert.equal(result.status, 0, result.stderr);
  const report = readFileSync(join(meeting, 'report.html'), 'utf8');
  assert.equal(createHash('sha256').update(report).digest('hex'), EXPECTED.report_sha256);
  const rendered = JSON.parse(readFileSync(join(meeting, 'meta.json'), 'utf8'));
  assert.deepEqual(rendered.stats, EXPECTED.stats);
  assert.deepEqual(rendered.participants, meta.participants);
  assert.match(result.stdout, /file:\/\//);
});

test('Initialize and render a meeting using Node.js alone', t => {
  const dirs = workspace(t);
  const result = run('meeting.mjs', ['init', 'Check 🐰 <Topic>', '--participants', 'Rabbit、Snake，Cat'], dirs);
  assert.equal(result.status, 0, result.stderr);
  const meetings = join(dirs.home, '.agents', 'animals-en', 'meetings');
  const name = readdirSync(meetings).find(name => name !== '.gitignore');
  assert.match(name, /^\d{8}-\d{6}-Check-🐰-Topic$/u);
  const meeting = join(meetings, name);
  const meta = JSON.parse(readFileSync(join(meeting, 'meta.json'), 'utf8'));
  assert.deepEqual(meta.participants.map(p => p.name), ['Rabbit', 'Snake', 'Cat']);
  assert.match(meta.started_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  assert.deepEqual(meta.stances, {});
  assert.equal(readFileSync(join(meetings, '.gitignore'), 'utf8'), '*\n');
  assert(existsSync(join(meeting, 'raw')));
  const rendered = run('meeting.mjs', ['render', meeting], dirs);
  assert.equal(rendered.status, 0, rendered.stderr);
  assert.match(rendered.stdout, /No messages recorded/);
  assert.deepEqual(JSON.parse(readFileSync(join(meeting, 'meta.json'), 'utf8')).stats, { participants: 3, rounds: 0, messages: 0 });
});

test('Distinguish unknown or empty participants, invalid arguments, and invalid JSON from success', t => {
  const dirs = workspace(t);
  assert.equal(run('personas.mjs', [], dirs).status, 2);
  assert.equal(run('personas.mjs', ['list', '--unknown'], dirs).status, 2);
  assert.equal(run('meeting.mjs', ['init', 'Topic'], dirs).status, 2);
  assert.equal(run('meeting.mjs', ['init', 'Topic', '--participants', 'Unregistered'], dirs).status, 1);
  assert.equal(run('meeting.mjs', ['init', 'Topic', '--participants', '、，'], dirs).status, 1);
  assert.equal(run('meeting.mjs', ['render', dirs.project], dirs).status, 1);
  writeFileSync(join(dirs.project, 'meta.json'), '{');
  const invalid = run('meeting.mjs', ['render', dirs.project], dirs);
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /as JSON/);
});

test('Preserve emoji truncation, colors, and date interpretation', () => {
  assert.equal(toSlug('🐰'.repeat(35)), EXPECTED.slug);
  assert.equal(shorten('🐰'.repeat(125)), EXPECTED.summary);
  assert.equal(colorOf({ id: 'snake🐍' }), EXPECTED.color);
  assert.equal(toSlug('<>:"/\\|?*'), 'meeting');
  assert.equal(toTimestamp('2026-11-29T00:00:00+09:00'), toTimestamp('2026-11-28T15:00:00Z'));
  assert.equal(toTimestamp('20261129T000000+0900'), toTimestamp('2026-11-29T00:00:00+09:00'));
  assert.equal(formatDate('2026-11-29T00:00:00+09:00'), '2026-11-29 00:00');
  assert.equal(formatDate('Unknown'), 'Unknown');
  assert.equal(toTimestamp('2026-02-30'), null);
  assert.equal(toTimestamp('2026-11-29T24:00:00'), null);
  assert.equal(toTimestamp('2026-11-29T00:00:00+24:00'), null);
  assert.equal(toTimestamp(''), null);
});

test('Use modification time when missing and code point order for ties', t => {
  const dirs = workspace(t);
  const raw = join(dirs.project, 'raw');
  mkdirSync(raw);
  for (const name of ['🐰', '\uE000', 'missing']) {
    const path = join(raw, `${name}.md`);
    writeFileSync(path, `---\nfrom: moderator\nround: 1\nsummary: Check\n${name === 'missing' ? '' : 'sent_at: 2026-11-29T00:00:00Z\n'}---\nBody`);
    utimesSync(path, 0, 0);
  }
  const loaded = loadMessages(raw, new Map());
  assert.deepEqual(loaded.messages.map(m => m.file), ['missing.md', '\uE000.md', '🐰.md']);
  assert(loaded.notices.some(n => n.includes('sorting by file modification time')));
});

test('Warn only about summaries far outside the 3-5 line guide or nearly as long as the original', t => {
  const dirs = workspace(t);
  const raw = join(dirs.project, 'raw');
  mkdirSync(raw);
  // [summary lines, characters per line, original length]
  const cases = { fit: [4, 100, 2000], many: [8, 10, 2000], wide: [3, 400, 2000], short: [2, 50, 2000], brief: [1, 50, 1499], near: [3, 80, 300] };
  for (const [name, [lines, width, bodyLength]] of Object.entries(cases)) {
    const summary = Array.from({ length: lines }, () => `  ${'b'.repeat(width)}`).join('\n');
    writeFileSync(join(raw, `${name}.md`), `---\nfrom: moderator\nround: 1\nsent_at: 2026-11-29T00:00:00Z\nsummary: |\n${summary}\n---\n${'a'.repeat(bodyLength)}`);
  }
  const { notices } = loadMessages(raw, new Map());
  assert.deepEqual(notices, [
    'many.md: summary has 8 lines and 87 characters, which may be too long for the 3-5 line guide.',
    'near.md: summary is nearly as long as the original (242 of 300 characters) and may not cut unneeded wording.',
    'short.md: summary has only 2 lines for a 2000-character original and may be missing content.',
    'wide.md: summary has 3 lines and 1202 characters, which may be too long for the 3-5 line guide.',
  ]);
});

test('Resolve symlinked projects to the same location', t => {
  const dirs = workspace(t);
  const link = join(dirs.root, 'Link');
  symlinkSync(dirs.project, link, process.platform === 'win32' ? 'junction' : 'dir');
  assert.equal(resolvePath(join(link, 'Uncreated')), join(resolvePath(dirs.project), 'Uncreated'));
  persona(dirs.project, 'Rabbit', 'summary: Link target\r\n', 'usagi');
  const result = run('personas.mjs', ['list', '--project-dir', link, '--json'], dirs);
  assert.equal(result.status, 0, result.stderr);
  // Ignore only macOS filename normalization differences
  assert.equal(JSON.parse(result.stdout).personas.find(p => p.name === 'Rabbit').path.normalize('NFC'),
    join(resolvePath(dirs.project), '.agents', 'animals-en', 'personas', 'usagi.md').normalize('NFC'));
});


test('Isolate definitions and meeting storage from legacy and other-language data', t => {
  const dirs = workspace(t);
  // Do not load matching IDs from the legacy or other-language namespaces
  for (const namespace of ['animals', 'animals-ja']) {
    for (const root of [dirs.home, dirs.project]) {
      const directory = join(root, '.agents', namespace, 'personas');
      mkdirSync(directory, { recursive: true });
      writeFileSync(join(directory, 'usagi.md'), '---\nid: usagi\nname: Foreign\n---\n');
      writeFileSync(join(directory, 'foreign.md'), '---\nid: foreign\nname: ForeignOnly\n---\n');
    }
  }
  const listed = run('personas.mjs', ['list', '--json'], dirs);
  assert.equal(listed.status, 0, listed.stderr);
  const output = JSON.parse(listed.stdout);
  assert.equal(output.personas.length, 10);
  assert.equal(output.personas.find(p => p.id === 'usagi').scope, 'standard');
  assert(!output.personas.some(p => p.id === 'foreign'));
  const initialized = run('meeting.mjs', ['init', 'isolated', '--participants', "Rabbit,Steller's Sea Eagle"], dirs);
  assert.equal(initialized.status, 0, initialized.stderr);
  assert(existsSync(join(dirs.home, '.agents', 'animals-en', 'meetings')));
  for (const namespace of ['animals', 'animals-ja']) {
    assert(!existsSync(join(dirs.home, '.agents', namespace, 'meetings')));
    assert.equal(readFileSync(join(dirs.home, '.agents', namespace, 'personas', 'usagi.md'), 'utf8'),
      '---\nid: usagi\nname: Foreign\n---\n');
  }
});
