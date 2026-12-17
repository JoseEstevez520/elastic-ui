<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { DropdownMenuRoot, useForwardPropsEmits, type DropdownMenuRootEmits, type DropdownMenuRootProps } from 'reka-ui'
import { provideMenuMode } from './menu.context'
import MenuContextAnchor from './MenuContextAnchor.vue'

/**
 * A list of actions that appears from its trigger, like a Popover. Behavior and accessibility
 * (arrow keys, typeahead, submenus, focus, Escape) come from Reka UI.
 *
 * With `context`, its `MenuTrigger` opens it at the pointer on right-click, or from the keyboard
 * with the context-menu key or Shift+F10, instead of on click.
 */
const props = defineProps<DropdownMenuRootProps & { context?: boolean }>()
const emits = defineEmits<DropdownMenuRootEmits>()

const forwarded = useForwardPropsEmits(
  computed(() => {
    const { context: _context, ...rest } = props
    return rest
  }),
  emits,
)

const isContext = computed(() => Boolean(props.context))
const localOpen = ref(false)
watch(
  () => props.open,
  (value) => {
    if (value !== undefined) localOpen.value = value
  },
  { immediate: true },
)
const open = computed({
  get: () => (props.open === undefined ? localOpen.value : props.open),
  set: (value) => {
    localOpen.value = value
    emits('update:open', value)
  },
})

const point = ref<{ x: number; y: number } | null>(null)

function openAt(x: number, y: number) {
  point.value = { x, y }
  open.value = true
}

provideMenuMode({ context: isContext, point, openAt })
</script>

<template>
  <DropdownMenuRoot v-if="!isContext" v-slot="slotProps" v-bind="forwarded">
    <slot v-bind="slotProps" />
  </DropdownMenuRoot>
  <DropdownMenuRoot
    v-else
    v-slot="slotProps"
    :open="open"
    :dir="props.dir"
    :modal="props.modal"
    @update:open="(value) => (open = value)"
  >
    <slot v-bind="slotProps" />
    <MenuContextAnchor />
  </DropdownMenuRoot>
</template>
