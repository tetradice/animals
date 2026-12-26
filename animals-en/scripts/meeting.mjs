/** Initialize meeting directories and render HTML from existing logs. */
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { DATA_SUBDIR, SKILL_DIR, compareText, findByName, loadPersonas, parseFrontmatter, readText, resolvePath } from './personas.mjs';

/** Locations of meeting logs and the HTML template. */
const MEETINGS_DIR = join(homedir(), DATA_SUBDIR, 'meetings');
const TEMPLATE_PATH = join(SKILL_DIR, 'assets', 'meeting-template.html');
/** Moderator ID and special recipients. */
const MODERATOR_ID = 'moderator';
const SPECIAL_TARGETS = new Map([['all', 'Everyone'], [MODERATOR_ID, 'Moderator']]);
/** Length limits for summaries and topic slugs. */
const FALLBACK_SUMMARY_LENGTH = 120;
const SUMMARY_COPY_MIN_LENGTH = 20;
/** Line and character counts far outside the summary guide (3 to 5 lines of about 25 words each). */
const SUMMARY_WARN_MAX_LINES = 7;
const SUMMARY_WARN_MAX_LENGTH = 1000;
const SUMMARY_WARN_MIN_LINES = 3;
const SUMMARY_SHORT_CHECK_MIN_BODY = 1500;
/** Minimum original length and ratio for detecting a summary nearly as long as its original. */
const SUMMARY_CHECK_MIN_BODY = 200;
const SUMMARY_MAX_RATIO = 0.8;
/** Line and character counts far outside the stance guide (2 to 3 lines). */
const STANCE_WARN_MAX_LINES = 4;
const STANCE_WARN_MAX_LENGTH = 500;
const SLUG_MAX_LENGTH = 30;
const SLUG_MIN_LENGTH = 10;
/** Boundary characters used when shortening topic slugs. */
const SLUG_CUT_AFTER = '、。，．！？）」』】-';
const SLUG_CUT_BEFORE = '（「『【';

/** Parse arguments and create a meeting or render a report. */
export function main(args = process.argv.slice(2)) {
  let parsed;
  try {
    // Restrict options to those supported by the subcommand
    const command = args[0];
    if (!['init', 'render'].includes(command)) {
      if (['--help', '-h'].includes(command)) {
        console.log('Usage: node meeting.mjs init <topic> --participants <name or id:ID,...> [--project-dir <root>]\n        node meeting.mjs render <meeting-directory>');
        return 0;
      }
      throw new Error('Specify the init or render subcommand');
    }
    parsed = parseArgs({ args: args.slice(1), allowPositionals: true, options: {
      ...(command === 'init' ? { participants: { type: 'string' }, 'project-dir': { type: 'string', default: '.' } } : {}),
      help: { type: 'boolean', short: 'h' },
    } });
    if (parsed.values.help) return main(['--help']);
    if (parsed.positionals.length !== 1) throw new Error('Specify one topic or meeting directory');
    if (command === 'init' && parsed.values.participants === undefined) throw new Error('Specify --participants');
  } catch (error) {
    console.error(`Error: ${error.message}`);
    return 2;
  }

  // Distinguish runtime failures from successful completion
  try {
    if (args[0] === 'init') {
      const names = parsed.values.participants.split(/[,、，]/).map(name => name.trim()).filter(Boolean);
      return initMeeting(parsed.positionals[0], names, parsed.values['project-dir']);
    }
    return renderMeeting(parsed.positionals[0]);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    return 1;
  }
}

/** Validate participants and create a meeting directory under the home directory. */
export function initMeeting(topic, names, projectDir) {
  const { personas, warnings } = loadPersonas(projectDir);
  for (const warning of warnings) console.error(`Warning: ${warning}`);

  // Accept IDs so personas with the same display name can participate together.
  const members = names.map(name => name.startsWith('id:') ? personas.get(name.slice(3)) : findByName(personas, name));
  const missing = names.filter((name, index) => !members[index]);
  if (missing.length) {
    console.error(`Error: personas not found: ${missing.join(', ')}`);
    console.error(`Registered personas: ${[...personas.values()].map(p => `${p.name} (id:${p.id})`).join(', ') || '(none)'}`);
    return 1;
  }
  if (!names.length) {
    console.error('Error: no participants specified');
    return 1;
  }

  // Reject duplicate speaker IDs before creating any directories.
  if (new Set(members.map(p => p.id)).size !== members.length) {
    console.error('Error: duplicate participant. Use id:ID to distinguish personas with the same name.');
    return 1;
  }

  // Use local time to seconds and never overwrite existing logs
  const now = localDateTime(new Date());
  const meetingDir = join(MEETINGS_DIR, `${now.replace(/[-:]/g, '').replace('T', '-')}-${toSlug(topic)}`);
  mkdirSync(MEETINGS_DIR, { recursive: true });
  try {
    mkdirSync(meetingDir);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    console.error(`Error: a meeting directory with this name already exists: ${meetingDir}`);
    console.error('Wait at least one second before retrying.');
    return 1;
  }
  mkdirSync(join(meetingDir, 'raw'));
  if (!existsSync(join(MEETINGS_DIR, '.gitignore'))) writeFileSync(join(MEETINGS_DIR, '.gitignore'), '*\n', 'utf8');

  // Save participant details as they were at the time of the meeting
  const meta = {
    topic, started_at: now, mode: '',
    participants: members.map(p => Object.fromEntries(
      ['id', 'name', 'emoji', 'color', 'summary', 'tone', 'scope', 'path'].map(key => [key, p[key] ?? '']),
    )),
    tokens: null, conclusion: '', stances: {}, agreements: [], disagreements: [], open_issues: [], issues: [],
  };
  writeJson(join(meetingDir, 'meta.json'), meta);
  console.log(`Meeting directory: ${meetingDir}`);
  for (const p of meta.participants) console.log(`- ${p.emoji} ${p.name} (id: ${p.id}) Tone: ${p.tone} Definition: ${p.path}`);
  return 0;
}

/** Render HTML from metadata and logs, updating meta.json statistics. */
export function renderMeeting(meetingDir) {
  const metaPath = join(meetingDir, 'meta.json');
  if (!existsSync(metaPath) || !statSync(metaPath).isFile()) {
    console.error(`Error: ${metaPath} does not exist`);
    return 1;
  }
  let meta;
  try {
    meta = JSON.parse(readText(metaPath).replace(/^\uFEFF/u, ''));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    console.error(`Error: cannot read ${metaPath} as JSON (${error.message})`);
    return 1;
  }

  // A missing log directory must never overwrite existing statistics or HTML with an empty meeting.
  const rawDir = join(meetingDir, 'raw');
  if (!existsSync(rawDir) || !statSync(rawDir).isDirectory()) {
    console.error(`Error: ${rawDir} is missing or is not a directory`);
    return 1;
  }

  // Disambiguate display names without modifying the saved participant definitions.
  const members = meta.participants ?? [];
  const participants = new Map();
  for (const p of members) {
    const sameName = members.some(other => other.id !== p.id && other.name === p.name);
    participants.set(p.id, sameName ? { ...p, name: `${p.name} (${p.id})` } : p);
  }

  const notices = (meta.issues ?? []).map(issue => `Recording issue: ${issue}`);
  const { messages, notices: loadNotices } = loadMessages(rawDir, participants);
  notices.push(...loadNotices);

  // Report missing messages or conclusion and save statistics
  const spoken = new Set(messages.map(message => message.from));
  for (const p of participants.values()) {
    if (!spoken.has(p.id)) notices.push(`No messages recorded for ${p.emoji} ${p.name}.`);
  }
  if (!meta.conclusion) notices.push('No conclusion entered in meta.json.');
  notices.push(...checkStances(meta.stances ?? {}, participants, spoken));
  meta.stats = { participants: participants.size, rounds: messages.length ? Math.max(...messages.map(m => m.round)) : 0, messages: messages.length };
  writeJson(metaPath, meta);
  const reportPath = join(meetingDir, 'report.html');
  writeFileSync(reportPath, buildReport(meta, participants, messages, notices), 'utf8');
  console.log(`Meeting report: ${resolvePath(reportPath)}`);
  console.log(`URL to open in a browser: ${pathToFileURL(resolvePath(reportPath)).href}`);
  for (const notice of notices) console.log(`Warning: ${notice}`);
  return 0;
}

/** Check stances for missing entries, unknown IDs, and excessive length. */
export function checkStances(stances, participants, spoken) {
  if (typeof stances !== 'object' || Array.isArray(stances)) return ['meta.json stances must be an object mapping participant IDs to stances.'];
  const notices = [];

  // Check participants who spoke but have no stance
  for (const p of participants.values()) {
    if (spoken.has(p.id) && !String(stances[p.id] ?? '').trim()) notices.push(`No stance entered for ${p.emoji} ${p.name} in meta.json stances.`);
  }

  // Check unknown IDs and stances far outside the 2-3 line guide
  for (const [id, text] of Object.entries(stances)) {
    const participant = participants.get(id);
    if (!participant) {
      notices.push(`meta.json stances contains ${id}, who is not a participant.`);
      continue;
    }
    const lines = String(text).split('\n').filter(line => line.trim()).length;
    const length = [...String(text).replace(/\s+/gu, ' ').trim()].length;
    if (lines > STANCE_WARN_MAX_LINES || length > STANCE_WARN_MAX_LENGTH) {
      notices.push(`Stance for ${participant.emoji} ${participant.name} has ${lines} lines and ${length} characters, which may be too long for the 2-3 line guide.`);
    }
  }
  return notices;
}

/** Load messages, complete reply filenames, and sort by round, time, and filename. */
export function loadMessages(rawDir, participants) {
  const messages = [];
  const notices = [];
  const files = readdirSync(rawDir).filter(name => name.endsWith('.md')).sort(compareText);
  for (const file of files) {
    const path = join(rawDir, file);
    const [front, body] = parseFrontmatter(readText(path), { blockKeys: ['summary'] });
    if (!front?.from) {
      notices.push(`${file}: could not parse the format; omitted from display.`);
      continue;
    }

    // Check summary presence, length against the guide and the original, and speaker
    let summary = front.summary || '';
    const fallback = !summary;
    const summaryLength = [...summary.replace(/\s+/gu, ' ').trim()].length;
    const bodyLength = [...body.replace(/\s+/gu, ' ').trim()].length;
    const summaryLines = summary.split('\n').filter(line => line.trim()).length;
    if (fallback) {
      summary = shorten(body);
      notices.push(`${file}: no summary; showing the start of the original without tone adjustment.`);
    } else if (summaryLines > SUMMARY_WARN_MAX_LINES || summaryLength > SUMMARY_WARN_MAX_LENGTH) {
      notices.push(`${file}: summary has ${summaryLines} lines and ${summaryLength} characters, which may be too long for the 3-5 line guide.`);
    } else if (bodyLength >= SUMMARY_SHORT_CHECK_MIN_BODY && summaryLines < SUMMARY_WARN_MIN_LINES) {
      notices.push(`${file}: summary has only ${summaryLines} lines for a ${bodyLength}-character original and may be missing content.`);
    } else if (bodyLength >= SUMMARY_CHECK_MIN_BODY && summaryLength >= bodyLength * SUMMARY_MAX_RATIO) {
      notices.push(`${file}: summary is nearly as long as the original (${summaryLength} of ${bodyLength} characters) and may not cut unneeded wording.`);
    } else if (summaryLength >= SUMMARY_COPY_MIN_LENGTH && body.includes(summary)) {
      notices.push(`${file}: summary may be copied from the original rather than paraphrased in the persona tone.`);
    }
    if (front.from !== MODERATOR_ID && !participants.has(front.from)) notices.push(`${file}: speaker ${front.from} is not a participant.`);
    let sentAt = toTimestamp(front.sent_at || '');
    if (sentAt === null) {
      sentAt = statSync(path).mtimeMs / 1000;
      notices.push(`${file}: missing sent_at; sorting by file modification time.`);
    }
    messages.push({ from: front.from, to: front.to || '', round: toInt(front.round), kind: front.kind || '',
      reply_to: front.reply_to || '', summary, fallback, recorded_by: front.recorded_by || '',
      body: body.trim(), sent_at: sentAt, file });
  }

  // Accept reply filenames without extensions
  const names = new Set(messages.map(message => message.file));
  for (const message of messages) {
    if (message.reply_to && names.has(`${message.reply_to}.md`)) message.reply_to += '.md';
    if (message.reply_to && !names.has(message.reply_to)) {
      notices.push(`${message.file}: reply target ${message.reply_to} not found.`);
    } else if (message.kind === 'answer' && !message.reply_to) {
      notices.push(`${message.file}: answer has no reply_to.`);
    }
  }
  messages.sort((a, b) => a.round - b.round || a.sent_at - b.sent_at || compareText(a.file, b.file));
  return { messages, notices };
}

/** Fill the template with meeting metadata and messages. */
export function buildReport(meta, participants, messages, notices) {
  const chips = [...participants.values()].map(p => `<li class="chip" style="--c:${colorOf(p)}">${esc(p.emoji)} ${esc(p.name)}`
    + (p.summary ? `<small>${esc(p.summary)}</small>` : '') + '</li>').join('');
  const byFile = new Map(messages.map(message => [message.file, message]));
  const parts = [];
  let currentRound = null;
  for (const message of messages) {
    if (message.round !== currentRound) {
      currentRound = message.round;
      parts.push(`<div class="round"><span>${currentRound ? `Round ${currentRound}` : 'Unknown round'}</span></div>`);
    }
    parts.push(buildMessage(message, participants, byFile));
  }

  // Display communication mode, usage, and recording notices
  let mode = new Map([['direct', 'Direct communication'], ['relay', 'Moderator relay']]).get(meta.mode) || 'Communication mode not specified';
  const stats = meta.stats;
  mode += ` / ${stats.participants} participants, ${stats.rounds} rounds, ${stats.messages} messages`;
  if (Number.isInteger(meta.tokens) && meta.tokens > 0) mode += `, approximately ${meta.tokens.toLocaleString('en-US')} tokens`;
  const replacements = {
    '{{TITLE}}': esc(meta.topic ?? ''), '{{DATE}}': esc(formatDate(meta.started_at ?? '')), '{{MODE}}': esc(mode),
    '{{PARTICIPANTS}}': chips,
    '{{NOTICES}}': notices.length ? '<section><h2>Recording notices</h2><div class="card notices">' + buildList(notices) + '</div></section>' : '',
    '{{STANCES}}': buildStances(meta.stances, participants, messages),
    '{{CONCLUSION}}': esc(meta.conclusion ?? '') || '<span class="empty">Not entered</span>',
    '{{MESSAGES}}': parts.join('\n') || '<div class="card empty">No messages recorded.</div>',
    '{{AGREEMENTS}}': buildList(meta.agreements ?? []), '{{DISAGREEMENTS}}': buildList(meta.disagreements ?? []),
    '{{OPEN_ISSUES}}': buildList(meta.open_issues ?? []),
  };
  let report = readText(TEMPLATE_PATH);
  for (const [key, value] of Object.entries(replacements)) report = report.replaceAll(key, () => value);
  return report;
}

/** List each persona's stance in participant order using the message frame, with a link to their last message. */
function buildStances(stances, participants, messages) {
  if (typeof stances !== 'object' || stances === null || Array.isArray(stances)) return '';
  const items = [];
  for (const p of participants.values()) {
    const text = String(stances[p.id] ?? '').trim();
    if (!text) continue;

    // Link to the last message, usually the final opinion
    const last = messages.findLast(message => message.from === p.id);
    const linkHtml = last ? `<div class="reply"><a href="#${esc(last.file)}">↪ Go to ${esc(last.kind || 'last message')}</a></div>` : '';
    items.push(`<div class="msg" style="--c:${colorOf(p)}"><div class="avatar">${esc(p.emoji)}</div><div class="bubble">`
      + `<div class="who"><b>${esc(p.name)}</b></div><div class="text">${renderSummary(text)}</div>${linkHtml}</div></div>`);
  }
  if (!items.length) return '';
  return '<section><h2>Each persona\'s stance</h2><p class="lead">Summarized by the moderator from the whole meeting, in each persona\'s tone.</p>\n'
    + items.join('\n') + '</section>';
}

/** Render speaker, recipient, reply link, summary, and original message as HTML. */
function buildMessage(message, participants, byFile) {
  const [emoji, name] = speakerOf(message.from, participants);
  const sender = participants.get(message.from);
  const cssClass = sender ? 'msg' : 'msg moderator';
  const style = sender ? ` style="--c:${colorOf(sender)}"` : '';
  let target = participants.get(message.to)?.name ?? message.to;
  target = SPECIAL_TARGETS.get(target) ?? target;

  // Build reply links and recording notes
  let replyHtml = '';
  const original = byFile.get(message.reply_to);
  if (original) {
    const [, originalName] = speakerOf(original.from, participants);
    replyHtml = `<div class="reply"><a href="#${esc(original.file)}">↩ Reply to ${esc(originalName)}: ${esc(original.kind || "message")}</a></div>`;
  }
  const notes = [];
  if (message.fallback) notes.push('No summary (showing the start of the original)');
  if (message.recorded_by === MODERATOR_ID) notes.push('Recorded by the moderator on behalf of the sender');
  const noteHtml = notes.length ? `<div class="note">${esc(notes.join('／'))}</div>` : '';
  const kindHtml = message.kind ? `<span class="kind">${esc(message.kind)}</span>` : '';
  const targetHtml = target ? ` → ${esc(target)}` : '';
  return `<div class="${cssClass}" id="${esc(message.file)}"${style}><div class="avatar">${esc(emoji)}</div><div class="bubble">`
    + `<div class="who"><b>${esc(name)}</b>${targetHtml}${kindHtml}</div>${replyHtml}`
    + `<div class="text">${renderSummary(message.summary)}</div>${noteHtml}`
    + `<details><summary>Show original</summary><pre>${esc(message.body)}</pre></details></div></div>`;
}

/** Resolve speaker IDs to display names and emoji. */
function speakerOf(id, participants) {
  const participant = participants.get(id);
  return participant ? [participant.emoji, participant.name] : ['🎙️', id === MODERATOR_ID ? 'Moderator' : id];
}

/** Render escaped lists with a consistent empty state. */
function buildList(items) {
  return items.length ? '<ul>' + items.map(item => `<li>${esc(item)}</li>`).join('') + '</ul>' : '<span class="empty">None</span>';
}

/** Use the specified color or derive one from the ID code points. */
export function colorOf(persona) {
  if (/^#[0-9a-fA-F]{6}$/.test(persona.color ?? '')) return persona.color;
  const hue = [...(persona.id ?? '')].reduce((sum, ch) => sum + ch.codePointAt(0), 0) * 47 % 360;
  return `hsl(${hue}, 55%, 50%)`;
}

/** Build a short cross-platform directory name from the topic. */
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

/** Convert the Markdown subset used in summaries (paragraphs, bullet and numbered lists, bold, code) to HTML. */
export function renderSummary(text) {
  const blocks = [];
  let block = null;
  let blank = false;
  for (const line of text.split('\n')) {
    if (!line.trim()) {
      blank = true;
      continue;
    }
    // Blank lines separate paragraphs; items of the same list type stay in one list across blank lines
    const item = /^\s*(?:([-*+])|(\d+)[.)])\s+(.*)$/.exec(line);
    if (item) {
      const type = item[1] ? 'ul' : 'ol';
      if (block?.type !== type) blocks.push(block = { type, start: Number(item[2] ?? 1), items: [] });
      block.items.push([item[3]]);
    } else if (block && block.type !== 'p' && !blank && /^\s/.test(line)) {
      // Indented lines continue the previous list item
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

/** Use the start of the body, counted in code points, when a summary is missing. */
export function shorten(text) {
  const flat = text.replace(/\s+/gu, ' ').trim();
  const chars = [...flat];
  return chars.length > FALLBACK_SUMMARY_LENGTH ? chars.slice(0, FALLBACK_SUMMARY_LENGTH).join('') + '…' : flat;
}

/** Parse ISO dates into display wall-clock fields and Unix seconds. */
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
    // Split basic-format offsets into hours, minutes, and seconds too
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

/** Format the original wall-clock time without timezone conversion. */
export function formatDate(value) {
  const date = parseDate(value);
  return date ? `${date.year}-${date.month}-${date.day} ${date.hour}:${date.minute}` : value || 'Unknown date';
}

/** Interpret dates without timezones as local time. */
export function toTimestamp(value) {
  return parseDate(value)?.timestamp ?? null;
}

/** Treat invalid round numbers as zero. */
function toInt(value) {
  if (typeof value !== 'string' || !/^[+-]?\d(?:_?\d)*$/.test(value.trim())) return 0;
  return Number(value.trim().replaceAll('_', ''));
}

/** Escape HTML special characters in text and attributes. */
export function esc(value) {
  return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' })[ch]);
}

/** Save JSON as UTF-8. */
function writeJson(path, data) {
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

/** Return local ISO meeting start time to seconds. */
function localDateTime(date) {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}T`
    + [date.getHours(), date.getMinutes(), date.getSeconds()].map(value => String(value).padStart(2, '0')).join(':');
}

// Do not run the CLI when imported
if (process.argv[1] && resolvePath(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
