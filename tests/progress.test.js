import { test } from 'node:test'
import assert from 'node:assert/strict'
import { restoreSession, saveSession, summarize } from '../src/progress.js'

const words = ['creative', 'uncreative', 'disorganised'].map((en, id) => ({ en, id }))
const reload = (session, list = words) => restoreSession(list, JSON.parse(JSON.stringify(saveSession(session))))

test('conserve les données des anciennes sauvegardes', () => {
  const session = restoreSession(words, { favorites: ['creative'], source: 'fr', word: 'uncreative' })
  assert.equal(session.source, 'fr')
  assert.equal(session.word, 'uncreative')
  assert.deepEqual([...session.favorites], ['creative'])
  assert.deepEqual(summarize(words, session.progress.fr), { done: 0, retry: 0, total: 3, ratio: 0 })
})

test('ignore les cartes retournées et conserve les résultats écrits existants', () => {
  const session = restoreSession(words, {
    progress: { cards: { creative: true }, en: { creative: false }, fr: { uncreative: true } },
  })
  assert.deepEqual(saveSession(session).progress, { en: { creative: false }, fr: { uncreative: true } })
})

test('garde le dernier résultat écrit dans chaque langue', () => {
  const session = restoreSession(words)
  session.progress.en.set('creative', false).set('creative', true)
  session.progress.fr.set('creative', true).set('creative', false)
  const { progress } = reload(session)
  assert.equal(summarize(words, progress.en).done, 1)
  assert.deepEqual(summarize([words[0]], progress.fr), { done: 0, retry: 1, total: 1, ratio: 0 })
  assert.equal(summarize([words[1]], progress.fr).retry, 0)
})

test('restaure la séance filtrée et mélangée, même après modification du CSV', () => {
  const session = restoreSession(words)
  session.order = [words[2], words[0], words[1]]
  session.favorites.add(words[0].en).add(words[1].en)
  session.favoriteMode = true
  session.writing = true
  session.word = words[0].en
  session.progress.en.set('uncreative', true)
  session.history.en.push('creative', 'uncreative', 'creative')
  assert.deepEqual(reload(session), session)
  const edited = reload(session, [words[0], words[2], { en: 'flexible' }])
  assert.deepEqual(edited.order.map(w => w.en), ['disorganised', 'creative', 'flexible'])
  assert.deepEqual([...edited.favorites], ['creative'])
  assert.equal(edited.progress.en.size, 0)
  assert.deepEqual(edited.history.en, ['creative', 'creative'])
})

test('conserve les réponses acceptées dans chaque langue', () => {
  const session = restoreSession(words)
  session.accepted.fr.set('creative', ['inventif', 'imaginatif'])
  const { accepted } = reload(session)
  assert.deepEqual(accepted.fr.get('creative'), ['inventif', 'imaginatif'])
  assert.equal(accepted.en.size, 0)
  const invalid = restoreSession(words, {
    accepted: { fr: { retiré: ['x'], creative: 'inventif', uncreative: [1] } },
  })
  assert.equal(invalid.accepted.fr.size, 0)
})

test('ignore les valeurs invalides et évite une liste de favoris vide', () => {
  const session = restoreSession(words, {
    favorites: {}, favoriteMode: true, source: 'de', order: ['retiré'],
    progress: { cards: { creative: false }, fr: { unknown: true, uncreative: 'true' } },
  })
  assert.equal(session.favoriteMode, false)
  assert.equal(session.source, 'en')
  assert.equal(session.order, null)
  assert.equal(session.progress.cards, undefined)
  assert.equal(session.progress.fr.size, 0)
})
