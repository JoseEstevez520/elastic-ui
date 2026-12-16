<script setup lang="ts">
import { computed } from 'vue'
import { DropdownMenuTrigger } from 'reka-ui'
import { useMenuMode } from './menu.context'

// Anchors the controlled menu to the pointer. Reka positions the content from its trigger
// element; a zero-sized fixed trigger at the pointer is the virtual point.
const mode = useMenuMode()
const point = computed(() => mode?.point.value ?? null)
const style = computed(() => ({
  left: `${point.value?.x ?? 0}px`,
  top: `${point.value?.y ?? 0}px`,
}))
</script>

<template>
  <DropdownMenuTrigger as-child>
    <span
      aria-hidden="true"
      tabindex="-1"
      class="pointer-events-none fixed size-0"
      :style="style"
    />
  </DropdownMenuTrigger>
</template>
