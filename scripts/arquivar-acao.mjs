#!/usr/bin/env node
// Guarda a ação da vez (data/acao.json) no histórico de ações (data/acoes.json).
// Quando uma ação nova entra no acao.json, ela vai para o topo do histórico; a anterior já
// está lá e passa a aparecer em "Ações passadas" na página /acoes/.
// Se o código já estiver no histórico, a entrada é atualizada com os dados de agora.
// Uso: node scripts/arquivar-acao.mjs

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const CAMPOS = ['codigo', 'nome', 'complemento', 'descricao', 'imagem', 'imagemAlt'];

const acao = JSON.parse(await readFile(join(RAIZ, 'data/acao.json'), 'utf8'));
const caminho = join(RAIZ, 'data/acoes.json');
const historico = JSON.parse(await readFile(caminho, 'utf8').catch(() => '[]'));

if (!acao.codigo) {
  console.log('acao.json sem código: nada para arquivar.');
} else {
  const entrada = Object.fromEntries(CAMPOS.filter((k) => acao[k]).map((k) => [k, acao[k]]));
  const i = historico.findIndex((a) => a.codigo === acao.codigo);
  if (i === -1) historico.unshift(entrada);
  else historico[i] = entrada;
  await writeFile(caminho, `${JSON.stringify(historico, null, 2)}\n`);
  console.log(`${acao.codigo} ${i === -1 ? 'entrou no' : 'atualizada no'} histórico.`);
}
