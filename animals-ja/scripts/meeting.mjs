/** 会議ディレクトリの初期化と、既存ログからのHTML生成を行う。 */
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { DATA_SUBDIR, SKILL_DIR, compareText, findByName, loadPersonas, parseFrontmatter, readText, resolvePath } from './personas.mjs';

/** 会議ログと既存HTMLテンプレートの保存場所。 */
const MEETINGS_DIR = join(homedir(), DATA_SUBDIR, 'meetings');
const TEMPLATE_PATH = join(SKILL_DIR, 'assets', 'meeting-template.html');
/** 司会の識別子と特別な宛先。 */
const MODERATOR_ID = 'moderator';
const SPECIAL_TARGETS = new Map([['all', '全員'], [MODERATOR_ID, '司会']]);
/** 要約と議題の長さを判定する基準。 */
const FALLBACK_SUMMARY_LENGTH = 120;
const SUMMARY_COPY_MIN_LENGTH = 20;
/** 要約の目安（3～5行、1行60字程度）を大きく外れたと判断する行数・文字数。 */
const SUMMARY_WARN_MAX_LINES = 7;
const SUMMARY_WARN_MAX_LENGTH = 400;
const SUMMARY_WARN_MIN_LINES = 3;
const SUMMARY_SHORT_CHECK_MIN_BODY = 600;
/** 要約が原文とほぼ同じ長さかを確かめる原文の最小文字数と比。 */
const SUMMARY_CHECK_MIN_BODY = 200;
const SUMMARY_MAX_RATIO = 0.8;
/** 各ペルソナの立場（2～3行）の目安を大きく外れたと判断する行数・文字数。 */
const STANCE_WARN_MAX_LINES = 4;
const STANCE_WARN_MAX_LENGTH = 200;
const SLUG_MAX_LENGTH = 30;
const SLUG_MIN_LENGTH = 10;
/** 議題を短くするときに区切りとして扱う文字。 */
const SLUG_CUT_AFTER = '、。，．！？）」』】-';
const SLUG_CUT_BEFORE = '（「『【';

/** 引数を解析し、会議の作成またはレポート生成を実行する。 */
export function main(args = process.argv.slice(2)) {
  let parsed;
  try {
    // サブコマンドごとに使えるオプションを制限
    const command = args[0];
    if (!['init', 'render'].includes(command)) {
      if (['--help', '-h'].includes(command)) {
        console.log('使い方: node meeting.mjs init <議題> --participants <名前またはid:固定ID,...> [--project-dir <ルート>]\n        node meeting.mjs render <会議ディレクトリ>');
        return 0;
      }
      throw new Error('サブコマンド init または render を指定してください');
    }
    parsed = parseArgs({ args: args.slice(1), allowPositionals: true, options: {
      ...(command === 'init' ? { participants: { type: 'string' }, 'project-dir': { type: 'string', default: '.' } } : {}),
      help: { type: 'boolean', short: 'h' },
    } });
    if (parsed.values.help) return main(['--help']);
    if (parsed.positionals.length !== 1) throw new Error('議題または会議ディレクトリを1つ指定してください');
    if (command === 'init' && parsed.values.participants === undefined) throw new Error('--participants を指定してください');
  } catch (error) {
    console.error(`エラー: ${error.message}`);
    return 2;
  }

  // 実行時の失敗を正常終了と区別
  try {
    if (args[0] === 'init') {
      const names = parsed.values.participants.split(/[,、，]/).map(name => name.trim()).filter(Boolean);
      return initMeeting(parsed.positionals[0], names, parsed.values['project-dir']);
    }
    return renderMeeting(parsed.positionals[0]);
  } catch (error) {
    console.error(`エラー: ${error.message}`);
    return 1;
  }
}

/** 参加者を確認し、ホーム配下に会議ディレクトリを作成する。 */
export function initMeeting(topic, names, projectDir) {
  const { personas, warnings } = loadPersonas(projectDir);
  for (const warning of warnings) console.error(`警告: ${warning}`);

  // 同名のペルソナも区別できるよう、選出済みのIDを直接受け付ける
  const members = names.map(name => name.startsWith('id:') ? personas.get(name.slice(3)) : findByName(personas, name));
  const missing = names.filter((name, index) => !members[index]);
  if (missing.length) {
    console.error(`エラー: ペルソナが見つかりません: ${missing.join('、')}`);
    console.error(`登録済みのペルソナ: ${[...personas.values()].map(p => `${p.name} (id:${p.id})`).join('、') || '（なし）'}`);
    return 1;
  }
  if (!names.length) {
    console.error('エラー: 参加者が指定されていません');
    return 1;
  }

  // 同じIDの発言は区別できないため、保存先を作る前に重複を検出する
  if (new Set(members.map(p => p.id)).size !== members.length) {
    console.error('エラー: 同じ参加者が複数回指定されています。同名の別人は id:固定ID で指定してください。');
    return 1;
  }

  // 秒単位のローカル時刻で保存先を決め、既存のログを上書きしない
  const now = localDateTime(new Date());
  const meetingDir = join(MEETINGS_DIR, `${now.replace(/[-:]/g, '').replace('T', '-')}-${toSlug(topic)}`);
  mkdirSync(MEETINGS_DIR, { recursive: true });
  try {
    mkdirSync(meetingDir);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    console.error(`エラー: 同じ名前の会議ディレクトリが既にあります: ${meetingDir}`);
    console.error('1秒以上待ってから再実行してください。');
    return 1;
  }
  mkdirSync(join(meetingDir, 'raw'));
  if (!existsSync(join(MEETINGS_DIR, '.gitignore'))) writeFileSync(join(MEETINGS_DIR, '.gitignore'), '*\n', 'utf8');

  // 会議時点の参加者情報を保存
  const meta = {
    topic, started_at: now, mode: '',
    participants: members.map(p => Object.fromEntries(
      ['id', 'name', 'emoji', 'color', 'summary', 'tone', 'scope', 'path'].map(key => [key, p[key] ?? '']),
    )),
    tokens: null, conclusion: '', stances: {}, agreements: [], disagreements: [], open_issues: [], issues: [],
  };
  writeJson(join(meetingDir, 'meta.json'), meta);
  console.log(`会議ディレクトリ: ${meetingDir}`);
  for (const p of meta.participants) console.log(`- ${p.emoji} ${p.name} (id: ${p.id}) 口調: ${p.tone} 定義: ${p.path}`);
  return 0;
}

/** 会議情報とログからHTMLを生成し、meta.jsonの統計も更新する。 */
export function renderMeeting(meetingDir) {
  const metaPath = join(meetingDir, 'meta.json');
  if (!existsSync(metaPath) || !statSync(metaPath).isFile()) {
    console.error(`エラー: ${metaPath} がありません`);
    return 1;
  }
  let meta;
  try {
    meta = JSON.parse(readText(metaPath).replace(/^\uFEFF/u, ''));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    console.error(`エラー: ${metaPath} をJSONとして読み込めません（${error.message}）`);
    return 1;
  }

  // 発言フォルダの欠損を発言ゼロとみなして既存の集計やHTMLを上書きしない
  const rawDir = join(meetingDir, 'raw');
  if (!existsSync(rawDir) || !statSync(rawDir).isDirectory()) {
    console.error(`エラー: 発言フォルダ ${rawDir} がありません`);
    return 1;
  }

  // 表示上も同名の参加者を区別し、会議当時の定義はそのまま保存する
  const members = meta.participants ?? [];
  const participants = new Map();
  for (const p of members) {
    const sameName = members.some(other => other.id !== p.id && other.name === p.name);
    participants.set(p.id, sameName ? { ...p, name: `${p.name}（${p.id}）` } : p);
  }

  const notices = (meta.issues ?? []).map(issue => `記録上の問題: ${issue}`);
  const { messages, notices: loadNotices } = loadMessages(rawDir, participants);
  notices.push(...loadNotices);

  // 発言や結論の欠落を通知し、集計結果を保存
  const spoken = new Set(messages.map(message => message.from));
  for (const p of participants.values()) {
    if (!spoken.has(p.id)) notices.push(`${p.emoji} ${p.name} の発言が記録されていません。`);
  }
  if (!meta.conclusion) notices.push('結論が meta.json に記入されていません。');
  notices.push(...checkStances(meta.stances ?? {}, participants, spoken));
  meta.stats = { participants: participants.size, rounds: messages.length ? Math.max(...messages.map(m => m.round)) : 0, messages: messages.length };
  writeJson(metaPath, meta);
  const reportPath = join(meetingDir, 'report.html');
  writeFileSync(reportPath, buildReport(meta, participants, messages, notices), 'utf8');
  console.log(`会議レポート: ${resolvePath(reportPath)}`);
  console.log(`ブラウザで開くURL: ${pathToFileURL(resolvePath(reportPath)).href}`);
  for (const notice of notices) console.log(`警告: ${notice}`);
  return 0;
}

/** 各ペルソナの立場の記入漏れ・宛先違い・長すぎを確認する。 */
export function checkStances(stances, participants, spoken) {
  if (typeof stances !== 'object' || Array.isArray(stances)) return ['meta.json の stances は「参加者のid: 立場」のオブジェクトで記入してください。'];
  const notices = [];

  // 発言した参加者の記入漏れを確認
  for (const p of participants.values()) {
    if (spoken.has(p.id) && !String(stances[p.id] ?? '').trim()) notices.push(`${p.emoji} ${p.name} の立場が meta.json の stances に記入されていません。`);
  }

  // 参加者以外のidと、目安（2～3行）を大きく外れる立場を確認
  for (const [id, text] of Object.entries(stances)) {
    const participant = participants.get(id);
    if (!participant) {
      notices.push(`meta.json の stances にある ${id} は参加者に含まれていません。`);
      continue;
    }
    const lines = String(text).split('\n').filter(line => line.trim()).length;
    const length = [...String(text).replace(/\s+/gu, ' ').trim()].length;
    if (lines > STANCE_WARN_MAX_LINES || length > STANCE_WARN_MAX_LENGTH) {
      notices.push(`${participant.emoji} ${participant.name} の立場が${lines}行・${length}字あり、目安（2～3行）より長すぎる可能性があります。`);
    }
  }
  return notices;
}

/** 発言を読み込み、返信先を補完してラウンド・時刻・ファイル名順に並べる。 */
export function loadMessages(rawDir, participants) {
  const messages = [];
  const notices = [];
  const files = readdirSync(rawDir).filter(name => name.endsWith('.md')).sort(compareText);
  for (const file of files) {
    const path = join(rawDir, file);
    const [front, body] = parseFrontmatter(readText(path), { blockKeys: ['summary'] });
    if (!front?.from) {
      notices.push(`${file} の形式を解析できないため、表示していません。`);
      continue;
    }

    // 要約の有無、原文に対する長さ、発言者を確認
    let summary = front.summary || '';
    const fallback = !summary;
    const summaryLength = [...summary.replace(/\s+/gu, ' ').trim()].length;
    const bodyLength = [...body.replace(/\s+/gu, ' ').trim()].length;
    const summaryLines = summary.split('\n').filter(line => line.trim()).length;
    if (fallback) {
      summary = shorten(body);
      notices.push(`${file} に要約がないため、原文の先頭を表示しています（口調加工なし）。`);
    } else if (summaryLines > SUMMARY_WARN_MAX_LINES || summaryLength > SUMMARY_WARN_MAX_LENGTH) {
      notices.push(`${file} の要約が${summaryLines}行・${summaryLength}字あり、目安（3～5行）より長すぎる可能性があります。`);
    } else if (bodyLength >= SUMMARY_SHORT_CHECK_MIN_BODY && summaryLines < SUMMARY_WARN_MIN_LINES) {
      notices.push(`${file} の要約が${summaryLines}行で、原文（${bodyLength}字）に比べて内容が欠けている可能性があります。`);
    } else if (bodyLength >= SUMMARY_CHECK_MIN_BODY && summaryLength >= bodyLength * SUMMARY_MAX_RATIO) {
      notices.push(`${file} の要約が原文とほぼ同じ長さで（要約${summaryLength}字／原文${bodyLength}字）、不要な表現が削られていない可能性があります。`);
    } else if (summaryLength >= SUMMARY_COPY_MIN_LENGTH && body.includes(summary)) {
      notices.push(`${file} の要約が原文の抜き出しで、口調の言い換えになっていない可能性があります。`);
    }
    if (front.from !== MODERATOR_ID && !participants.has(front.from)) notices.push(`${file} の発言者 ${front.from} は参加者に含まれていません。`);
    let sentAt = toTimestamp(front.sent_at || '');
    if (sentAt === null) {
      sentAt = statSync(path).mtimeMs / 1000;
      notices.push(`${file} に送信日時（sent_at）がないため、ファイルの更新日時で並べています。`);
    }
    messages.push({ from: front.from, to: front.to || '', round: toInt(front.round), kind: front.kind || '',
      reply_to: front.reply_to || '', summary, fallback, recorded_by: front.recorded_by || '',
      body: body.trim(), sent_at: sentAt, file });
  }

  // 拡張子なしの返信先も受け入れる
  const names = new Set(messages.map(message => message.file));
  for (const message of messages) {
    if (message.reply_to && names.has(`${message.reply_to}.md`)) message.reply_to += '.md';
    if (message.reply_to && !names.has(message.reply_to)) {
      notices.push(`${message.file} の返信先 ${message.reply_to} が見つかりません。`);
    } else if (message.kind === '回答' && !message.reply_to) {
      notices.push(`${message.file} は回答ですが、返信先（reply_to）が記入されていません。`);
    }
  }
  messages.sort((a, b) => a.round - b.round || a.sent_at - b.sent_at || compareText(a.file, b.file));
  return { messages, notices };
}

/** 既存のテンプレートに会議情報と発言を埋め込む。 */
export function buildReport(meta, participants, messages, notices) {
  const chips = [...participants.values()].map(p => `<li class="chip" style="--c:${colorOf(p)}">${esc(p.emoji)} ${esc(p.name)}`
    + (p.summary ? `<small>${esc(p.summary)}</small>` : '') + '</li>').join('');
  const byFile = new Map(messages.map(message => [message.file, message]));
  const parts = [];
  let currentRound = null;
  for (const message of messages) {
    if (message.round !== currentRound) {
      currentRound = message.round;
      parts.push(`<div class="round"><span>${currentRound ? `ラウンド ${currentRound}` : 'ラウンド不明'}</span></div>`);
    }
    parts.push(buildMessage(message, participants, byFile));
  }

  // 通信方式、コスト、記録上の注意を表示
  let mode = new Map([['direct', '直接通信'], ['relay', '司会による中継']]).get(meta.mode) || '通信方式未記入';
  const stats = meta.stats;
  mode += `　／　参加${stats.participants}名・${stats.rounds}ラウンド・発言${stats.messages}件`;
  if (Number.isInteger(meta.tokens) && meta.tokens > 0) mode += `・約${meta.tokens.toLocaleString('en-US')}トークン`;
  const replacements = {
    '{{TITLE}}': esc(meta.topic ?? ''), '{{DATE}}': esc(formatDate(meta.started_at ?? '')), '{{MODE}}': esc(mode),
    '{{PARTICIPANTS}}': chips,
    '{{NOTICES}}': notices.length ? '<section><h2>記録上の注意</h2><div class="card notices">' + buildList(notices) + '</div></section>' : '',
    '{{STANCES}}': buildStances(meta.stances, participants, messages),
    '{{CONCLUSION}}': esc(meta.conclusion ?? '') || '<span class="empty">未記入</span>',
    '{{MESSAGES}}': parts.join('\n') || '<div class="card empty">発言の記録がありません。</div>',
    '{{AGREEMENTS}}': buildList(meta.agreements ?? []), '{{DISAGREEMENTS}}': buildList(meta.disagreements ?? []),
    '{{OPEN_ISSUES}}': buildList(meta.open_issues ?? []),
  };
  let report = readText(TEMPLATE_PATH);
  for (const [key, value] of Object.entries(replacements)) report = report.replaceAll(key, () => value);
  return report;
}

/** 各ペルソナの立場を参加者順に発言と同じ枠で並べ、最後の発言へのリンクを添える。 */
function buildStances(stances, participants, messages) {
  if (typeof stances !== 'object' || stances === null || Array.isArray(stances)) return '';
  const items = [];
  for (const p of participants.values()) {
    const text = String(stances[p.id] ?? '').trim();
    if (!text) continue;

    // 最後の発言（通常は最終意見）へのリンクを構成
    const last = messages.findLast(message => message.from === p.id);
    const linkHtml = last ? `<div class="reply"><a href="#${esc(last.file)}">↪ ${esc(last.kind || '最後の発言')}へ</a></div>` : '';
    items.push(`<div class="msg" style="--c:${colorOf(p)}"><div class="avatar">${esc(p.emoji)}</div><div class="bubble">`
      + `<div class="who"><b>${esc(p.name)}</b></div><div class="text">${renderSummary(text)}</div>${linkHtml}</div></div>`);
  }
  if (!items.length) return '';
  return '<section><h2>各ペルソナの立場</h2><p class="lead">司会が会議全体の発言から、各ペルソナの口調でまとめたものです。</p>\n'
    + items.join('\n') + '</section>';
}

/** 発言者、宛先、返信リンク、要約と原文をHTMLへ変換する。 */
function buildMessage(message, participants, byFile) {
  const [emoji, name] = speakerOf(message.from, participants);
  const sender = participants.get(message.from);
  const cssClass = sender ? 'msg' : 'msg moderator';
  const style = sender ? ` style="--c:${colorOf(sender)}"` : '';
  let target = participants.get(message.to)?.name ?? message.to;
  target = SPECIAL_TARGETS.get(target) ?? target;

  // 返信先と記録の補足を構成
  let replyHtml = '';
  const original = byFile.get(message.reply_to);
  if (original) {
    const [, originalName] = speakerOf(original.from, participants);
    replyHtml = `<div class="reply"><a href="#${esc(original.file)}">↩ ${esc(originalName)}の${esc(original.kind || '発言')}への返信</a></div>`;
  }
  const notes = [];
  if (message.fallback) notes.push('要約なし（原文の先頭を表示）');
  if (message.recorded_by === MODERATOR_ID) notes.push('司会が代理で記録');
  const noteHtml = notes.length ? `<div class="note">${esc(notes.join('／'))}</div>` : '';
  const kindHtml = message.kind ? `<span class="kind">${esc(message.kind)}</span>` : '';
  const targetHtml = target ? ` → ${esc(target)}` : '';
  return `<div class="${cssClass}" id="${esc(message.file)}"${style}><div class="avatar">${esc(emoji)}</div><div class="bubble">`
    + `<div class="who"><b>${esc(name)}</b>${targetHtml}${kindHtml}</div>${replyHtml}`
    + `<div class="text">${renderSummary(message.summary)}</div>${noteHtml}`
    + `<details><summary>原文を表示</summary><pre>${esc(message.body)}</pre></details></div></div>`;
}

/** 発言者IDを画面上の名前と絵文字へ変換する。 */
function speakerOf(id, participants) {
  const participant = participants.get(id);
  return participant ? [participant.emoji, participant.name] : ['🎙️', id === MODERATOR_ID ? '司会' : id];
}

/** 箇条書きの空状態とエスケープを揃える。 */
function buildList(items) {
  return items.length ? '<ul>' + items.map(item => `<li>${esc(item)}</li>`).join('') + '</ul>' : '<span class="empty">なし</span>';
}

/** 指定色、またはIDのコードポイントから決まる識別色を求める。 */
export function colorOf(persona) {
  if (/^#[0-9a-fA-F]{6}$/.test(persona.color ?? '')) return persona.color;
  const hue = [...(persona.id ?? '')].reduce((sum, ch) => sum + ch.codePointAt(0), 0) * 47 % 360;
  return `hsl(${hue}, 55%, 50%)`;
}

/** 議題からOS共通で使える短いディレクトリ名を作る。 */
export function toSlug(topic) {
  let slug = topic.replace(/[<>:"/\\|?*\x00-\x1f]/g, '').trim().replace(/\s+/gu, '-');
  const chars = [...slug];
  if (chars.length > SLUG_MAX_LENGTH) {
    const head = chars.slice(0, SLUG_MAX_LENGTH);
    const positions = head.flatMap((ch, i) => [
      ...(SLUG_CUT_AFTER.includes(ch) ? [i + 1] : []), ...(SLUG_CUT_BEFORE.includes(ch) ? [i] : []),
    ]).filter(position => position >= SLUG_MIN_LENGTH);
    slug = head.slice(0, positions.length ? Math.max(...positions) : head.length).join('');
  }
  return slug.replace(/[.\-、。・]+$/u, '') || 'meeting';
}

/** 要約のMarkdownのうち、段落・箇条書き・番号付きリスト・太字・コードだけをHTMLへ変換する。 */
export function renderSummary(text) {
  const blocks = [];
  let block = null;
  let blank = false;
  for (const line of text.split('\n')) {
    if (!line.trim()) {
      blank = true;
      continue;
    }
    // 空行で段落を分け、同じ種類のリスト項目は空行を挟んでも1つのリストにまとめる
    const item = /^\s*(?:([-*+])|(\d+)[.)])\s+(.*)$/.exec(line);
    if (item) {
      const type = item[1] ? 'ul' : 'ol';
      if (block?.type !== type) blocks.push(block = { type, start: Number(item[2] ?? 1), items: [] });
      block.items.push([item[3]]);
    } else if (block && block.type !== 'p' && !blank && /^\s/.test(line)) {
      // 字下げした行は直前のリスト項目の続きとして扱う
      block.items.at(-1).push(line.trim());
    } else if (block?.type === 'p' && !blank) {
      block.lines.push(line.trim());
    } else {
      blocks.push(block = { type: 'p', lines: [line.trim()] });
    }
    blank = false;
  }
  const inline = lines => lines.map(line => esc(line)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')).join('<br>');
  return blocks.map(b => b.type === 'p' ? `<p>${inline(b.lines)}</p>`
    : `<${b.type}${b.type === 'ol' && b.start !== 1 ? ` start="${b.start}"` : ''}>`
      + b.items.map(lines => `<li>${inline(lines)}</li>`).join('') + `</${b.type}>`).join('');
}

/** 要約がないときは本文の先頭をコードポイント単位で切り出す。 */
export function shorten(text) {
  const flat = text.replace(/\s+/gu, ' ').trim();
  const chars = [...flat];
  return chars.length > FALLBACK_SUMMARY_LENGTH ? chars.slice(0, FALLBACK_SUMMARY_LENGTH).join('') + '…' : flat;
}

/** ISO形式の日付を解析し、表示用の壁時計時刻とUNIX秒を返す。 */
function parseDate(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-?(\d{2})-?(\d{2})(?:.(\d{2})(?::?(\d{2}))?(?::?(\d{2})(?:[.,](\d+))?)?(Z|[+-]\d{2}(?::?\d{2})?(?::?\d{2}(?:[.,]\d+)?)?)?)?$/u.exec(value);
  if (!match) return null;
  const [, year, month, day, hour = '00', minute = '00', second = '00', fraction = '', zone] = match;
  const fields = [year, month, day, hour, minute, second].map(Number);
  if (fields[0] < 1 || fields[1] < 1 || fields[1] > 12 || fields[2] < 1 || fields[2] > 31 || fields[3] > 23 || fields[4] > 59 || fields[5] > 59) return null;
  const wall = new Date(0);
  wall.setUTCFullYear(fields[0], fields[1] - 1, fields[2]);
  wall.setUTCHours(fields[3], fields[4], fields[5], 0);
  if (wall.getUTCMonth() !== fields[1] - 1) return null;
  let timestamp;
  if (zone) {
    // 基本形式のオフセットも時・分・秒に分割
    const offset = zone === 'Z' ? null : /^(\d{2})(?::?(\d{2}))?(?::?(\d{2})(?:[.,](\d+))?)?$/.exec(zone.slice(1));
    if (zone !== 'Z' && !offset) return null;
    const hours = Number(offset?.[1] ?? 0);
    const minutes = Number(offset?.[2] ?? 0);
    const seconds = Number(offset?.[3] ?? 0) + Number(`0.${offset?.[4] ?? 0}`);
    if (hours > 23 || minutes > 59 || seconds >= 60) return null;
    timestamp = wall.getTime() / 1000 - (zone[0] === '-' ? -1 : 1) * (hours * 3600 + minutes * 60 + seconds);
  } else {
    const local = new Date(0);
    local.setFullYear(fields[0], fields[1] - 1, fields[2]);
    local.setHours(fields[3], fields[4], fields[5], 0);
    timestamp = local.getTime() / 1000;
  }
  return { year, month, day, hour, minute, timestamp: timestamp + Number(`0.${fraction || 0}`) };
}

/** タイムゾーンの変換で表示日時を変えず、元の日時を整形する。 */
export function formatDate(value) {
  const date = parseDate(value);
  return date ? `${date.year}年${date.month}月${date.day}日 ${date.hour}:${date.minute}` : value || '日時不明';
}

/** タイムゾーンなしの日時はローカル時刻として解釈する。 */
export function toTimestamp(value) {
  return parseDate(value)?.timestamp ?? null;
}

/** 不正なラウンド番号を0として扱う。 */
function toInt(value) {
  if (typeof value !== 'string' || !/^[+-]?\d(?:_?\d)*$/.test(value.trim())) return 0;
  return Number(value.trim().replaceAll('_', ''));
}

/** HTMLの特殊文字（&<>"'）を本文・属性用にエスケープする。 */
export function esc(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' })[ch]);
}

/** JSONをUTF-8で保存する。 */
function writeJson(path, data) {
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

/** 会議の開始日時を秒単位のローカルISO形式で返す。 */
function localDateTime(date) {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}T`
    + [date.getHours(), date.getMinutes(), date.getSeconds()].map(value => String(value).padStart(2, '0')).join(':');
}

// import時にはCLIを実行しない
if (process.argv[1] && resolvePath(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
