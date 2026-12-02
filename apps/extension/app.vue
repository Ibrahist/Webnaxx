<!-- SPDX-License-Identifier: MIT -->
<template>
  <div
    :data-theme="store.theme"
    class="min-h-screen bg-wnx-bg text-wnx-text font-sans transition-colors duration-150"
  >
    <NuxtPage />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useExtensionStore } from '~/stores/extension'

const store = useExtensionStore()

onMounted(async () => {
  await store.hydrate()
})
</script>
