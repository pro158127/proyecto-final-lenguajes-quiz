import test from 'node:test';
import assert from 'node:assert/strict';
import { fraseFrontino } from '../../../src/client/logica/frase-frontino.js';

test('en la última pregunta Frontino no habla de otra pregunta ni de seguir', () => {
  for (const esCorrecta of [true, false]) {
    const ultima = fraseFrontino(esCorrecta, true);
    assert.notEqual(ultima, fraseFrontino(esCorrecta, false));
    assert.doesNotMatch(ultima, /la otra|sig[au]|siguiente/i);
  }
});

test('la frase distingue acierto de fallo', () => {
  for (const esUltima of [true, false]) {
    assert.notEqual(fraseFrontino(true, esUltima), fraseFrontino(false, esUltima));
  }
});
