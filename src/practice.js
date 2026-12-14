// Quatre questions d'apprentissage, puis un rappel si un mot est déjà connu.
const cycle = 5
export const historyLimit = 500

export function nextExercise(deck, results, history) {
  if (deck.length === 1) return 0

  const lastSeen = new Map(history.map((term, index) => [term, index]))
  const age = index => lastSeen.get(deck[index].en) ?? -Infinity
  const turn = history.length % cycle
  const candidates = {}

  // Dans chaque groupe, reprendre le mot vu le moins récemment. En cas
  // d'égalité, respecter l'ordre du fichier ou le mélange choisi.
  for (const [index, word] of deck.entries()) {
    if (word.en === history.at(-1)) continue
    const result = results.get(word.en)
    const group = result === true ? 'known' : result === false ? 'retry' : 'new'
    const previous = candidates[group]
    if (previous === undefined || age(index) < age(previous)) candidates[group] = index
  }

  const { known, retry, new: unseen } = candidates
  if (turn === cycle - 1 && known !== undefined) return known

  // Laisser deux autres questions entre deux essais, sans bloquer les
  // nouveaux mots lorsqu'il y a beaucoup d'erreurs.
  if (retry !== undefined && (turn === 0 || turn === 3) && history.length - age(retry) >= 3) {
    return retry
  }
  return unseen ?? retry ?? known
}

export function rememberExercise(history, term) {
  history.push(term)
  // Retirer un cycle entier pour conserver le rythme des rappels.
  if (history.length > historyLimit) history.splice(0, cycle)
}
