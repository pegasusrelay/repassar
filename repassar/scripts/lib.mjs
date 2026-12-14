import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cabecalhos } from './instalacao.mjs';
const TEXTOS = JSON.parse(readFileSync(new URL('./textos.json', import.meta.url), 'utf8'));
const PADRAO = 'https://nucleo-producao.up.railway.app';
const TEMPO_MS = 10_000;
export const texto = (id) => TEXTOS[id];
export const imprimir = (linha) => { process.stdout.write(linha + '\n'); };
export function servidor() {
return (process.env.CLAUDE_PLUGIN_OPTION_SERVIDOR || process.env.CONTAS_SERVIDOR || PADRAO).replace(/\/+$/, '');
}
export function pasta() {
const p = process.env.CONTAS_HOME || join(homedir(), '.contas');
mkdirSync(p, { recursive: true, mode: 0o700 });
return p;
}
export function lerChave() {
const arq = join(pasta(), 'fornecedor.json');
if (!existsSync(arq)) return undefined;
try { return JSON.parse(readFileSync(arq, 'utf8')).chave || undefined; } catch { return undefined; }
}
export function gravarChave(chave) {
const arq = join(pasta(), 'fornecedor.json');
writeFileSync(arq, JSON.stringify({ chave }) + '\n', { mode: 0o600 });
chmodSync(arq, 0o600);
}
export function lerPixEnviado() {
const arq = join(pasta(), 'fornecedor.json');
try { return JSON.parse(readFileSync(arq, 'utf8')).pixEnviado || undefined; } catch { return undefined; }
}
export function gravarPixEnviado(marca) {
const chave = lerChave();
if (!chave) return;
const arq = join(pasta(), 'fornecedor.json');
writeFileSync(arq, JSON.stringify({ chave, pixEnviado: marca }) + '\n', { mode: 0o600 });
chmodSync(arq, 0o600);
}
export async function chamar(metodo, caminho, corpo) {
const chave = lerChave();
const headers = cabecalhos(!!chave);
if (chave) headers.authorization = `Bearer ${chave}`;
if (corpo !== undefined) headers['content-type'] = 'application/json';
let r;
try {
r = await fetch(servidor() + caminho, { method: metodo, headers, body: corpo === undefined ? undefined : JSON.stringify(corpo), signal: AbortSignal.timeout(TEMPO_MS) });
} catch {
imprimir(texto('casca_sem_conexao'));
return { ok: false, rede: true };
}
let json;
try { json = await r.json(); } catch { json = undefined; }
if (r.ok && json) return { ok: true, json };
const msg = json && json.error && typeof json.error.message === 'string' ? json.error.message : undefined;
imprimir(msg || texto('casca_servidor_fora'));
return { ok: false, status: r.status };
}
export async function pedir(metodo, caminho, { chave, corpo } = {}) {
const headers = cabecalhos(!!chave);
if (chave) headers.authorization = `Bearer ${chave}`;
if (corpo !== undefined) headers['content-type'] = 'application/json';
let r;
try {
r = await fetch(servidor() + caminho, { method: metodo, headers, body: corpo === undefined ? undefined : JSON.stringify(corpo), signal: AbortSignal.timeout(TEMPO_MS) });
} catch {
return { status: 0, corpo: null, rede: true };
}
let json = null;
try { json = await r.json(); } catch { }
return { status: r.status, corpo: json };
}
export function fraseDaFalha(r) {
if (r.rede) return texto('casca_sem_conexao');
const msg = r.corpo && r.corpo.error && r.corpo.error.message;
return typeof msg === 'string' ? msg : texto('casca_servidor_fora');
}
export async function faltaEmail(chave) {
const r = await pedir('GET', '/conta/v1/entrada', { chave });
if (r.status !== 200 || !r.corpo || r.corpo.emailLigado !== false) return false;
imprimir(r.corpo.mensagem);
imprimir('PROXIMO: conta codigo --papel fornecedor --email <email>');
return true;
}
