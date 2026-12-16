<script setup lang="ts">
import { Primitive, type PrimitiveProps } from 'reka-ui'
import { useMenuMode } from './menu.context'

/** Internal: the pointer and keyboard trigger of `<Menu context>`. */
const props = withDefaults(defineProps<PrimitiveProps & { disabled?: boolean }>(), { as: 'span' })
const mode = useMenuMode()

function openAtPointer(event: MouseEvent, target: EventTarget | null) {
  if (props.disabled) return
  event.preventDefault()
  let x = event.clientX
  let y = event.clientY
  if (!x && !y) {
    const element = target instanceof Element ? target : event.currentTarget instanceof Element ? event.currentTarget : null
    if (!element) return
    const rect = element.getBoundingClientRect()
    x = rect.left + Math.min(12, rect.width / 2)
    y = rect.top + Math.min(12, rect.height / 2)
  }
  mode?.openAt(x, y)
}

function onKeydown(event: KeyboardEvent) {
  if (props.disabled) return
  if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return
  event.preventDefault()
  const element = event.target instanceof Element ? event.target : event.currentTarget instanceof Element ? event.currentTarget : null
  if (!element) return
  const rect = element.getBoundingClientRect()
  mode?.openAt(
    rect.left + Math.min(24, rect.width / 2),
    rect.top + Math.min(16, rect.height / 2),
  )
}
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    :aria-disabled="disabled || undefined"
    :data-disabled="disabled ? '' : undefined"
    @contextmenu="openAtPointer"
    @keydown="onKeydown"
  >
    <slot />
  </Primitive>
</template>
