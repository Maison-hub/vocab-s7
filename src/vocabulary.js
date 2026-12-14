export function parseVocabulary(csv) {
  const [header, ...lines] = csv.trim().split(/\r?\n/)
  if (header !== 'Anglais;Français' || !lines.length) {
    throw new Error('En-tête attendu dans vocab.csv : Anglais;Français')
  }
  return lines.map((line, id) => {
    const [en, fr, extra] = line.split(';').map(value => value.trim())
    if (!en || !fr || extra !== undefined) {
      throw new Error(`Ligne ${id + 2} incorrecte dans vocab.csv`)
    }
    return { id, en, fr }
  })
}

export function normalize(text) {
  return text.toLowerCase()
    .normalize('NFD').replace(/\p{M}/gu, '')
    .replaceAll('œ', 'oe').replaceAll('æ', 'ae')
    .replace(/[’‘]/g, "'").replace(/[‑–]/g, '-')
    .replace(/[.,!?…]+/g, ' ').replace(/\s+/g, ' ').trim()
}

export function isCorrect(answer, translation) {
  const attempt = normalize(answer)
  if (!attempt) return false
  if (attempt === normalize(translation)) return true

  return translation.split('/').some(part => {
    const term = part.trim()
    if (attempt === normalize(term)) return true
    // Une précision entre parenthèses est facultative. Pour les sigles,
    // la forme développée est aussi une réponse valable (ex. « HR »).
    const match = term.match(/^(.+?) \((.+)\)$/)
    if (!match) return false
    const [, base, detail] = match
    return attempt === normalize(base)
      || (/[A-Z].*[A-Z]/.test(base) && attempt === normalize(detail))
      || (/^[A-Z]{2,}$/.test(detail) && attempt === normalize(detail))
  })
}

export function shuffle(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
