/** 人工データと期待値を基準に、利用者から見える互換性を確認する。 */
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

/** 人工ログと、あらかじめ採取した期待値。 */
const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
const EXPECTED = JSON.parse(readFileSync(join(FIXTURES, 'expected.json'), 'utf8'));

/** 各ケースのホームを隔離し、終了時にテスト用データだけを削除する。 */
function workspace(t) {
  const root = mkdtempSync(join(tmpdir(), 'animals-node-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const home = join(root, 'ホーム with spaces');
  const project = join(root, 'プロジェクト with spaces');
  mkdirSync(home);
  mkdirSync(project);
  return { root, home, project };
}

/** 外部コマンドに頼らないよう空のPATHで、Node実行ファイルを直接呼び出す。 */
function run(script, args, dirs) {
  return spawnSync(process.execPath, [join(SKILL_DIR, 'scripts', script), ...args], {
    cwd: dirs.project, encoding: 'utf8',
    env: { ...process.env, HOME: dirs.home, USERPROFILE: dirs.home, PATH: '', TZ: 'Asia/Tokyo' },
  });
}

/** テスト用の定義ファイルをスコープの保存先に配置する。 */
function persona(root, name, fields = '', id = 'custom') {
  const dir = join(root, '.agents', 'animals-ja', 'personas');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${id}.md`), `\uFEFF---\r\nname: ${name}\r\nid: ${id}\r\n${fields}---\r\n定義\r\n`, 'utf8');
}

test('標準10体を区分なしで一覧に表示し、同じ10体で会議を初期化できる', t => {
  const dirs = workspace(t);
  const expected = {
    usagi: '🐰 ウサギ', fukurou: '🦉 フクロウ', oowashi: '🦅 オオワシ',
    risu: '🐿️ リス', neko: '🐱 ネコ', lion: '🦁 ライオン',
    hebi: '🐍 ヘビ', kujaku: '🦚 クジャク', karasu: '🐦‍⬛ カラス',
    kitsune: '🦊 キツネ',
  };
  const result = run('personas.mjs', ['list', '--json'], dirs);
  assert.equal(result.status, 0, result.stderr);
  const { personas, warnings } = JSON.parse(result.stdout);
  assert.deepEqual(warnings, []);
  assert.deepEqual(personas.map(p => p.id), Object.keys(expected));
  const list = run('personas.mjs', ['list'], dirs);
  assert.equal(list.status, 0, list.stderr);
  assert.match(list.stdout, /^## 動物（10）/);
  assert.doesNotMatch(list.stdout, /^#+ .*(ペルソナ|メイン動物|サブ動物)/m);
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
    const remarks = body.split(/^### 代表的な発言\s*$/m)[1]?.split(/^#{1,3} /m)[0];
    assert(remarks, p.id);
    const lines = remarks.trim().split(/\r?\n/);
    assert(lines.length >= 3 && lines.length <= 5, p.id);
    assert.equal(new Set(lines).size, lines.length, p.id);
    for (const line of lines) {
      assert.match(line, /^- 「.+」$/, p.id);
      assert.doesNotMatch(line, /[!！]/, p.id);
    }
    assert(list.stdout.includes(`課題解決: ${p.work}`));
    assert(list.stdout.includes(`会議: ${p.meeting}`));
  }
  const names = personas.map(p => p.name).join(',');
  const init = run('meeting.mjs', ['init', '全員', '--participants', names], dirs);
  assert.equal(init.status, 0, init.stderr);
  const meetings = join(dirs.home, '.agents', 'animals-ja', 'meetings');
  const meeting = join(meetings, readdirSync(meetings).find(name => name !== '.gitignore'));
  const meta = JSON.parse(readFileSync(join(meeting, 'meta.json'), 'utf8'));
  assert.deepEqual(meta.participants.map(p => p.id), Object.keys(expected));
  assert(meta.participants.every(p => !('category' in p)));
});

test('独自の表示順は上書き解決後に適用し、同順位と未指定では読み込み順を保つ', t => {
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

test('同名の参加者もIDで全員を区別し、名前だけなら上位スコープを優先する', t => {
  const dirs = workspace(t);
  persona(dirs.project, 'ウサギ', '', 'rabbit');
  const { personas } = JSON.parse(run('personas.mjs', ['list', '--json'], dirs).stdout);
  const ids = personas.map(p => p.id);
  assert.equal(ids.length, 11);

  // 名前の指定とIDの指定が同じ参加者を指す場合は会議を作らない
  const meetings = join(dirs.home, '.agents', 'animals-ja', 'meetings');
  for (const members of ['id:unknown', 'ウサギ,ウサギ', 'ウサギ,id:rabbit']) {
    const invalid = run('meeting.mjs', ['init', '重複確認', '--participants', members], dirs);
    assert.equal(invalid.status, 1);
    assert.doesNotMatch(invalid.stderr, /ペルソナ/);
    if (members === 'id:unknown') {
      assert.match(invalid.stderr, /動物が見つかりません/);
      assert.match(invalid.stderr, /登録済みの動物/);
    }
    assert(!existsSync(meetings));
  }

  // 全員をIDで渡した場合は、同名の2体も別々に記録・集計する
  const init = run('meeting.mjs', ['init', '全員', '--participants', ids.map(id => `id:${id}`).join(',')], dirs);
  assert.equal(init.status, 0, init.stderr);
  const meeting = join(meetings, readdirSync(meetings).find(name => name !== '.gitignore'));
  const render = run('meeting.mjs', ['render', meeting], dirs);
  assert.equal(render.status, 0, render.stderr);
  const meta = JSON.parse(readFileSync(join(meeting, 'meta.json'), 'utf8'));
  assert.deepEqual(meta.participants.map(p => p.id), ids);
  assert.equal(meta.stats.participants, ids.length);
  assert.deepEqual(meta.participants.filter(p => p.name === 'ウサギ').map(p => p.id), ['usagi', 'rabbit']);
  const html = readFileSync(join(meeting, 'report.html'), 'utf8');
  assert(html.includes('ウサギ（rabbit）'));
  assert(html.includes('ウサギ（usagi）'));
});

test('raw が欠けているかファイルの場合は既存の集計とレポートを保つ', t => {
  const dirs = workspace(t);
  const meta = JSON.stringify({ participants: [], stats: { rounds: 2, messages: 4 } });
  const path = join(dirs.project, 'meta.json');
  const report = join(dirs.project, 'report.html');
  writeFileSync(path, meta);
  writeFileSync(report, '既存レポート');
  for (const file of [false, true]) {
    if (file) writeFileSync(join(dirs.project, 'raw'), 'ファイル');
    const result = run('meeting.mjs', ['render', dirs.project], dirs);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /raw/);
    assert.equal(readFileSync(path, 'utf8'), meta);
    assert.equal(readFileSync(report, 'utf8'), '既存レポート');
  }
});

test('Node.js なしで使う会議のひな形が init と互換で、後からHTML化できる', t => {
  const dirs = workspace(t);
  const meta = JSON.parse(readFileSync(join(SKILL_DIR, 'assets', 'meeting-meta.json'), 'utf8'));
  const init = run('meeting.mjs', ['init', '互換性', '--participants', 'ウサギ'], dirs);
  assert.equal(init.status, 0, init.stderr);
  const meetings = join(dirs.home, '.agents', 'animals-ja', 'meetings');
  const original = join(meetings, readdirSync(meetings).find(name => name !== '.gitignore'));
  const expected = JSON.parse(readFileSync(join(original, 'meta.json'), 'utf8'));
  const fields = Object.keys(meta.participants[0]);
  meta.topic = expected.topic;
  meta.started_at = expected.started_at;
  meta.participants = expected.participants.map(p => Object.fromEntries(fields.map(key => [key, p[key]])));
  assert.deepEqual(meta, expected);

  const meeting = join(dirs.home, '手動作成');
  mkdirSync(join(meeting, 'raw'), { recursive: true });
  meta.mode = 'relay';
  meta.conclusion = '既存ログを維持する';
  meta.stances.usagi = '今の形式を使おう。\n移行が楽だよ。';
  const path = join(meeting, 'meta.json');
  writeFileSync(path, '\uFEFF' + JSON.stringify(meta));
  writeFileSync(join(meeting, 'raw', '1-usagi-01.md'),
    '---\nfrom: usagi\nto: all\nround: 1\nkind: 初回意見\nsent_at: 2026-12-20T10:00:00\nsummary: |\n  互換性を保とう。\n---\n既存のログを引き続き読めるようにしよう。');
  const render = run('meeting.mjs', ['render', meeting], dirs);
  assert.equal(render.status, 0, render.stderr);
  assert.doesNotMatch(render.stdout, /警告/);
  assert.match(readFileSync(join(meeting, 'report.html'), 'utf8'), /互換性を保とう。/);
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), { ...meta, stats: { participants: 1, rounds: 1, messages: 1 } });
});

test('一覧JSONは旧区分を無視し、3スコープの優先順位と警告を維持する', t => {
  const dirs = workspace(t);
  persona(dirs.home, 'ウサギ', 'summary: ユーザー版\r\n', 'usagi');
  persona(dirs.home, '別の名前');
  persona(dirs.project, 'ウサギ', 'summary: プロジェクト版\r\ncategory: sub\r\n', 'usagi');
  persona(dirs.project, '追加', 'category: invalid\r\nwork: 一括確認\r\nmeeting: 異なる視点\r\n');
  persona(dirs.home, 'ネコ', '', 'noraneko');
  persona(dirs.home, '複数行', 'summary: >\r\n  続きの行\r\n', 'multiline');
  const dir = join(dirs.project, '.agents', 'animals-ja', 'personas');
  writeFileSync(join(dir, 'COMMON.md'), '本文だけ');
  writeFileSync(join(dir, 'broken.md'), '本文だけ');
  writeFileSync(join(dir, '旧名.md'), '---\nname: 旧名\nid: legacy\n---\n本文');
  const result = run('personas.mjs', ['list', '--project-dir', dirs.project, '--json'], dirs);
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  const rabbit = output.personas.find(p => p.name === 'ウサギ');
  assert.equal(rabbit.summary, 'プロジェクト版');
  assert(!('category' in rabbit));
  assert(!('work' in rabbit) && !('meeting' in rabbit));
  assert.deepEqual(rabbit.overrides, ['user', 'standard']);
  // 上書きはidで判定し、名前が異なっても上位スコープの定義を使う
  const added = output.personas.find(p => p.id === 'custom');
  assert.equal(added.name, '追加');
  assert(!('category' in added));
  assert.deepEqual(added.overrides, ['user']);
  assert(!output.personas.some(p => p.name === '別の名前'));

  // 異なるidで同じ名前を使う定義は、両方を残して警告する
  assert.equal(output.personas.filter(p => p.name === 'ネコ').length, 2);
  assert(output.warnings.some(w => w.includes('name「ネコ」') && w.includes('重複しています')));

  // 1行形式でないfrontmatterは警告する
  assert(output.warnings.some(w => w.includes('multiline.md') && w.includes('summary: >')));
  assert(output.warnings.some(w => w.includes('続きの行')));

  assert(!output.personas.some(p => p.name === 'COMMON' || p.name === '壊れた定義'));
  assert(!output.warnings.some(w => w.includes('category')));
  assert(output.warnings.some(w => w.includes('name がない') && w.includes('動物の定義')));
  assert(output.warnings.some(w => w.includes('<id>.md')));
  assert(!output.personas.some(p => p.name === '旧名'));
  assert(!output.warnings.some(w => w.includes('usagi.md')));

  // ホーム自体をプロジェクトにした場合はユーザーとして一度だけ読む
  const homeList = run('personas.mjs', ['list', '--project-dir', dirs.home, '--json'], dirs);
  const homeRabbit = JSON.parse(homeList.stdout).personas.find(p => p.name === 'ウサギ');
  assert.equal(homeRabbit.scope, 'user');
  assert.deepEqual(homeRabbit.overrides, ['standard']);
  const textList = run('personas.mjs', ['list'], dirs);
  assert.match(textList.stdout, /ウサギ .*プロジェクト版/);
  assert.match(textList.stdout, /課題解決: 一括確認/);
  assert.match(textList.stdout, /会議: 異なる視点/);
});

test('BOM・CRLFと1行形式のfrontmatterを引き継ぐ', () => {
  const [front, body] = parseFrontmatter('\uFEFF---\r\nname: "ウサギ"\r\nsummary: \'a:b\'\r\n # 無視: x\r\n---\r\n本文');
  assert.equal(front.name, 'ウサギ');
  assert.equal(front.summary, 'a:b');
  assert.equal(body, '本文');
  assert.equal(parseFrontmatter('本文')[0], null);
  assert.deepEqual(parseFrontmatter('---\nname: ウサギ\nsummary: |\n  a\n- b\n---\n')[2], ['summary: |', 'a', '- b']);
});

test('許可したキーだけ「|」形式の複数行の値を読む', () => {
  const text = '---\r\nfrom: usagi\r\nsummary: |\r\n  段落1の\r\n  続き\r\n\r\n  - 項目\r\n    字下げ\r\n\r\nround: 2\r\n---\r\n本文';
  const [front, body, unsupported] = parseFrontmatter(text, { blockKeys: ['summary'] });
  assert.equal(front.summary, '段落1の\n続き\n\n- 項目\n  字下げ');
  assert.equal(front.round, '2');
  assert.equal(body, '本文');
  assert.deepEqual(unsupported, []);
  assert.equal(parseFrontmatter('---\nsummary: |\nround: 1\n---\n', { blockKeys: ['summary'] })[0].summary, '');
  assert.deepEqual(parseFrontmatter(text)[2], ['summary: |', '段落1の', '続き', '- 項目', '字下げ']);
});

test('要約のMarkdownを段落・リスト・強調・コードに変換する', () => {
  assert.equal(renderSummary('前置き\n- 高：<a> **強調** `x`\n  続き\n\n- 中：b\n\n公開前\n3. 三\n4. 四'),
    '<p>前置き</p><ul><li>高：&lt;a&gt; <strong>強調</strong> <code>x</code><br>続き</li><li>中：b</li></ul>'
    + '<p>公開前</p><ol start="3"><li>三</li><li>四</li></ol>');
  assert.equal(renderSummary('1行目\n2行目\n\n次の段落'), '<p>1行目<br>2行目</p><p>次の段落</p>');
});

test('複数行の要約をMarkdownとしてHTMLに出す', t => {
  const dirs = workspace(t);
  const meeting = join(dirs.project, '会議');
  mkdirSync(join(meeting, 'raw'), { recursive: true });
  writeFileSync(join(meeting, 'meta.json'), JSON.stringify({ topic: '議題', participants: [], conclusion: '結論' }));
  writeFileSync(join(meeting, 'raw', '1-moderator-01.md'), '---\nfrom: moderator\nround: 1\nsent_at: 2026-11-29T00:00:00Z\nsummary: |\n  一つ目\n\n  - 二つ目\n---\n本文');
  assert.equal(run('meeting.mjs', ['render', meeting], dirs).status, 0);
  assert.match(readFileSync(join(meeting, 'report.html'), 'utf8'), /<div class="text"><p>一つ目<\/p><ul><li>二つ目<\/li><\/ul><\/div>/);
});

test('各動物の立場を結論より前に参加者順で出し、記入漏れ・参加者以外・長すぎを警告する', t => {
  const dirs = workspace(t);
  const meeting = join(dirs.project, '会議');
  mkdirSync(join(meeting, 'raw'), { recursive: true });
  const participants = [['usagi', 'ウサギ', '🐰'], ['neko', 'ネコ', '🐱'], ['hebi', 'ヘビ', '🐍']]
    .map(([id, name, emoji]) => ({ id, name, emoji }));
  const write = stances => writeFileSync(join(meeting, 'meta.json'), JSON.stringify({ topic: '議題', participants, conclusion: '結論', stances }));
  for (const [file, from, kind] of [['1-usagi-01.md', 'usagi', '初回意見'], ['3-usagi-02.md', 'usagi', '最終意見'], ['1-neko-01.md', 'neko', '初回意見']]) {
    writeFileSync(join(meeting, 'raw', file), `---\nfrom: ${from}\nround: ${file[0]}\nkind: ${kind}\nsent_at: 2026-11-29T00:00:0${file[0]}Z\nsummary: 要約\n---\n本文`);
  }

  // 発言順ではなく参加者順に並べ、最後の発言へリンクする
  write({ neko: 'ちょっと面倒かも。', usagi: 'まず作ろうよ。\n- **測って**決めよう', ghost: '誰？' });
  const result = run('meeting.mjs', ['render', meeting], dirs);
  assert.equal(result.status, 0, result.stderr);
  const report = readFileSync(join(meeting, 'report.html'), 'utf8');
  assert.doesNotMatch(report, /ペルソナ/);
  const section = report.slice(report.indexOf('<h2>各動物の立場</h2>'), report.indexOf('<h2>結論</h2>'));
  assert(section.indexOf('ウサギ') < section.indexOf('ネコ'));
  assert.match(section, /<div class="text"><p>まず作ろうよ。<\/p><ul><li><strong>測って<\/strong>決めよう<\/li><\/ul><\/div><div class="reply"><a href="#3-usagi-02.md">↪ 最終意見へ<\/a><\/div>/);
  assert(!section.includes('ヘビ') && !section.includes('誰？'));
  assert.match(result.stdout, /meta\.json の stances にある ghost は参加者に含まれていません/);
  assert.doesNotMatch(result.stdout, /ヘビ の立場/);

  // 発言した参加者の記入漏れと、目安を大きく外れる立場を警告する
  write({ usagi: Array.from({ length: 5 }, () => 'い').join('\n') });
  const warned = run('meeting.mjs', ['render', meeting], dirs).stdout;
  assert.match(warned, /🐱 ネコ の立場が meta\.json の stances に記入されていません/);
  assert.match(warned, /🐰 ウサギ の立場が5行・9字あり、目安（2～3行）より長すぎる可能性があります/);

  // 立場がなければセクションごと出さない
  write({});
  assert.equal(run('meeting.mjs', ['render', meeting], dirs).status, 0);
  assert(!readFileSync(join(meeting, 'report.html'), 'utf8').includes('各動物の立場'));
});

test('人工ログの内容・発言順・HTML・statsが期待値と一致する', t => {
  const dirs = workspace(t);
  const meeting = join(dirs.project, '既存の会議');
  mkdirSync(join(meeting, 'raw'), { recursive: true });
  copyFileSync(join(FIXTURES, 'meeting', 'meta.json'), join(meeting, 'meta.json'));
  for (const file of readdirSync(join(FIXTURES, 'meeting', 'raw'))) {
    copyFileSync(join(FIXTURES, 'meeting', 'raw', file), join(meeting, 'raw', file));
  }
  const meta = JSON.parse(readFileSync(join(meeting, 'meta.json'), 'utf8'));
  // 旧区分を含む保存済み会議も、表示と元の参加者情報を保つ。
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

test('会議の初期化からHTML生成までNode.jsだけで実行できる', t => {
  const dirs = workspace(t);
  const result = run('meeting.mjs', ['init', '確認 🐰 <議題>', '--participants', 'ウサギ、ヘビ，ネコ'], dirs);
  assert.equal(result.status, 0, result.stderr);
  const meetings = join(dirs.home, '.agents', 'animals-ja', 'meetings');
  const name = readdirSync(meetings).find(name => name !== '.gitignore');
  assert.match(name, /^\d{8}-\d{6}-確認-🐰-議題$/u);
  const meeting = join(meetings, name);
  const meta = JSON.parse(readFileSync(join(meeting, 'meta.json'), 'utf8'));
  assert.deepEqual(meta.participants.map(p => p.name), ['ウサギ', 'ヘビ', 'ネコ']);
  assert.match(meta.started_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
  assert.deepEqual(meta.stances, {});
  assert.equal(readFileSync(join(meetings, '.gitignore'), 'utf8'), '*\n');
  assert(existsSync(join(meeting, 'raw')));
  const rendered = run('meeting.mjs', ['render', meeting], dirs);
  assert.equal(rendered.status, 0, rendered.stderr);
  assert.match(rendered.stdout, /発言が記録されていません/);
  assert.deepEqual(JSON.parse(readFileSync(join(meeting, 'meta.json'), 'utf8')).stats, { participants: 3, rounds: 0, messages: 0 });
});

test('未知・空の参加者、引数不備、不正なJSONを正常終了と区別する', t => {
  const dirs = workspace(t);
  assert.equal(run('personas.mjs', [], dirs).status, 2);
  assert.equal(run('personas.mjs', ['list', '--unknown'], dirs).status, 2);
  assert.equal(run('meeting.mjs', ['init', '議題'], dirs).status, 2);
  assert.equal(run('meeting.mjs', ['init', '議題', '--participants', '未登録'], dirs).status, 1);
  assert.equal(run('meeting.mjs', ['init', '議題', '--participants', '、，'], dirs).status, 1);
  assert.equal(run('meeting.mjs', ['render', dirs.project], dirs).status, 1);
  writeFileSync(join(dirs.project, 'meta.json'), '{');
  const invalid = run('meeting.mjs', ['render', dirs.project], dirs);
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /JSONとして読み込めません/);
});

test('絵文字の切り詰め・色と日時解釈を維持する', () => {
  assert.equal(toSlug('🐰'.repeat(35)), EXPECTED.slug);
  assert.equal(shorten('🐰'.repeat(125)), EXPECTED.summary);
  assert.equal(colorOf({ id: 'snake🐍' }), EXPECTED.color);
  assert.equal(toSlug('<>:"/\\|?*'), 'meeting');
  assert.equal(toTimestamp('2026-11-29T00:00:00+09:00'), toTimestamp('2026-11-28T15:00:00Z'));
  assert.equal(toTimestamp('20261129T000000+0900'), toTimestamp('2026-11-29T00:00:00+09:00'));
  assert.equal(formatDate('2026-11-29T00:00:00+09:00'), '2026年11月29日 00:00');
  assert.equal(formatDate('不明'), '不明');
  assert.equal(toTimestamp('2026-02-30'), null);
  assert.equal(toTimestamp('2026-11-29T24:00:00'), null);
  assert.equal(toTimestamp('2026-11-29T00:00:00+24:00'), null);
  assert.equal(toTimestamp(''), null);
});

test('時刻欠落時は更新日時、同時刻ならコードポイント順を使う', t => {
  const dirs = workspace(t);
  const raw = join(dirs.project, 'raw');
  mkdirSync(raw);
  for (const name of ['🐰', '\uE000', 'missing']) {
    const path = join(raw, `${name}.md`);
    writeFileSync(path, `---\nfrom: moderator\nround: 1\nsummary: 確認\n${name === 'missing' ? '' : 'sent_at: 2026-11-29T00:00:00Z\n'}---\n本文`);
    utimesSync(path, 0, 0);
  }
  const loaded = loadMessages(raw, new Map());
  assert.deepEqual(loaded.messages.map(m => m.file), ['missing.md', '\uE000.md', '🐰.md']);
  assert(loaded.notices.some(n => n.includes('更新日時で並べています')));
});

test('目安（3～5行）を大きく外れる要約と、原文とほぼ同じ長さの要約だけを警告する', t => {
  const dirs = workspace(t);
  const raw = join(dirs.project, 'raw');
  mkdirSync(raw);
  // [要約の行数, 1行の文字数, 原文の文字数]
  const cases = { fit: [4, 40, 700], many: [8, 10, 700], wide: [3, 150, 700], short: [2, 20, 700], brief: [1, 20, 599], near: [3, 80, 300] };
  for (const [name, [lines, width, bodyLength]] of Object.entries(cases)) {
    const summary = Array.from({ length: lines }, () => `  ${'い'.repeat(width)}`).join('\n');
    writeFileSync(join(raw, `${name}.md`), `---\nfrom: moderator\nround: 1\nsent_at: 2026-11-29T00:00:00Z\nsummary: |\n${summary}\n---\n${'あ'.repeat(bodyLength)}`);
  }
  const { notices } = loadMessages(raw, new Map());
  assert.deepEqual(notices, [
    'many.md の要約が8行・87字あり、目安（3～5行）より長すぎる可能性があります。',
    'near.md の要約が原文とほぼ同じ長さで（要約242字／原文300字）、不要な表現が削られていない可能性があります。',
    'short.md の要約が2行で、原文（700字）に比べて内容が欠けている可能性があります。',
    'wide.md の要約が3行・452字あり、目安（3～5行）より長すぎる可能性があります。',
  ]);
});

test('シンボリックリンク経由のプロジェクトも同じ場所として解決する', t => {
  const dirs = workspace(t);
  const link = join(dirs.root, 'リンク');
  symlinkSync(dirs.project, link, process.platform === 'win32' ? 'junction' : 'dir');
  assert.equal(resolvePath(join(link, '未作成')), join(resolvePath(dirs.project), '未作成'));
  persona(dirs.project, 'ウサギ', 'summary: リンク先\r\n', 'usagi');
  const result = run('personas.mjs', ['list', '--project-dir', link, '--json'], dirs);
  assert.equal(result.status, 0, result.stderr);
  // macOSのファイル名正規化による表現差だけを除いて比較
  assert.equal(JSON.parse(result.stdout).personas.find(p => p.name === 'ウサギ').path.normalize('NFC'),
    join(resolvePath(dirs.project), '.agents', 'animals-ja', 'personas', 'usagi.md').normalize('NFC'));
});


test('旧版と他言語版の定義・会議保存先を分離する', t => {
  const dirs = workspace(t);
  // 他言語版と旧版に置いた同じIDの定義は読み込まない
  for (const namespace of ['animals', 'animals-en']) {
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
  const initialized = run('meeting.mjs', ['init', 'isolated', '--participants', "ウサギ,オオワシ"], dirs);
  assert.equal(initialized.status, 0, initialized.stderr);
  assert(existsSync(join(dirs.home, '.agents', 'animals-ja', 'meetings')));
  for (const namespace of ['animals', 'animals-en']) {
    assert(!existsSync(join(dirs.home, '.agents', namespace, 'meetings')));
    assert.equal(readFileSync(join(dirs.home, '.agents', namespace, 'personas', 'usagi.md'), 'utf8'),
      '---\nid: usagi\nname: Foreign\n---\n');
  }
});
