<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const message = computed(() =>
  props.error.statusCode === 404
    ? 'Page not found.'
    : 'Something went wrong.',
)
</script>

<template>
  <NuxtLayout>
  <main class="px-[6vw] pt-32">
    <h1>{{ error.statusCode }}</h1>
    <p>{{ message }}</p>
    <button @click="clearError({ redirect: '/' })">Go home</button>
  </main>
  </NuxtLayout>
</template>
