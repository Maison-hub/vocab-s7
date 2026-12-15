import { historyLimit } from './practice.js'

// Les termes anglais restent stables quand les lignes du CSV changent de place.
export function restoreSession(words, saved) {
  const byTerm = new Map(words.map(word => [word.en, word]))
  const known = terms => new Set(Array.isArray(terms) ? terms.filter(term => byTerm.has(term)) : [])
  const favorites = known(saved?.favorites)
  const order = known(saved?.order)
  const progress = {}
  const history = {}
  const accepted = {}
  for (const lang of ['fr', 'en']) {
    const entries = Object.entries(saved?.progress?.[lang] ?? {})
    progress[lang] = new Map(entries.filter(([term, result]) =>
      byTerm.has(term) && typeof result === 'boolean',
    ))
    const recent = saved?.history?.[lang]
    history[lang] = Array.isArray(recent)
      ? recent.filter(term => byTerm.has(term)).slice(-historyLimit) : []
    accepted[lang] = new Map(Object.entries(saved?.accepted?.[lang] ?? {}).filter(([term, answers]) =>
      byTerm.has(term) && Array.isArray(answers) && answers.every(answer => typeof answer === 'string'),
    ))
  }

  return {
    favorites,
    progress,
    history,
    accepted,
    source: saved?.source === 'fr' ? 'fr' : 'en',
    writing: saved?.writing === true,
    favoriteMode: saved?.favoriteMode === true && favorites.size > 0,
    word: saved?.word,
    order: order.size
      ? [...Array.from(order, term => byTerm.get(term)), ...words.filter(word => !order.has(word.en))]
      : null,
  }
}

export function saveSession({ favorites, progress, history, accepted, source, writing, favoriteMode, word, order }) {
  const toObjects = groups => Object.fromEntries(Object.entries(groups).map(([group, entries]) =>
    [group, Object.fromEntries(entries)],
  ))
  return {
    favorites: [...favorites],
    progress: toObjects(progress),
    accepted: toObjects(accepted),
    history, source, writing, favoriteMode, word,
    order: order?.map(item => item.en),
  }
}

export function summarize(deck, results) {
  let done = 0
  let retry = 0
  for (const word of deck) {
    const result = results.get(word.en)
    if (result === true) done++
    if (result === false) retry++
  }
  return { done, retry, total: deck.length, ratio: deck.length ? done / deck.length : 0 }
}

