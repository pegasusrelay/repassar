import { imprimirEstado } from './conectar.mjs';
import { fraseDaFalha, gravarChave, imprimir, lerChave, pedir } from './lib.mjs';
const q = (v) => `"${v}"`;
const papel = 'fornecedor';
export async function conta([acao, ...args]) {
const o = {};
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) o[args[i].slice(2)] = args[i + 1] !== undefined && !args[i + 1].startsWith('--') ? args[++i] : true;
const dados = o.nome === undefined ? {} : { nome: o.nome, whatsapp: o.whatsapp };
const resto = (o.nome === undefined ? '' : ` --nome ${q(o.nome)} --whatsapp ${q(o.whatsapp)}`) + (o.outro ? ' --outro' : '');
if (acao === 'codigo') {
const r = await pedir('POST', '/conta/v1/codigo', { corpo: { papel, email: o.email, ...dados, ...(o.confirmado ? { confirmado: true } : {}) } });
if (r.status === 202 && r.corpo) {
imprimir(r.corpo.mensagem);
imprimir(`PROXIMO: conta confirmar --papel ${papel} --email ${q(o.email)}${resto} --codigo <codigo>`);
return 0;
}
imprimir(fraseDaFalha(r));
if (r.corpo && typeof r.corpo.sugestao === 'string') {
imprimir(r.corpo.sugestao);
imprimir(`PROXIMO: conta codigo --papel ${papel} --email <email>${resto}${r.corpo.podeManter ? ' [--confirmado]' : ''}`);
}
return 1;
}
if (acao !== 'confirmar') { imprimir(fraseDaFalha({ corpo: null })); return 1; }
const chave = o.outro ? undefined : lerChave();
const r = await pedir('POST', '/conta/v1/confirmar', { chave, corpo: { papel, email: o.email, codigo: String(o.codigo ?? ''), ...dados } });
if ((r.status !== 200 && r.status !== 201) || !r.corpo) { imprimir(fraseDaFalha(r)); return 1; }
if (r.corpo.chave) gravarChave(r.corpo.chave);
for (const m of Array.isArray(r.corpo.mensagens) ? r.corpo.mensagens : []) imprimir(m);
return imprimirEstado();
}
