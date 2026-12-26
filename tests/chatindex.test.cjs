'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {pruefen,beschreibung} = require('../vscode/chatindex.cjs');
const sample = {schema:'halo.chatindex.v1',zeit:'2025-05-17T00:00:00Z',status:'gelb',
                sitzungen:1,nachrichten:3,pruefen:1,fehler:0,katalog:2,ohne_treffer:1,
                konflikte:0,offene_eltern:0,modelleingaben:1};
test('Nur Kennzahlen und Prüfzeit akzeptieren', () => {
  assert.match(beschreibung(pruefen(sample)),/1\/2 Titel/);
  for (const change of [{inhalt:'x'}, {zeit:'gestern'}, {pruefen:-1}, {katalog:0},
                        {status:'gruen'}, {fehler:1}, {sitzungen:4}]) {
    assert.throws(()=>pruefen({...sample,...change}));
  }
  assert.equal(pruefen({...sample,status:'rot',fehler:1}).status,'rot');
});
