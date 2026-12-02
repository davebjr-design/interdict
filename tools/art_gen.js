#!/usr/bin/env node
// Art generation runner: Claude writes a spec, Gemini's image model (via Meshy) executes it.
//   node tools/art_gen.js design/art_style/specs/<spec>.json [jobName ...]
// Spec: { model, refs: [paths], blocks: { NAME: "text" }, jobs: [{ name, aspect, prompt, refs? }] }
// {NAME} in a prompt is replaced by blocks.NAME. Each job is sent as image-to-image when it has
// reference images (the style anchor), otherwise text-to-image. Results land in design/art_style/<name>_vN.png
// and every run is logged to design/art_style/log.jsonl (task id, credits, prompt).
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const root = path.join(__dirname, '..'), outDir = path.join(root, 'design/art_style');
const env = Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1', NODE_EXTRA_CA_CERTS: process.env.NODE_EXTRA_CA_CERTS || '/root/.ccr/ca-bundle.crt' });
function meshy(args) { return new Promise((res, rej) => { const p = spawn('npm', ['exec', '--yes', '--package=meshy-cli@0.4.0', '--', 'meshy', ...args, '--no-update-check'], { env }); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); p.on('close', c => c ? rej(new Error('meshy ' + args[0] + ' ' + args[1] + ' exit ' + c + '\n' + o.slice(-1500))) : res(o)); }); }
const field = (o, k) => { const m = o.match(new RegExp('"' + k + '"\\s*:\\s*"?([^",\\n}]+)')); return m ? m[1] : null; };
(async () => {
  const specPath = process.argv[2], only = process.argv.slice(3); if (!specPath) { console.error('usage: node tools/art_gen.js <spec.json> [jobName ...]'); process.exit(2); }
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8')), model = spec.model || 'nano-banana-pro', blocks = spec.blocks || {};
  const fill = s => s.replace(/\{([A-Z_]+)\}/g, (m, k) => blocks[k] != null ? blocks[k] : m);
  const jobs = spec.jobs.filter(j => !only.length || only.includes(j.name));
  const subs = [];
  for (const j of jobs) {   // submit all first (async), then wait in parallel
    const refs = (j.refs || spec.refs || []).map(r => path.resolve(root, r)), prompt = fill(j.prompt), kind = refs.length ? 'image-to-image' : 'text-to-image';
    const args = [kind, 'create', '--ai-model', j.model || model, '--prompt', prompt, '--output-schema', 'v1', '--format', 'json', '--async'];
    if (refs.length) args.push('--reference-image-urls', refs.join(',')); if (j.aspect) args.push('--aspect-ratio', j.aspect); if (j.pose) args.push('--pose-mode', j.pose);
    const o = await meshy(args), id = field(o, 'task_id'); if (!id) throw new Error('no task id for ' + j.name + '\n' + o.slice(-800));
    console.log('submitted', j.name, kind, id); subs.push({ j, id, kind, prompt });
  }
  const done = await Promise.all(subs.map(async s => {
    const w = await meshy([s.kind, 'wait', s.id, '--output-schema', 'v1', '--format', 'json', '--timeout', '600']), st = field(w, 'status'), cr = +field(w, 'consumed_credits') || null;
    if (st !== 'SUCCEEDED') return { name: s.j.name, id: s.id, status: st };
    let v = 1, out; do { out = path.join(outDir, s.j.name + '_v' + v + '.png'); v++; } while (fs.existsSync(out));
    await meshy(['download', '--resource', s.kind, '--task-id', s.id, '--asset', 'image.0', '--output', out]);
    fs.appendFileSync(path.join(outDir, 'log.jsonl'), JSON.stringify({ t: new Date().toISOString(), name: s.j.name, task: s.id, kind: s.kind, model: s.j.model || model, credits: cr, file: path.relative(root, out), prompt: s.prompt }) + '\n');
    return { name: s.j.name, id: s.id, status: st, credits: cr, file: path.relative(root, out) };
  }));
  for (const d of done) console.log(JSON.stringify(d));
  console.log('credits used:', done.reduce((a, d) => a + (d.credits || 0), 0));
})().catch(e => { console.error(e.message); process.exit(1); });
