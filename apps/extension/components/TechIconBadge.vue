<!-- SPDX-License-Identifier: MIT -->
<template>
  <span
    class="w-6 h-6 rounded-lg bg-wnx-surface border border-wnx-border flex items-center justify-center text-xs text-wnx-link shrink-0 select-none"
    aria-hidden="true"
  >
    <i class="bi" :class="iconClass" />
  </span>
</template>

<script setup lang="ts">
import type { CategoryId } from '@webnaxx/fingerprints'
import { computed } from 'vue'
import { getTechnologyIconClass } from '~/src/utils/icons'

const props = withDefaults(
  defineProps<{
    name: string
    categories?: CategoryId[]
  }>(),
  {
    categories: () => [],
  },
)

const iconClass = computed(() => getTechnologyIconClass(props.name, props.categories))
</script>
