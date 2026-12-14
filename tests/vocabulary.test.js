import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isCorrect, parseVocabulary, shuffle } from '../src/vocabulary.js'

const words = parseVocabulary(readFileSync(new URL('../vocab.csv', import.meta.url), 'utf8'))

test('accepte les fichiers avec BOM et fins de ligne Windows', () => {
  assert.deepEqual(parseVocabulary('\uFEFFAnglais;Français\r\ncreative;créatif / créative\r\n'), [
    { id: 0, en: 'creative', fr: 'créatif / créative' },
  ])
  assert.throws(() => parseVocabulary('Anglais;Français\nword;'), /Ligne 2/)
})

test('chaque variante du CSV est acceptée dans les deux sens', () => {
  for (const { en, fr } of words) {
    for (const text of [en, fr]) {
      assert.ok(isCorrect(text, text))
      for (const choice of text.split('/')) {
        assert.ok(isCorrect(choice.trim(), text), text)
      }
    }
  }
})

test('tolère la casse, les accents et les variantes typographiques', () => {
  assert.ok(isCorrect('  CREATIF ', 'créatif / créative'))
  assert.ok(isCorrect('mettre  en oeuvre', 'mettre en œuvre / mettre en place'))
  assert.ok(isCorrect('I’m able to', "I'm able to..."))
  assert.ok(isCorrect('well-organised', 'organised / organized / well-organised'))
})

test('accepte les sigles et les formes développées, sans exiger les précisions', () => {
  assert.ok(isCorrect('BS', 'BS / BSc (Bachelor of Science)'))
  assert.ok(isCorrect('bsc', 'BS / BSc (Bachelor of Science)'))
  assert.ok(isCorrect('Doctor of Philosophy', 'PhD (Doctor of Philosophy)'))
  assert.ok(isCorrect('CDD', 'contrat à durée déterminée (CDD)'))
  assert.ok(isCorrect('université', 'université (États-Unis)'))
  assert.ok(!isCorrect('États-Unis', 'université (États-Unis)'))
})

test('refuse les réponses vides, les fragments et les fautes', () => {
  for (const answer of [' ', '…', 'très', 'créatiff', 'creative / faux']) {
    assert.ok(!isCorrect(answer, 'très créatif / créative'))
  }
})

test('le mélange conserve chaque carte et laisse le CSV dans son ordre initial', () => {
  const mixed = shuffle(words)
  assert.notEqual(mixed, words)
  assert.deepEqual(mixed.sort((a, b) => a.id - b.id), words)
})
