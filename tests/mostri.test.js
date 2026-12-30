// Il cambio di Grado di Sfida e i dati dei mostri.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const leggi = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const ctx = vm.createContext({});
for (const f of ['js/testi.js', 'js/gs.js']) vm.runInContext(leggi(f), ctx);
const GS = vm.runInContext('GS', ctx);
const MOSTRI = { 2014: JSON.parse(leggi('data/mostri-2014.json')), 2024: JSON.parse(leggi('data/mostri-2024.json')) };
// Creature evocate da un incantesimo: PF e GS dipendono da chi le evoca, quindi non sono numeri fissi.
const EVOCATE = ['cavalcatura_ultraterrena', 'insetto_gigante', 'oggetto_animato', 'spirito_draconico'];
const normali = (elenco) => elenco.filter((m) => !EVOCATE.includes(m.id));

test('tabella dei GS: 34 righe che non calano mai', () => {
  assert.equal(GS.LISTA.length, 34);
  for (let i = 1; i < GS.LISTA.length; i++) {
    const a = GS.TABELLA[GS.LISTA[i - 1]], b = GS.TABELLA[GS.LISTA[i]];
    b.forEach((v, k) => assert.ok(v >= a[k], 'GS ' + GS.LISTA[i] + ' colonna ' + k));
  }
  assert.equal(GS.competenza(5), 3);
  assert.equal(GS.pe(1), 200);
});

test('ogni mostro ha i dati essenziali e un id tutto suo', () => {
  assert.equal(MOSTRI[2014].length, 320);
  assert.equal(MOSTRI[2024].length, 334);
  for (const elenco of Object.values(MOSTRI)) {
    assert.equal(new Set(elenco.map((m) => m.id)).size, elenco.length);
    for (const m of normali(elenco)) {
      assert.ok(m.nome && m.tipo, m.id);
      assert.ok(m.classe_armatura > 0 && m.punti_ferita.media > 0, m.id);
      assert.ok(GS.LISTA.includes(Number(m.grado_sfida.valore)), m.id);
    }
  }
});

test('senza cambi il mostro resta uguale, e l’originale non si tocca mai', () => {
  const m = MOSTRI[2014][0], prima = JSON.stringify(m);
  const uguale = GS.applica(m, {});
  assert.equal(uguale._variante, null);
  assert.equal(uguale.punti_ferita.media, m.punti_ferita.media);
  GS.applica(m, { gs: 20, nome: 'Prova', tipoDanno: 'da fuoco' });
  assert.equal(JSON.stringify(m), prima);
});

test('ogni mostro si può portare a GS 0 e a GS 30', () => {
  for (const m of normali([...MOSTRI[2014], ...MOSTRI[2024]])) for (const gs of [0, 30]) {
    const x = GS.applica(m, { gs });
    assert.equal(x.grado_sfida.valore, gs);
    assert.ok(x.punti_ferita.media >= 1 && x.classe_armatura >= 5, m.id);
    assert.ok(!JSON.stringify(x).includes('NaN'), m.id);
  }
});
