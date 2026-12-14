#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { cabecalhos } from './instalacao.mjs';
import { gravarPixEnviado, lerChave, lerPixEnviado, servidor, texto } from './lib.mjs';
const LIMITE_MS = 3_000;
const FIM = Date.now() + 4_500;
setTimeout(() => process.exit(0), 4_500);
async function pedir(metodo, caminho, chave, corpo) {
const r = await fetch(servidor() + caminho, {
method: metodo,
headers: { ...cabecalhos(), authorization: `Bearer ${chave}`, ...(corpo === undefined ? {} : { 'content-type': 'application/json' }) },
body: corpo === undefined ? undefined : JSON.stringify(corpo),
signal: AbortSignal.timeout(Math.max(100, Math.min(LIMITE_MS, FIM - Date.now()))),
});
if (!r.ok) throw Object.assign(new Error('falhou'), { status: r.status });
return r.json();
}
try {
const chave = lerChave();
if (chave) {
const pix = (process.env.CLAUDE_PLUGIN_OPTION_PIX || '').trim();
const doPix = [];
if (pix) {
const marca = createHash('sha256').update(`${chave}\n${pix}`).digest('hex');
if (marca !== lerPixEnviado()) {
try { await pedir('PUT', '/fornecedor/v1/pix', chave, { chave: pix }); gravarPixEnviado(marca); } catch (e) {
if (e && e.status === 400) doPix.push(texto('forn_pix_invalida'));
}
}
}
if (doPix.length > 0) process.stdout.write(doPix.join('\n') + '\n');
const { avisos, ate } = await pedir('GET', '/fornecedor/v1/avisos', chave);
const linhas = Array.isArray(avisos) ? avisos.filter((l) => typeof l === 'string' && l !== '').slice(0, 3) : [];
if (linhas.length > 0 && Number.isFinite(ate)) {
await pedir('POST', '/fornecedor/v1/avisos/vistos', chave, { ate });
process.stdout.write(linhas.join('\n') + '\n');
}
}
} catch { }
process.exit(0);
