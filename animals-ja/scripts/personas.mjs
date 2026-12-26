/** 標準・ユーザー・プロジェクトの定義を読み込み、一覧を表示する。 */
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

/** スキル本体とデータの保存場所。 */
export const SKILL_DIR = dirname(dirname(realpathSync(fileURLToPath(import.meta.url))));
export const DATA_SUBDIR = join('.agents', 'animals-ja');
/** 一覧に表示するスコープの名前。 */
const SCOPE_LABELS = { project: 'プロジェクト', user: 'ユーザー', standard: '標準' };

/** CLIの引数を確認し、指定した形式で一覧を出力する。 */
export function main(args = process.argv.slice(2)) {
  try {
    const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
      'project-dir': { type: 'string', default: '.' }, json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    } });
    if (values.help) {
      console.log('使い方: node personas.mjs list [--project-dir <プロジェクトルート>] [--json]');
      return 0;
    }
    if (positionals.length !== 1 || positionals[0] !== 'list') {
      throw new Error('サブコマンド list を指定してください');
    }

    // スコープを適用した一覧と警告を出力
    const { personas, warnings } = loadPersonas(values['project-dir']);
    const list = [...personas.values()].sort((a, b) => displayOrder(a) - displayOrder(b));
    if (values.json) {
      console.log(JSON.stringify({ personas: list, warnings }, null, 2));
    } else {
      printList(list);
      for (const warning of warnings) console.log(`警告: ${warning}`);
    }
    return 0;
  } catch (error) {
    console.error(`エラー: ${error.message}`);
    return 2;
  }
}

/** スコープを優先順位順に並べ、ホームとプロジェクトの重複を避ける。 */
export function scopeDirs(projectDir) {
  const userRoot = resolvePath(homedir());
  const projectRoot = resolvePath(projectDir);
  const dirs = [];
  if (projectRoot !== userRoot) dirs.push(['project', join(projectRoot, DATA_SUBDIR, 'personas')]);
  dirs.push(['user', join(userRoot, DATA_SUBDIR, 'personas')], ['standard', join(SKILL_DIR, 'personas')]);
  return dirs;
}

/** 同じidの定義は上位スコープを採用し、idをキーにした一覧と上書き情報・警告を返す。 */
export function loadPersonas(projectDir = '.') {
  const personas = new Map();
  const warnings = [];
  for (const [scope, directory] of scopeDirs(projectDir)) {
    if (!existsSync(directory) || !statSync(directory).isDirectory()) continue;
    for (const file of readdirSync(directory).filter(name => name.endsWith('.md')).sort(compareText)) {
      if (file === 'COMMON.md') continue;
      const path = join(directory, file);
      const [front, , unsupported] = parseFrontmatter(readText(path));
      for (const line of unsupported ?? []) {
        warnings.push(`${path} の frontmatter「${line}」は読めない書式です。値は1行の key: value で書いてください。`);
      }
      if (!front?.name) {
        warnings.push(`${path} に frontmatter の name がないため、ペルソナとして扱いません。`);
        continue;
      }
      // IDとファイル名が一致しない定義には移行を求める
      if (!front.id || !/^[a-z0-9-]+$/.test(front.id) || basename(file, '.md') !== front.id) {
        warnings.push(`${path} は有効な id と一致するASCIIファイル名（<id>.md）に変更してください。`);
        continue;
      }
      // 旧定義の区分を一覧や新規会議に引き継がない。
      delete front.category;
      if (personas.has(front.id)) {
        personas.get(front.id).overrides.push(scope);
      } else {
        personas.set(front.id, { ...front, scope, path, overrides: [] });
      }
    }
  }

  // 異なるidで同じ名前を使っていないか確認
  const owners = new Map();
  for (const persona of personas.values()) {
    if (owners.has(persona.name)) {
      warnings.push(`name「${persona.name}」が id「${owners.get(persona.name)}」と id「${persona.id}」で重複しています。名前で呼んだときは id「${owners.get(persona.name)}」を使います。`);
    } else {
      owners.set(persona.name, persona.id);
    }
  }
  return { personas, warnings };
}

/** 名前からペルソナを引く。同じ名前が複数あれば、上位スコープ（一覧で先に読んだ方）を返す。 */
export function findByName(personas, name) {
  return [...personas.values()].find(persona => persona.name === name);
}

/** 表示用のコピーだけを安定ソートし、同順位では読み込み順を保つ。 */
function displayOrder({ display_order: value }) {
  const order = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(order) ? order : Number.MAX_VALUE;
}

/** 有効なペルソナと、モードごとの選出の目安を表示する。 */
function printList(personas) {
  console.log(`## ペルソナ（${personas.length}）`);
  for (const persona of personas) {
    let scope = SCOPE_LABELS[persona.scope];
    if (persona.overrides.length) scope += `・${persona.overrides.map(s => SCOPE_LABELS[s]).join('／')}を上書き`;
    console.log(`- ${persona.emoji ?? ''} ${persona.name} (id: ${persona.id}) [${scope}] ${persona.summary ?? ''} (${persona.path})`);
    if (persona.work) console.log(`  課題解決: ${persona.work}`);
    if (persona.meeting) console.log(`  会議: ${persona.meeting}`);
  }
}

/**
 * BOMと改行差を受け入れ、独自の1行形式のfrontmatterを解析する。
 * blockKeys に挙げたキーだけは、「key: |」に続くインデントした行を複数行の値として読む。
 * 戻り値は [frontmatter, 本文, 読めない書式の行の一覧]。
 */
export function parseFrontmatter(text, { blockKeys = [] } = {}) {
  const match = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) return [null, text, []];
  const front = Object.create(null);
  const unsupported = [];
  const lines = match[1].split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // 空行・コメント行は読み飛ばす
    if (!line.trim() || /^\s*#/.test(line)) continue;

    // 許可したキーの「|」形式は、続くインデントした行と空行を、共通のインデントを除いて読む
    const colon = line.indexOf(':');
    const value = colon < 0 ? '' : line.slice(colon + 1).trim();
    const key = colon < 0 ? '' : line.slice(0, colon).trim();
    if (!/^\s/.test(line) && blockKeys.includes(key) && /^\|[-+]?$/.test(value)) {
      const block = [];
      while (i + 1 < lines.length && (!lines[i + 1].trim() || /^\s/.test(lines[i + 1]))) block.push(lines[++i]);
      const indent = Math.min(...block.filter(l => l.trim()).map(l => /^\s*/.exec(l)[0].length));
      front[key] = block.map(l => l.slice(indent)).join('\n').replace(/\s+$/u, '');
      continue;
    }

    // 継続行・リスト・複数行の値など、1行形式でない書き方は読まずに記録する
    if (/^\s/.test(line) || colon < 0 || !line.slice(0, colon).trim() || /^[>|][-+0-9]*$/.test(value)) {
      unsupported.push(line.trim());
      continue;
    }

    front[line.slice(0, colon).trim()] = value.replace(/^"+|"+$/g, '').replace(/^'+|'+$/g, '');
  }
  return [front, match[2], unsupported];
}

/** 改行をLFへ揃えてテキストを読み込む。 */
export function readText(path) {
  return readFileSync(path, 'utf8').replace(/\r\n?/g, '\n');
}

/** 未作成の末尾を含め、既存の親のシンボリックリンクを解決する。 */
export function resolvePath(path) {
  const absolute = resolve(path);
  try {
    return realpathSync(absolute);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
    const parent = dirname(absolute);
    if (parent === absolute) return absolute;
    return join(resolvePath(parent), basename(absolute));
  }
}

/** 環境のロケールに依存しないよう、Unicodeコードポイント順で名前を比較する。 */
export function compareText(left, right) {
  const a = [...left];
  const b = [...right];
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const difference = a[i].codePointAt(0) - b[i].codePointAt(0);
    if (difference) return difference;
  }
  return a.length - b.length;
}

// import時にはCLIを実行しない
if (process.argv[1] && resolvePath(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
