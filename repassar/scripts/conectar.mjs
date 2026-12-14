import { spawn } from 'node:child_process';
import { cabecalhos } from './instalacao.mjs';
import { chamar, imprimir, servidor, texto } from './lib.mjs';
const PREFIXO = ['sk', 'ant'].join('-') + '-';
const TOKEN = new RegExp(PREFIXO + 'oat[0-9]*-[A-Za-z0-9_-]+');
const PARECIDO = new RegExp(PREFIXO + '[A-Za-z0-9_-]*', 'g');
const COMECO = new RegExp('valid for 1 year|' + PREFIXO);
const PRAZO_MS = 9 * 60_000;
const TEMPO_MS = 10_000;
const semControle = (s) => s.replace(/\x1b\[[0-9?;]*[ -\/]*[@-~]/g, '').replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '').replace(/\^D\x08\x08|\x08/g, '').replace(/\r\n?/g, '\n');
export function tokenDaSaida(bruto) {
const t = semControle(bruto);
const ini = t.indexOf('valid for 1 year');
if (ini >= 0) {
const resto = t.slice(t.indexOf('\n', ini) + 1);
const fim = resto.indexOf('Store this token');
const bloco = (fim >= 0 ? resto.slice(0, fim) : resto).replace(/[^A-Za-z0-9_-]/g, '');
const i = bloco.indexOf(PREFIXO);
if (i >= 0) { const j = bloco.indexOf(PREFIXO, i + PREFIXO.length); return bloco.slice(i, j < 0 ? undefined : j); }
}
return TOKEN.exec(t)?.[0];
}
const blocoCompleto = (t) => { const ini = t.indexOf('valid for 1 year'); return ini >= 0 && t.indexOf('Store this token', ini) >= 0; };
function gerador() {
const tecla = process.stdin.isTTY === true;
const o = { stdio: [tecla ? 'inherit' : 'ignore', 'pipe', 'inherit'] };
const cmd = process.env.CONTAS_SETUP_TOKEN_CMD;
if (cmd) return spawn(cmd, { ...o, shell: true });
if (process.platform === 'win32') return spawn('claude setup-token', { ...o, shell: true });
const abrir = `${tecla ? '' : 'stty cols 500 rows 48 2>/dev/null; '}exec claude setup-token`;
if (process.platform !== 'darwin') return spawn('script', ['-qec', abrir, '/dev/null'], o);
return spawn('script', ['-q', '/dev/null', 'sh', '-c', `${tecla ? '' : 'read -t 3 -r _ 2>/dev/null; '}${abrir}`], o);
}
const CONECTAR = 'conectar --nivel <pro|max|ultra> --cede <10..90>';
export async function imprimirEstado() {
const r = await chamar('GET', '/fornecedor/v1/eu');
if (!r.ok) return 1;
for (const m of Array.isArray(r.json.mensagens) ? r.json.mensagens : []) if (typeof m === 'string') imprimir(m);
if (typeof r.json.proximo === 'string') imprimir(`PROXIMO: ${r.json.proximo === 'conectar' ? CONECTAR : r.json.proximo}`);
return 0;
}
function capturarToken() {
return new Promise((fim) => {
let bruto = '';
let mostrado = 0;
let calado = false;
let acabou = false;
const filho = gerador();
const terminar = (erro) => {
if (acabou) return;
acabou = true;
clearTimeout(relogio);
filho.stdin?.destroy();
if (filho.exitCode === null && filho.signalCode === null) filho.kill();
if (!calado) { const sobra = semControle(bruto).slice(mostrado).replace(PARECIDO, '[oculto]'); if (sobra) process.stdout.write(sobra.endsWith('\n') ? sobra : sobra + '\n'); }
let token = tokenDaSaida(bruto);
bruto = '';
if (token) { fim(token); token = undefined; return; }
imprimir(texto(erro));
fim(undefined);
};
const relogio = setTimeout(() => terminar('conectar_sem_chave'), PRAZO_MS);
filho.stdout.setEncoding('utf8');
filho.stdout.on('data', (c) => {
bruto += c;
const t = semControle(bruto);
if (!calado) {
const m = COMECO.exec(t.slice(mostrado));
const ate = m ? t.lastIndexOf('\n', mostrado + m.index) + 1 : t.lastIndexOf('\n') + 1;
if (ate > mostrado) { process.stdout.write(t.slice(mostrado, ate)); mostrado = ate; }
if (m) calado = true;
}
if (blocoCompleto(t)) terminar('conectar_falhou');
});
filho.on('error', () => terminar('conectar_falhou'));
filho.on('close', () => terminar('conectar_falhou'));
});
}
async function enviar(url, code, token) {
let r;
try {
r = await fetch(url, { method: 'POST', headers: { ...cabecalhos(false), 'content-type': 'application/json' }, body: JSON.stringify({ code, token }), signal: AbortSignal.timeout(TEMPO_MS) });
} catch {
imprimir(texto('casca_sem_conexao'));
return false;
}
if (r.ok) return true;
let json;
try { json = await r.json(); } catch { json = undefined; }
imprimir(json && json.error && typeof json.error.message === 'string' ? json.error.message : texto('casca_servidor_fora'));
return false;
}
export async function conectar({ nivel, cede }) {
const pedido = await chamar('POST', '/fornecedor/v1/conexoes', { nivel, cedePct: Number(cede) });
if (!pedido.ok) return 1;
let code = pedido.json.codigo;
const destino = new URL(pedido.json.enrollUrl, servidor() + '/');
if (destino.origin !== new URL(servidor()).origin && destino.protocol !== 'https:') { imprimir(texto('casca_servidor_fora')); return 1; }
imprimir(pedido.json.mensagem);
let token = await capturarToken();
if (!token) return 1;
const entrou = await enviar(destino, code, token);
token = undefined;
code = undefined;
if (!entrou) return 1;
return imprimirEstado();
}
