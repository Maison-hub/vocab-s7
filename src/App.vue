<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, toRefs, watch, watchEffect } from 'vue'
import {
  ArrowLeft, ArrowRight, ArrowRightLeft, GalleryVerticalEnd, List,
  PencilLine, RotateCcw, Shuffle, Star, X,
} from '@lucide/vue'
import StudyCard from './StudyCard.vue'
import StudyProgress from './StudyProgress.vue'
import WordList from './WordList.vue'
import { restoreSession, saveSession } from './progress.js'
import { nextExercise, rememberExercise } from './practice.js'
import { normalize, parseVocabulary, shuffle } from './vocabulary.js'
import csv from '../vocab.csv?raw'

const words = parseVocabulary(csv)
const languages = { en: 'Anglais', fr: 'Français' }
const storageKey = 'vocab-s7'
let saved = {}
try {
  saved = JSON.parse(localStorage.getItem(storageKey)) || {}
} catch { /* Le stockage peut être désactivé dans le navigateur. */ }

const session = reactive(restoreSession(words, saved))
const { favorites, source, writing, favoriteMode, order, progress } = toRefs(session)
const target = computed(() => source.value === 'en' ? 'fr' : 'en')
const results = computed(() => progress.value[target.value])
const history = computed(() => session.history[target.value])
const accepted = computed(() => session.accepted[target.value])
const shuffled = computed(() => order.value !== null)
const deck = computed(() => {
  const list = order.value ?? words
  return favoriteMode.value ? list.filter(w => favorites.value.has(w.en)) : list
})
const position = ref(0)
const current = computed(() => deck.value[position.value])
const studyCard = ref(null)
const wordList = ref(null)
const storageUnavailable = ref(false)
const answered = ref(false)
const promptType = ref('')
const previousIndex = computed(() => {
  const end = history.value.length - Number(answered.value)
  return history.value.findLastIndex((term, index) =>
    index < end && (!favoriteMode.value || favorites.value.has(term)),
  )
})

function nextIndex() {
  return nextExercise(deck.value, results.value, history.value)
}

function show(index) {
  position.value = index
  answered.value = false
  if (writing.value) {
    const previous = results.value.get(current.value.en)
    promptType.value = previous === true ? 'Rappel' : previous === false ? 'À revoir' : 'Nouveau'
  }
  studyCard.value?.reset()
}

const savedIndex = deck.value.findIndex(word => word.en === session.word)
if (writing.value && (savedIndex < 0 || results.value.get(session.word) === true)) show(nextIndex())
else show(Math.max(0, savedIndex))

watch([writing, target], ([isWriting, lang], [, lastLang]) => {
  if (!isWriting) answered.value = false
  else if (lang !== lastLang && !results.value.get(current.value.en)) show(position.value)
  else show(nextIndex())
})

watchEffect(() => {
  // Après correction, une réouverture reprend directement à la question suivante.
  const resume = answered.value ? deck.value[nextIndex()] : current.value
  const data = saveSession({ ...session, word: resume.en })
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
    storageUnavailable.value = false
  } catch {
    storageUnavailable.value = true
  }
})

function recordResult(success) {
  if (!writing.value || answered.value) return
  results.value.set(current.value.en, success)
  rememberExercise(history.value, current.value.en)
  answered.value = true
}

// Le choix porte sur la réponse affichée : il corrige aussi son résultat.
function setAccepted(answer, valid) {
  const term = current.value.en
  const others = (accepted.value.get(term) ?? []).filter(item => item !== normalize(answer))
  if (valid) others.push(normalize(answer))
  if (others.length) accepted.value.set(term, others)
  else accepted.value.delete(term)
  results.value.set(term, valid)
}

function clearProgress() {
  const terms = new Set(deck.value.map(word => word.en))
  for (const lang of ['fr', 'en']) {
    for (const term of terms) progress.value[lang].delete(term)
    session.history[lang] = session.history[lang].filter(term => !terms.has(term))
  }
  show(position.value)
}

function toggleFavorite(word) {
  const active = current.value
  if (favorites.value.has(word.en)) favorites.value.delete(word.en)
  else favorites.value.add(word.en)
  if (favoriteMode.value) {
    if (!favorites.value.size) favoriteMode.value = false
    const index = deck.value.findIndex(w => w.id === active.id)
    if (index >= 0) position.value = index
    else show(writing.value ? nextIndex() : Math.min(position.value, deck.value.length - 1))
  }
}

function selectDeck(onlyFavorites, word) {
  favoriteMode.value = onlyFavorites
  order.value = null
  if (word) show(deck.value.findIndex(w => w.id === word.id))
  else show(writing.value ? nextIndex() : 0)
}

function move(step) {
  if (!writing.value) {
    show((position.value + step + deck.value.length) % deck.value.length)
  } else if (step > 0) {
    if (!answered.value) rememberExercise(history.value, current.value.en)
    show(nextIndex())
  } else {
    // L'ordre de passage en écriture peut différer de l'ordre du CSV.
    if (previousIndex.value < 0) return
    const [term] = history.value.splice(previousIndex.value)
    show(deck.value.findIndex(word => word.en === term))
  }
}

function restart() {
  if (writing.value) history.value.length = 0
  show(writing.value ? nextIndex() : 0)
}

function toggleShuffle() {
  order.value = shuffled.value ? null : shuffle(words)
  restart()
}

function handleKey(event) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing
    || event.target.closest('dialog, input, textarea')) return
  if (event.key === 'ArrowLeft') move(-1)
  else if (event.key === 'ArrowRight') move(1)
  else if (event.key === ' ' && !writing.value && !event.target.closest('button')) {
    studyCard.value.flip()
  } else if (event.key.toLowerCase() === 'f') toggleFavorite(current.value)
  else return
  event.preventDefault()
}

onMounted(() => window.addEventListener('keydown', handleKey))
onUnmounted(() => window.removeEventListener('keydown', handleKey))
</script>

<template>
  <header class="border-b border-line">
    <div class="topbar mx-auto grid items-center">
      <div class="flex items-center gap-2 font-display text-[2rem] leading-none">
        <img src="/vocab.svg" width="43" height="43" alt="" />
        Vocab
      </div>
      <nav class="modes flex rounded-full bg-white p-1.5" aria-label="Mode de révision" @mousedown.prevent>
        <button :aria-pressed="!writing" @click="writing = false">
          <GalleryVerticalEnd :size="19" /> Cartes
        </button>
        <button :aria-pressed="writing" @click="writing = true">
          <PencilLine :size="19" /> Écriture
        </button>
      </nav>
      <div class="flex items-center justify-end gap-2 sm:gap-3" @mousedown.prevent>
        <button class="pill" aria-label="Liste des mots" @click="wordList.open(false)">
          <List :size="20" /> <span class="max-md:hidden">Liste des mots</span>
        </button>
        <button class="pill tabular-nums" :aria-label="`Favoris (${favorites.size})`"
          title="Mes favoris" @click="wordList.open(true)">
          <Star :size="20" fill="#ffca31" stroke-width="2.1" /> {{ favorites.size }}
        </button>
      </div>
    </div>
  </header>

  <main class="workspace mx-auto">
    <div class="flex items-center justify-between gap-2" :class="{ 'mb-6 sm:mb-8': !writing }">
      <div class="flex items-center gap-3">
        <h1 class="relative font-display leading-tight">
          {{ favoriteMode ? 'Mes favoris' : 'Vocabulaire S7' }}
          <svg v-if="!favoriteMode" class="rays" viewBox="0 0 42 46" aria-hidden="true">
            <path d="M5 20Q6 10 10 3M17 25L33 10M23 37L38 34" stroke="currentColor"
              stroke-width="6.5" stroke-linecap="round" fill="none" />
          </svg>
        </h1>
        <button v-if="favoriteMode" class="pill size-9 !p-0" aria-label="Revenir à tous les mots"
          title="Revenir à tous les mots" @click="selectDeck(false, current)">
          <X :size="18" />
        </button>
      </div>
      <button class="pill direction" :aria-label="`${languages[source]} vers ${languages[target]}. Inverser les langues`"
        title="Inverser les langues" @mousedown.prevent @click="source = target">
        <span class="flex items-center gap-2">
          <span :class="['flag', source]"></span>
          <span class="max-sm:hidden">{{ languages[source] }}</span>
        </span>
        <ArrowRightLeft :size="18" />
        <span class="flex items-center gap-2">
          <span :class="['flag', target]"></span>
          <span class="max-sm:hidden">{{ languages[target] }}</span>
        </span>
      </button>
    </div>

    <StudyProgress v-if="writing" :deck :progress :group="target" :favorite-mode="favoriteMode" @clear="clearProgress" />
    <p v-if="writing && storageUnavailable" class="mb-3 text-sm text-red-800" role="status">
      Stockage local indisponible. Ta progression sera perdue à la fermeture de cette page.
    </p>
    <StudyCard ref="studyCard" :word="current" :writing :source :target :languages
      :favorite="favorites.has(current.en)" @favorite="toggleFavorite(current)" @next="move(1)"
      :accepted="accepted.get(current.en)" @result="recordResult" @accept="setAccepted" />

    <!-- Un clic laisse Espace disponible pour la carte. Tab garde le comportement natif des boutons. -->
    <div class="controls grid grid-cols-[1fr_auto_1fr] items-center" @mousedown.prevent>
      <button class="action justify-self-start" :aria-pressed="shuffled" aria-label="Mélanger"
        :title="shuffled ? 'Rétablir l’ordre du fichier' : 'Mélanger'" @click="toggleShuffle">
        <Shuffle :size="20" /><span class="max-sm:hidden">Mélanger</span>
      </button>
      <div class="flex items-center gap-4 sm:gap-7">
        <button class="nav-arrow bg-white disabled:opacity-40" aria-label="Carte précédente"
          :disabled="writing && previousIndex < 0" @click="move(-1)">
          <ArrowLeft />
        </button>
        <div v-if="writing" class="counter text-center !text-sm font-bold text-muted" aria-live="polite">
          {{ promptType }}
        </div>
        <div v-else class="counter text-center font-bold tabular-nums" aria-live="polite">
          {{ position + 1 }} <span class="font-medium text-muted">/ {{ deck.length }}</span>
        </div>
        <button class="nav-arrow bg-ink text-white" aria-label="Carte suivante" @click="move(1)">
          <ArrowRight />
        </button>
      </div>
      <button class="action justify-self-end" aria-label="Recommencer" title="Recommencer"
        @click="restart">
        <RotateCcw :size="20" /><span class="max-sm:hidden">Recommencer</span>
      </button>
    </div>

    <div class="shortcuts hidden items-center justify-center gap-7 text-sm text-muted md:flex">
      <span v-if="writing"><kbd>Entrée</kbd> Vérifier ou continuer</span>
      <template v-else>
        <span><kbd>Espace</kbd> Retourner</span>
        <span><kbd><ArrowLeft :size="14" /></kbd><kbd><ArrowRight :size="14" /></kbd> Naviguer</span>
        <span><kbd>F</kbd> Favori</span>
      </template>
    </div>
  </main>

  <WordList ref="wordList" :words :favorites :results="writing ? results : undefined"
    @favorite="toggleFavorite" @select="selectDeck" />
</template>
