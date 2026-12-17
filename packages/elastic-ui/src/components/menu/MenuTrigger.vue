<script setup lang="ts">
import { computed } from 'vue'
import { DropdownMenuTrigger, type DropdownMenuTriggerProps } from 'reka-ui'
import { useMenuMode } from './menu.context'
import MenuContextTrigger from './MenuContextTrigger.vue'

/**
 * Unstyled; use `as-child` to make a Button the trigger. With `<Menu context>` it opens at the
 * pointer on right-click, and with the context-menu key or Shift+F10 from the keyboard.
 */
const props = defineProps<DropdownMenuTriggerProps>()
const mode = useMenuMode()
const trigger = computed(() => (mode?.context.value ? MenuContextTrigger : DropdownMenuTrigger))
</script>

<template>
  <component :is="trigger" v-bind="props">
    <slot />
  </component>
</template>
