#!/usr/bin/env node
import { conectar, imprimirEstado } from './conectar.mjs';
import { conta } from './conta.mjs';
import { chamar, faltaEmail, gravarChave, imprimir, lerChave, pedir, texto } from './lib.mjs';
const [sub = 'fornecedor', ...resto] = process.argv.slice(2);
function opcoes(args) {
const o = {};
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) o[args[i].slice(2)] = args[++i];
return o;
}
const numeroDaConta = (txt) => (/^[1-9]\d{0,2}$/.test(txt ?? '') ? txt : '0');
async function alterarConta(metodo, sufixo, numero, corpo) {
const r = await chamar(metodo, `/fornecedor/v1/contas/${numeroDaConta(numero)}${sufixo}`, corpo);
if (!r.ok) return 1;
imprimir(r.json.mensagem);
return 0;
}
const estadoAtual = async () => ((await faltaEmail(lerChave())) ? 0 : imprimirEstado());
async function abertura() {
const e = await pedir('GET', '/conta/v1/entrada');
const comEmail = e.status === 200 && e.corpo && e.corpo.ligado === true;
imprimir(texto(comEmail ? 'cad_abertura_email' : 'forn_abertura'));
imprimir(texto('forn_regra_pagamento'));
if (!comEmail) { imprimir('PROXIMO: cadastrar --nome <nome> --whatsapp <numero>'); return 0; }
imprimir(e.corpo.mensagem);
imprimir('PROXIMO: conta codigo --papel fornecedor --nome <nome> --whatsapp <numero> --email <email>');
return 0;
}
async function bateria(acao) {
const vistas = new Set();
const fim = Date.now() + (Number(process.env.CONTAS_BATERIA_ESPERA_MS) || 90_000);
for (let r = acao === 'ok' || acao === 'parar' ? await chamar('POST', '/fornecedor/v1/bateria', { acao }) : await chamar('GET', '/fornecedor/v1/bateria'); ;) {
if (!r.ok) return 1;
for (const m of r.json.mensagens) if (!vistas.has(m)) { vistas.add(m); imprimir(m); }
const passo = Math.min(10_000, Math.max(0, fim - Date.now()));
if (acao !== 'acompanhar' || r.json.proximo !== 'bateria acompanhar' || passo === 0) {
imprimir(`PROXIMO: ${r.json.proximo === 'conectar' ? 'conectar --nivel <pro|max|ultra> --cede <10..90>' : r.json.proximo}`);
return 0;
}
await new Promise((ok) => setTimeout(ok, passo));
r = await chamar('GET', '/fornecedor/v1/bateria');
}
}
async function principal() {
switch (sub) {
case 'fornecedor':
return lerChave() ? estadoAtual() : abertura();
case 'conta':
return conta(resto);
case 'cadastrar': {
if (lerChave()) return estadoAtual();
const { nome, whatsapp } = opcoes(resto);
const r = await chamar('POST', '/fornecedor/v1/cadastro', { nome, whatsapp });
if (!r.ok) return 1;
gravarChave(r.json.chave);
imprimir(r.json.mensagem);
imprimir('PROXIMO: conectar --nivel <pro|max|ultra> --cede <10..90>');
return 0;
}
case 'conectar':
return conectar(opcoes(resto));
case 'bateria':
return bateria(resto[0]);
case 'trocar-pix':
case 'pix': {
const chave = (process.env.CLAUDE_PLUGIN_OPTION_PIX || process.env.CONTAS_PIX || '').trim();
if (!chave && sub === 'trocar-pix') { imprimir(texto('forn_pix_ausente')); return 1; }
if (!chave) {
const eu = await chamar('GET', '/fornecedor/v1/eu');
if (!eu.ok) return 1;
if (eu.json.pixDefinida === true) return imprimirEstado();
imprimir(texto('forn_pix_ausente'));
return 1;
}
const r = await chamar('PUT', '/fornecedor/v1/pix', { chave });
if (!r.ok) return 1;
imprimir(r.json.mensagem);
imprimir('PROXIMO: concluir');
return 0;
}
case 'concluir': {
const r = await chamar('POST', '/fornecedor/v1/concluir');
if (!r.ok) return 1;
imprimir(r.json.mensagem);
return 0;
}
case 'painel': {
if (!lerChave()) return abertura();
const r = await chamar('GET', '/fornecedor/v1/painel');
if (!r.ok) return 1;
for (const linha of r.json.mensagens) imprimir(linha);
if (typeof r.json.proximo === 'string') imprimir(`PROXIMO: ${r.json.proximo}`);
return 0;
}
case 'ceder':
return alterarConta('PATCH', '', resto[0], { cedePct: /^\d{1,3}$/.test(resto[1] ?? '') ? Number(resto[1]) : null });
case 'pausar':
return alterarConta('PATCH', '', resto[0], { pausada: true });
case 'retomar':
return alterarConta('PATCH', '', resto[0], { pausada: false });
case 'remover':
return alterarConta('DELETE', '', resto[0]);
case 'cancelar-pedido':
return alterarConta('DELETE', '/pedido', resto[0]);
case 'historico': {
const r = await chamar('GET', '/fornecedor/v1/historico');
if (!r.ok) return 1;
for (const linha of r.json.mensagens) imprimir(linha);
return 0;
}
default:
await (lerChave() ? estadoAtual() : abertura());
return 1;
}
}
process.exitCode = await principal();
