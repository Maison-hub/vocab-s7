import { test } from 'node:test'
import assert from 'node:assert/strict'
import { historyLimit, nextExercise, rememberExercise } from '../src/practice.js'

const words = Array.from('abcdefghij', en => ({ en }))
const pick = (results, history, deck = words) => deck[nextExercise(deck, results, history)].en

test('propose quatre mots inconnus puis un rappel, en alternant les mots connus', () => {
  const results = new Map([['a', true], ['b', true]])
  const history = []
  for (let i = 0; i < 10; i++) {
    const term = pick(results, history)
    rememberExercise(history, term)
    results.set(term, true)
  }
  assert.equal(history.join(''), 'cdefaghijb')
})

test('repose un mot raté après deux autres questions et le retire des erreurs après une réussite', () => {
  const results = new Map([['a', false]])
  const history = ['a']
  for (const term of ['b', 'c', 'a']) {
    assert.equal(pick(results, history), term)
    rememberExercise(history, term)
    results.set(term, true)
  }
  assert.equal(pick(results, history), 'b')
  results.set('b', false)
  rememberExercise(history, 'b')
  assert.equal(pick(results, history), 'd')
  history.push('d', 'e', 'f')
  assert.equal(pick(results, history), 'b')
})

test('continue à proposer de nouveaux mots même si les erreurs sont nombreuses', () => {
  const results = new Map(Array.from('abcde', term => [term, false]))
  const history = []
  for (let i = 0; i < 5; i++) rememberExercise(history, pick(results, history))
  assert.equal(history.join(''), 'afgbh')
})

test('tourne sur les mots connus quand tout est réussi, même avec un seul favori', () => {
  const results = new Map(words.map(word => [word.en, true]))
  const history = []
  const favorites = [words[7], words[0], words[4]]
  for (let i = 0; i < 7; i++) rememberExercise(history, pick(results, history, favorites))
  assert.equal(history.join(''), 'haehaeh')
  assert.equal(pick(results, history, [words[7]]), 'h')
})

test('évite de répéter immédiatement le seul mot restant, sans sortir des favoris', () => {
  const favorites = words.slice(0, 3)
  const results = new Map([['b', true], ['c', true]])
  const history = ['a']
  assert.equal(pick(results, history, favorites), 'b')
  rememberExercise(history, 'b')
  assert.equal(pick(results, history, favorites), 'a')
})

test('garde la cadence et limite la taille de l’historique des longues sessions', () => {
  const results = new Map([['a', true]])
  const history = []
  for (let i = 0; i < historyLimit * 2; i++) {
    const term = pick(results, history)
    assert.equal(term === 'a', i % 5 === 4)
    rememberExercise(history, term)
    assert.ok(history.length <= historyLimit)
  }
})
