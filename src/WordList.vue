<script setup>
import { computed, ref, nextTick } from 'vue'
import { CircleCheck, RotateCcw, Search, Star, X } from '@lucide/vue'
import { normalize } from './vocabulary.js'

const props = defineProps({ words: Array, favorites: Set, results: Map })
const emit = defineEmits(['select', 'favorite'])
const dialog = ref(null)
const shown = ref(false)
const search = ref(null)
const onlyFavorites = ref(false)
const onlyMistakes = ref(false)
const query = ref('')
const wordsInList = computed(() => onlyFavorites.value
  ? props.words.filter(word => props.favorites.has(word.en))
  : props.words)
const mistakes = computed(() => wordsInList.value.filter(word => props.results?.get(word.en) === false))
const matches = computed(() => {
  const term = normalize(query.value)
  const list = onlyMistakes.value && mistakes.value.length ? mistakes.value : wordsInList.value
  return term ? list.filter(word => normalize(word.en + ' ' + word.fr).includes(term)) : list
})

async function open(favorites) {
  shown.value = true
  onlyFavorites.value = favorites
  onlyMistakes.value = false
  query.value = ''
  await nextTick()
  dialog.value.showModal()
  search.value.focus()
}

function select(word) {
  dialog.value.close()
  emit('select', onlyFavorites.value, word)
}

defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" class="m-auto w-[min(94%,680px)] rounded-3xl bg-paper text-ink shadow-xl"
    aria-labelledby="list-title" @click.self="dialog.close()" @keydown.esc.prevent="dialog.close()"
    @close="shown = false">
    <div v-if="shown" class="flex max-h-[85dvh] flex-col gap-5 p-5 sm:p-8">
      <div class="flex items-center justify-between">
        <h2 id="list-title" class="font-display text-3xl">{{ onlyFavorites ? 'Mes favoris' : 'Liste des mots' }}</h2>
        <button class="pill size-10 !p-0" aria-label="Fermer" @click="dialog.close()"><X :size="20" /></button>
      </div>
      <div class="flex items-center gap-2">
        <label class="flex min-w-0 flex-1 items-center gap-3 rounded-full bg-white px-4 py-3 focus-within:ring-2 focus-within:ring-violet">
          <Search :size="20" />
          <input ref="search" v-model="query" type="search" class="min-w-0 flex-1 outline-none"
            aria-label="Rechercher un mot" placeholder="Rechercher…" />
        </label>
        <button v-if="mistakes.length" class="pill text-amber-900 aria-pressed:bg-amber-200"
          :aria-pressed="onlyMistakes" @click="onlyMistakes = !onlyMistakes">
          {{ mistakes.length }} à revoir
        </button>
      </div>
      <ul :key="String(onlyMistakes) + query" class="divide-y divide-line overflow-y-auto overscroll-contain">
        <li v-for="word in matches" :key="word.id" class="flex items-center">
          <button class="grid min-w-0 flex-1 gap-1 py-3 pr-2 text-left wrap-anywhere hover:text-violet sm:grid-cols-2 sm:gap-4"
            @click="select(word)">
            <strong lang="en">{{ word.en }}</strong>
            <span class="text-muted">{{ word.fr }}</span>
          </button>
          <CircleCheck v-if="results?.get(word.en)" :size="18" class="text-emerald-700"
            role="img" aria-label="Révisé" />
          <RotateCcw v-else-if="results?.has(word.en)" :size="18" class="text-amber-800"
            role="img" aria-label="À revoir" />
          <button class="rounded-full p-2.5 hover:bg-white" :aria-pressed="favorites.has(word.en)"
            :aria-label="`Favori · ${word.en}`" @click="emit('favorite', word)">
            <Star :size="20" :fill="favorites.has(word.en) ? '#ffca31' : 'none'" />
          </button>
        </li>
      </ul>
      <p v-if="!matches.length" class="pb-5 text-center text-muted">
        {{ onlyFavorites && !favorites.size
          ? 'Touche l’étoile d’une carte pour l’ajouter à tes favoris.'
          : 'Aucun mot trouvé.' }}
      </p>
      <button v-if="onlyFavorites && favorites.size" class="primary" @click="select()">
        Réviser mes favoris ({{ favorites.size }})
      </button>
    </div>
  </dialog>
</template>
