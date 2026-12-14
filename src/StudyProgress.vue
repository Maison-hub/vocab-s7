<script setup>
import { computed, ref } from 'vue'
import { ChevronRight, X } from '@lucide/vue'
import { summarize } from './progress.js'

const props = defineProps({ deck: Array, progress: Object, group: String, favoriteMode: Boolean })
const emit = defineEmits(['clear'])
const dialog = ref(null)
const confirming = ref(false)

const labels = { fr: 'Écriture en français', en: 'Écriture en anglais' }
const stats = computed(() => Object.keys(labels).map(key => ({
  key, ...summarize(props.deck, props.progress[key]),
})))
const active = computed(() => stats.value.find(item => item.key === props.group))
const unit = computed(() => active.value.done === 1 ? 'mot réussi' : 'mots réussis')
const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 1 })

function clearProgress() {
  emit('clear')
  dialog.value.close()
}
</script>

<template>
  <button class="progress-strip" aria-haspopup="dialog" title="Voir ma progression"
    @mousedown.prevent @click="dialog.showModal()">
    <span aria-live="polite">
      <strong>{{ active.done }} / {{ active.total }}</strong> {{ unit }}
      <span v-if="active.retry" class="text-amber-800"> · {{ active.retry }} à revoir</span>
    </span>
    <span class="track" aria-hidden="true">
      <span :style="{ width: active.ratio * 100 + '%' }"></span>
    </span>
    <span class="flex items-center gap-1 font-bold">
      {{ percent.format(active.ratio) }} <ChevronRight :size="16" />
    </span>
  </button>

  <dialog ref="dialog" aria-labelledby="progress-title" class="m-auto w-[min(92%,460px)] rounded-3xl bg-paper text-ink shadow-xl"
    @click.self="dialog.close()" @close="confirming = false">
    <div class="p-6 sm:p-8">
      <div class="mb-5 flex items-center justify-between gap-2">
        <h2 id="progress-title" class="font-display text-3xl">Ma progression</h2>
        <button class="pill size-10 !p-0" aria-label="Fermer" @click="dialog.close()"><X :size="20" /></button>
      </div>
      <template v-if="!confirming">
        <p v-if="favoriteMode" class="mb-4 text-sm text-muted">Mes favoris uniquement</p>
        <div v-for="item in stats" :key="item.key" class="mb-6">
          <div class="mb-2 flex items-center justify-between gap-2 text-sm sm:text-base">
            <strong>{{ labels[item.key] }}</strong>
            <span class="tabular-nums">{{ item.done }} / {{ item.total }}</span>
          </div>
          <div class="track"><span :style="{ width: item.ratio * 100 + '%' }"></span></div>
          <p v-if="item.retry" class="mt-1 text-sm text-amber-800">{{ item.retry }} à revoir</p>
        </div>
        <p class="text-sm text-muted">
          Après quatre questions, un mot déjà réussi revient en rappel. Seule ta dernière réponse compte dans chaque langue.
        </p>
        <button v-if="stats.some(item => item.done || item.retry)" class="mt-5 text-sm font-semibold underline underline-offset-4"
          @click="confirming = true">Réinitialiser la progression</button>
      </template>
      <template v-else>
        <p>Effacer les résultats {{ favoriteMode ? 'des mots favoris' : 'de tous les mots' }} dans les deux langues ?</p>
        <p class="mt-2 text-sm text-muted">Tes favoris et ta position seront conservés.</p>
        <div class="mt-6 flex justify-end gap-3">
          <button class="pill" @click="confirming = false">Annuler</button>
          <button class="pill bg-red-700 text-white hover:bg-red-800" @click="clearProgress">Effacer</button>
        </div>
      </template>
    </div>
  </dialog>
</template>
