<!-- SPDX-License-Identifier: MIT -->
<template>
  <span
    class="w-6 h-6 rounded-lg bg-wnx-surface border border-wnx-border flex items-center justify-center text-[10px] font-bold text-wnx-link shrink-0 select-none"
    aria-hidden="true"
  >
    {{ monogram }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  name: string
}>()

const monogram = computed(() => {
  const words = props.name
    .trim()
    .split(/[\s.-]+/)
    .filter(Boolean)
  if (words.length >= 2) {
    return `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase()
  }
  return props.name.slice(0, 2).toUpperCase()
})
</script>
