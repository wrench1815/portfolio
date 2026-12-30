<script setup lang="ts">
// A row of links with one highlight that slides to the active item.
import type { Component } from 'vue'

const props = defineProps<{
  items: { id: string; label: string; icon?: Component }[]
  activeId: string
  stacked?: boolean
}>()

const emit = defineEmits<{ select: [id: string] }>()

const itemEls = ref<HTMLElement[]>([])
const hl = reactive({ x: 0, w: 0, on: false })

function place(activeId: string, items: { id: string }[]) {
  const el = itemEls.value[items.findIndex((i) => i.id === activeId)]
  hl.on = !!el
  if (el) {
    hl.x = el.offsetLeft
    hl.w = el.offsetWidth
  }
}

onMounted(() => {
  place(props.activeId, props.items)
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => window.removeEventListener('resize', onResize))
const onResize = () => place(props.activeId, props.items)
watch(() => props.activeId, (id) => place(id, props.items))
</script>

<template>
  <ul class="relative flex items-center">
    <span
      aria-hidden="true"
      class="absolute inset-y-0 left-0 rounded-full bg-muted transition-[transform,width,opacity] duration-300 ease-out"
      :class="hl.on ? 'opacity-100' : 'opacity-0'"
      :style="{ width: `${hl.w}px`, transform: `translateX(${hl.x}px)` }"
    />
    <li v-for="item in items" :key="item.id" :ref="(el) => { if (el) itemEls[items.indexOf(item)] = el as HTMLElement }" class="relative">
      <a
        :href="`/#${item.id}`"
        @click.prevent.stop="emit('select', item.id)"
        class="flex items-center gap-0.5 whitespace-nowrap rounded-full px-3 py-2 transition-colors"
        :class="[
          stacked ? 'flex-col px-3 py-1.5 text-[10px] leading-tight' : 'text-sm',
          activeId === item.id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
        ]"
      >
        <component :is="item.icon" v-if="item.icon && stacked" class="size-[18px]" />
        {{ item.label }}
      </a>
    </li>
  </ul>
</template>
