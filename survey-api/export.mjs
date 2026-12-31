// Downloads everything that was collected, as CSV files.
//
//   npm run export -- --out ~/survey-export            real data
//   npm run export -- --out ~/survey-export --ips      also the IP addresses, to check for spam
//   npm run export -- --out /tmp/x --local             data from `npm run dev`
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const cell = v => v === null ? '' : /[",\r\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v);
const csv = (columns, rows) => [columns, ...rows.map(r => columns.map(c => r[c]))].map(r => r.map(cell).join(',')).join('\n') + '\n';

export function toCsv(sql, { ips = false } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(sql);
  const table = (columns, query) => csv(columns, db.prepare(query).all());
  const files = {
    'responses.csv': table(['id', 'version', 'started_at', 'updated_at', 'finished_at', 'same_ip'],
      `SELECT id, version, started_at, updated_at, finished_at, coalesce(same_ip,
         (SELECT count(DISTINCT b.response_id) FROM ips a JOIN ips b ON a.ip = b.ip WHERE a.response_id = r.id)) AS same_ip
       FROM responses r ORDER BY started_at, id`),
    'answers.csv': table(['response_id', 'question', 'value', 'answered_at'],
      'SELECT * FROM answers ORDER BY response_id, answered_at, question'),
    'emails.csv': table(['email'], 'SELECT email FROM emails ORDER BY email'),
  };
  if (ips) files['ips.csv'] = table(['response_id', 'ip'], 'SELECT * FROM ips ORDER BY ip, response_id');
  db.close();
  return files;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--out');
  if (at < 0 || !args[at + 1]) { console.error('Say where to write: --out <folder>'); process.exit(1); }
  const out = resolve(args[at + 1].replace(/^~(?=\/|$)/, homedir()));
  // This repository is public. Collected data must never be written inside it.
  if (!relative(dirname(here), out).startsWith('..')) { console.error('Choose a folder outside this repository.'); process.exit(1); }

  const tmp = mkdtempSync(join(tmpdir(), 'survey-'));
  try {
    const dump = join(tmp, 'dump.sql');
    execFileSync('npx', ['wrangler', 'd1', 'export', 'survey', args.includes('--local') ? '--local' : '--remote', '--output', dump],
      { cwd: here, stdio: ['ignore', 'ignore', 'inherit'] });
    const files = toCsv(readFileSync(dump, 'utf8'), { ips: args.includes('--ips') });
    mkdirSync(out, { recursive: true, mode: 0o700 });
    for (const [name, text] of Object.entries(files)) {
      writeFileSync(join(out, name), text, { mode: 0o600 });
      console.log(`${join(out, name)}`);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
