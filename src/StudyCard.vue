<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { ArrowRight, CircleCheck, CircleX, RefreshCw, Star, Volume2 } from '@lucide/vue'
import { isCorrect, normalize } from './vocabulary.js'

const props = defineProps({
  word: Object, writing: Boolean, source: String, target: String, languages: Object, favorite: Boolean,
  accepted: { type: Array, default: () => [] },
})
const emit = defineEmits(['accept', 'favorite', 'next', 'result'])
const card = ref(null)
const flipped = ref(false)
const answer = ref('')
const checked = ref(false)
const expected = computed(() => isCorrect(answer.value, props.word[props.target]))
const correct = computed(() => expected.value || props.accepted.includes(normalize(answer.value)))
const language = computed(() => flipped.value ? props.target : props.source)

const faces = computed(() => {
  const sides = props.writing ? [props.source] : [props.source, props.target]
  return sides.map(lang => {
    const text = props.word[lang]
    const longest = Math.max(...text.split(' ').map(part => part.length))
    const size = text.length > 52 ? 'long' : text.length > 26 ? 'phrase' : text.length > 13 ? 'medium' : 'short'
    return { lang, text, longest, size }
  })
})

function focusAction() {
  nextTick(() => card.value?.querySelector('.study:not([inert]) .primary')?.focus({ preventScroll: true }))
}

function reset() {
  flipped.value = false
  answer.value = ''
  checked.value = false
  window.speechSynthesis?.cancel()
  if (props.writing) nextTick(() => card.value?.querySelector('input')?.focus())
}

function flip(event) {
  if (props.writing) return
  flipped.value = !flipped.value
  window.speechSynthesis?.cancel()
  if (event?.detail === 0) focusAction()
}

function check() {
  checked.value = true
  emit('result', correct.value)
  focusAction()
}

function toggleAccepted() {
  emit('accept', answer.value, !correct.value)
  focusAction()
}

const canSpeak = 'speechSynthesis' in window
const speechError = ref(false)
function listen() {
  speechError.value = false
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(props.word[language.value].replaceAll(' / ', ', '))
  utterance.lang = language.value === 'en' ? 'en-GB' : 'fr-FR'
  utterance.rate = 0.9
  utterance.onerror = ({ error }) => {
    if (error === 'canceled' || error === 'interrupted') return
    speechError.value = true
    setTimeout(() => { speechError.value = false }, 3000)
  }
  window.speechSynthesis.speak(utterance)
}

watch(() => [props.source, props.writing, props.word], reset, { immediate: true })
defineExpose({ flip, reset })
</script>

<template>
  <div class="stack">
    <span class="sr-only" aria-live="polite" :lang="language">{{ word[language] }}</span>
    <!-- La carte suivante apparaît directement de face, même si on quitte un verso. -->
    <div ref="card" :key="`${word.id}-${source}-${writing}`" class="card" :class="{ flipped }">
      <article v-for="face in faces" :key="face.lang" class="study"
        :class="{ writing, back: face.lang === target }" :inert="face.lang !== language"
        :aria-hidden="face.lang !== language" @click="flip">
        <svg class="pattern" viewBox="0 0 960 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M-70 223C134 152 140 22 362 -66L-70 -50Z" fill="#fff" opacity=".055" />
          <path d="M-140 501C145 252 295 466 514 309S590 34 832 -75H1178V555Z" fill="#251058" opacity=".075"/>
          <path d="M735 477Q794 149 1017 69" stroke="#fff" stroke-width="128" opacity=".05" fill="none"/>
        </svg>
        <div class="flex items-center justify-between" @mousedown.prevent>
          <div class="relative flex items-center gap-2.5">
            <span class="glass flex items-center gap-2 rounded-full bg-black/15 px-4 font-bold">
              <span :class="['flag', face.lang]"></span>
              {{ languages[face.lang] }}
            </span>
            <button v-if="canSpeak" class="glass tool" aria-label="Écouter la prononciation"
              title="Écouter" @click.stop="listen"><Volume2 :size="21" /></button>
            <span v-if="speechError" role="status" class="absolute top-full mt-1 text-sm">Audio indisponible</span>
          </div>
          <button class="glass tool" :aria-pressed="favorite"
            :aria-label="favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'"
            :title="favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'" @click.stop="emit('favorite')">
            <Star :size="23" :class="favorite && 'fill-[#ffce37] text-[#ffce37]'" />
          </button>
        </div>

        <div class="term-area">
          <div :lang="face.lang" :class="['term', face.size]" :style="{ '--letters': face.longest }">
            {{ face.text }}
          </div>
        </div>

        <button v-if="!writing" class="primary self-center" @click.stop="flip">
          <RefreshCw :size="19" /> {{ face.lang === target ? 'Revoir le mot' : 'Retourner la carte' }}
        </button>
        <form v-else-if="!checked" class="answer" @submit.prevent="check">
          <label for="answer" class="mb-2 block font-semibold">
            Écris la traduction en {{ languages[target].toLowerCase() }}
          </label>
          <div class="flex gap-2 rounded-full bg-white p-1.5 focus-within:ring-2 focus-within:ring-white/50">
            <input id="answer" v-model="answer" type="text" :lang="target" placeholder="Ta réponse…"
              autocomplete="off" autocapitalize="off" autocorrect="off" :spellcheck="false"
              class="min-w-0 flex-1 pl-3 font-medium text-ink outline-none sm:pl-4" />
            <button class="primary" :disabled="!answer.trim()">Vérifier</button>
          </div>
          <button type="button" class="mt-4 text-sm font-medium underline underline-offset-4"
            @click="answer = ''; check()">Je ne sais pas</button>
        </form>
        <div v-else class="answer flex flex-col items-center gap-4">
          <div class="feedback" aria-live="polite">
            <div :class="['flex items-center justify-center gap-2 font-bold', correct ? 'text-emerald-800' : 'text-red-700']">
              <CircleCheck v-if="correct" :size="20" />
              <CircleX v-else :size="20" />
              {{ correct ? 'Bonne réponse !' : answer.trim() ? 'À revoir' : 'Réponse attendue' }}
            </div>
            <span v-if="!correct && answer.trim()" class="text-sm text-muted line-through" :lang="target">{{ answer }}</span>
            <p class="text-lg font-bold" :lang="target">{{ word[target] }}</p>
          </div>
          <button class="primary" @click="emit('next')">Suivant <ArrowRight :size="19" /></button>
          <button v-if="!expected && normalize(answer)" type="button"
            class="text-sm font-medium underline underline-offset-4" @click="toggleAccepted">
            {{ correct ? 'Ne plus accepter cette réponse' : 'Ma réponse était juste' }}
          </button>
        </div>
      </article>
    </div>
  </div>
</template>
