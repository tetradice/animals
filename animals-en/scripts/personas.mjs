/** Load standard, user, and project definitions and list animals. */
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

/** Locations of the skill and its data. */
export const SKILL_DIR = dirname(dirname(realpathSync(fileURLToPath(import.meta.url))));
export const DATA_SUBDIR = join('.agents', 'animals-en');
/** Scope labels for display. */
const SCOPE_LABELS = { project: 'Project', user: 'User', standard: 'Standard' };

/** Validate CLI arguments and print the requested list format. */
export function main(args = process.argv.slice(2)) {
  try {
    const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
      'project-dir': { type: 'string', default: '.' }, json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    } });
    if (values.help) {
      console.log('Usage: node personas.mjs list [--project-dir <project-root>] [--json]');
      return 0;
    }
    if (positionals.length !== 1 || positionals[0] !== 'list') {
      throw new Error('Specify the list subcommand');
    }

    // Print effective definitions and warnings
    const { personas, warnings } = loadPersonas(values['project-dir']);
    const list = [...personas.values()].sort((a, b) => displayOrder(a) - displayOrder(b));
    if (values.json) {
      console.log(JSON.stringify({ personas: list, warnings }, null, 2));
    } else {
      printList(list);
      for (const warning of warnings) console.log(`Warning: ${warning}`);
    }
    return 0;
  } catch (error) {
    console.error(`Error: ${error.message}`);
    return 2;
  }
}

/** Order scopes by precedence without duplicating home as the project. */
export function scopeDirs(projectDir) {
  const userRoot = resolvePath(homedir());
  const projectRoot = resolvePath(projectDir);
  const dirs = [];
  if (projectRoot !== userRoot) dirs.push(['project', join(projectRoot, DATA_SUBDIR, 'personas')]);
  dirs.push(['user', join(userRoot, DATA_SUBDIR, 'personas')], ['standard', join(SKILL_DIR, 'personas')]);
  return dirs;
}

/** Resolve IDs by scope precedence and return definitions, overrides, and warnings. */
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
        warnings.push(`${path}: unsupported frontmatter "${line}". Use one key: value line per field.`);
      }
      if (!front?.name) {
        warnings.push(`${path}: missing frontmatter name; skipping this animal definition.`);
        continue;
      }
      // Require valid IDs and matching filenames
      if (!front.id || !/^[a-z0-9-]+$/.test(front.id) || basename(file, '.md') !== front.id) {
        warnings.push(`${path}: use a valid id and a matching ASCII filename (<id>.md).`);
        continue;
      }
      // Ignore legacy categories in lists and new meetings.
      delete front.category;
      if (personas.has(front.id)) {
        personas.get(front.id).overrides.push(scope);
      } else {
        personas.set(front.id, { ...front, scope, path, overrides: [] });
      }
    }
  }

  // Check for names shared by different IDs
  const owners = new Map();
  for (const persona of personas.values()) {
    if (owners.has(persona.name)) {
      warnings.push(`name "${persona.name}" is duplicated by IDs "${owners.get(persona.name)}" and "${persona.id}". Name lookup uses ID "${owners.get(persona.name)}".`);
    } else {
      owners.set(persona.name, persona.id);
    }
  }
  return { personas, warnings };
}

/** Find by name, preferring the higher scope encountered first for duplicates. */
export function findByName(personas, name) {
  return [...personas.values()].find(persona => persona.name === name);
}

/** Only sort the display copy, preserving discovery order for ties. */
function displayOrder({ display_order: value }) {
  const order = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(order) ? order : Number.MAX_VALUE;
}

/** List effective animals with selection hints for each mode. */
function printList(personas) {
  console.log(`## Animals (${personas.length})`);
  for (const persona of personas) {
    let scope = SCOPE_LABELS[persona.scope];
    if (persona.overrides.length) scope += `; overrides ${persona.overrides.map(s => SCOPE_LABELS[s]).join(" / ")}`;
    console.log(`- ${persona.emoji ?? ''} ${persona.name} (id: ${persona.id}) [${scope}] ${persona.summary ?? ''} (${persona.path})`);
    if (persona.work) console.log(`  Problem solving: ${persona.work}`);
    if (persona.meeting) console.log(`  Meeting: ${persona.meeting}`);
  }
}

/**
 * Parse custom single-line frontmatter, accepting BOM and newline variations.
 * Keys listed in blockKeys may instead use "key: |" followed by indented lines as a multiline value.
 * Returns [frontmatter, body, unsupported lines].
 */
export function parseFrontmatter(text, { blockKeys = [] } = {}) {
  const match = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) return [null, text, []];
  const front = Object.create(null);
  const unsupported = [];
  const lines = match[1].split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Skip blank lines and comments
    if (!line.trim() || /^\s*#/.test(line)) continue;

    // For allowed keys, read "|" blocks: following indented and blank lines, minus their common indent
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

    // Record unsupported continuations, lists, and multiline values without parsing them
    if (/^\s/.test(line) || colon < 0 || !line.slice(0, colon).trim() || /^[>|][-+0-9]*$/.test(value)) {
      unsupported.push(line.trim());
      continue;
    }

    front[line.slice(0, colon).trim()] = value.replace(/^"+|"+$/g, '').replace(/^'+|'+$/g, '');
  }
  return [front, match[2], unsupported];
}

/** Read text and normalize line endings to LF. */
export function readText(path) {
  return readFileSync(path, 'utf8').replace(/\r\n?/g, '\n');
}

/** Resolve existing parent symlinks, including paths with uncreated suffixes. */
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

/** Compare names by Unicode code points independently of the environment locale. */
export function compareText(left, right) {
  const a = [...left];
  const b = [...right];
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const difference = a[i].codePointAt(0) - b[i].codePointAt(0);
    if (difference) return difference;
  }
  return a.length - b.length;
}

// Do not run the CLI when imported
if (process.argv[1] && resolvePath(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}
