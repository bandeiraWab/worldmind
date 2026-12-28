const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const attrStart = html.indexOf('const ATTR=');
const attrEnd = html.indexOf('\n', attrStart);
const helpersStart = html.indexOf('const objeto=x=>');
const helpersEnd = html.indexOf('function save(){', helpersStart);
assert.ok(attrStart >= 0 && attrEnd > attrStart && helpersStart >= 0 && helpersEnd > helpersStart);

const context = {
  maxV: () => 100,
  maxE: () => 100,
  nivel: () => 1,
  recursos(w) {
    w.pj.attr['Aura assassina'] ??= 10;
    if (w.genero === 'Ninja') w.pj.attr['Controle de chakra'] ??= 10;
    w.rec ??= {vida: 100, en: 100, ferido: ''};
    return w.rec;
  }
};
vm.createContext(context);
vm.runInContext(
  `${html.slice(attrStart, attrEnd)}\n${html.slice(helpersStart, helpersEnd)}\nglobalThis.schema={normalizarDados};`,
  context
);

test('completa campos ausentes em mundos antigos sem alterar dados existentes', () => {
  const backup = {
    ult: 'antigo',
    worlds: [{
      id: 'antigo',
      nome: 'Meu mundo',
      genero: 'Original',
      extra: {nota: 'preservar'},
      pj: {nome: 'Aventureira', attr: {Energia: 14}},
      log: [{a: 'Explorei', t: '', n: 'Encontrei uma trilha.'}]
    }]
  };
  const world = backup.worlds[0];

  context.schema.normalizarDados(backup);

  assert.equal(backup.ult, 'antigo');
  assert.equal(backup.worlds[0], world);
  assert.deepEqual(world.extra, {nota: 'preservar'});
  assert.equal(world.pj.attr.Energia, 14);
  assert.equal(world.pj.attr.Presença, 10);
  assert.equal(world.pj.attr['Aura assassina'], 10);
  assert.equal(world.rec.vida, 100);
  assert.equal(world.rec.en, 100);
  assert.equal(JSON.stringify(world.log), JSON.stringify([{a: 'Explorei', t: '', n: 'Encontrei uma trilha.'}]));
  for (const key of ['fatos', 'tec', 'ganchos', 'miss', 'cap', 'cal', 'pessoas', 'perm', 'mem', 'cron', 'ev']) {
    assert.equal(JSON.stringify(world[key]), '[]');
  }
});

test('completa vários mundos sem sobrescrever valores válidos ou excluir campos', () => {
  const data = {worlds: [
    {id: '1', nome: 'Mundo ninja', genero: 'Ninja', pj: {nome: 'Ninja', attr: {Chakra: 17}}, xp: 0, rec: {vida: 45, en: 0}},
    {id: '2', nome: 'Mundo esportivo', genero: 'Esporte', pj: {nome: 'Atleta'}, observacao: 'intacta'}
  ]};

  context.schema.normalizarDados(data);

  assert.equal(data.worlds.length, 2);
  assert.equal(data.worlds[0].pj.attr.Chakra, 17);
  assert.equal(data.worlds[0].rec.vida, 45);
  assert.equal(data.worlds[0].rec.en, 0);
  assert.equal(data.worlds[1].observacao, 'intacta');
  assert.equal(data.worlds[1].pj.attr.Fôlego, 10);
  assert.ok(Array.isArray(data.worlds[1].pessoas));
});

test('recusa dados estruturalmente inválidos em vez de descartar mundos', () => {
  const data = {worlds: [
    {id: '1', nome: 'Válido', genero: 'Original', pj: {nome: 'A', attr: {Energia: 10}}},
    {id: '2', nome: 'Inválido', genero: 'Original', pj: {nome: 'B', attr: {Energia: 'muito'}}}
  ]};

  assert.throws(() => context.schema.normalizarDados(data));
  assert.equal(data.worlds.length, 2);
  assert.equal(data.worlds[1].nome, 'Inválido');
});

test('aceita o formato antigo de backup e rejeita estruturas incompatíveis', () => {
  const antigo = {worlds: [{id: '1', nome: 'Antigo', genero: 'Piratas', pj: {nome: 'Capitão'}}]};

  assert.doesNotThrow(() => context.schema.normalizarDados(antigo));
  assert.equal(antigo.worlds[0].pj.attr.Navegação, 10);
  assert.throws(() => context.schema.normalizarDados({worlds: [null]}));
  assert.throws(() => context.schema.normalizarDados({mundos: []}));
});

test('completa campos ausentes em temas e marcos sem substituir atributos customizados', () => {
  const world = {
    id: 'tema',
    nome: 'Mundo personalizado',
    genero: 'Original',
    pj: {nome: 'Aventureira', attr: {Vigor: 12, Técnica: 13, Corpo: 14, Mente: 15}},
    tema: {moeda: 'Fichas', atributos: ['Vigor', 'Técnica', 'Corpo', 'Mente'], itens: []},
    marc: {}
  };

  context.schema.normalizarDados({worlds: [world]});

  assert.equal(world.pj.attr.Vigor, 12);
  assert.equal(world.tema.moeda, 'Fichas');
  assert.equal(world.tema.papel.Técnica, 'custo');
  assert.equal(world.tema.papel.Corpo, 'vida');
  assert.equal(world.tema.papel.Mente, 'defesa');
  assert.equal(world.marc.n, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(world.marc.f)), []);
});
