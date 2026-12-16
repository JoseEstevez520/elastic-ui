<script setup lang="ts">
import { computed, onBeforeUnmount, useId, useSlots, watch, type Component, type HTMLAttributes } from 'vue'
import { cn } from '../../utils/cn'
import { useLink, type LinkTo } from '../../utils/link'
import { Passthrough } from '../../utils/Passthrough'
import { textOf } from '../../utils/textOf'
import SidebarTypewriter from '../sidebar/SidebarTypewriter.vue'
import Tooltip from '../tooltip/Tooltip.vue'
import { useNavTreeContext, useNavTreeGroupContext, useNavTreePlacement } from './nav-tree.context'
import NavTreeCount from './NavTreeCount.vue'
import NavTreeMark from './NavTreeMark.vue'
import { navTreeIconClass, navTreeLabelVariants, navTreeRowClass, navTreeStaticRowClass } from './nav-tree.variants'

const props = defineProps<{
  /** Identifies the item; it is active while it equals the NavTree's `v-model`. */
  value: string
  /** Renders a link; without it (or `to`) the item is a button. Ignored in a `selectable` tree. */
  href?: string
  /** Renders the app's RouterLink to this location, so navigating never reloads the page. */
  to?: LinkTo
  /** The link component to render, such as NuxtLink, given `to` or `href`. */
  as?: string | Component
  /** Shown before the label, and alone when a Sidebar folds to its rail. */
  icon?: Component
  /** Says what a change did to the row: a small icon after the label, and the word for screen readers. */
  mark?: 'new' | 'moved'
  /** A quiet number after the label (`9+` past nine), a dot on the icon in a folded Sidebar. Hidden at 0 or unset. */
  count?: number
  class?: HTMLAttributes['class']
}>()

const tree = useNavTreeContext()
const group = useNavTreeGroupContext()
const { sidebar, railed, placement } = useNavTreePlacement()
// A plain-text label in a sidebar is erased and written back letter by letter. It is read on
// every render, not cached in a computed: the slot is a function, not reactive state, so a
// computed would keep the first label after the parent hands in a new one.
const slots = useSlots()
const label = () => (sidebar ? textOf(slots.default) : undefined)
const hasActions = computed(() => Boolean(slots.actions) && !railed.value)
const index = tree.nextIndex()

// In a tree to pick from the item is an option, never a link.
const anyLink = useLink(props)
const link = computed(() => (tree.selectable.value || tree.isStatic.value ? undefined : anyLink.value))
const active = computed(() => tree.active.value === props.value)
const rowId = useId()
const level = (group?.level ?? 0) + 1

function onKeydown(event: KeyboardEvent) {
  if (!tree.selectable.value || event.key !== 'ArrowLeft' || !group) return
  event.preventDefault()
  group.focusHeader()
}

// The active item is never left hidden inside a folded group.
watch(active, (isActive) => isActive && group?.reveal(), { immediate: true })
// Groups count the active item inside them only on a change, so an item that was never active
// never takes a count away.
watch(
  active,
  (isActive, wasActive) => {
    if (isActive !== !!wasActive) group?.holdActive(isActive)
  },
  { immediate: true },
)
onBeforeUnmount(() => active.value && group?.holdActive(false))
</script>

<template>
  <li :role="tree.selectable.value ? 'none' : undefined" class="group/nav-item relative">
    <!-- In a sidebar folded to its rail only the icon shows; the label comes back as a tooltip. -->
    <component :is="sidebar ? Tooltip : Passthrough" side="right" :disabled="!railed">
      <component
        :is="tree.isStatic.value ? 'div' : (link?.is ?? 'button')"
        v-bind="link?.attrs"
        :id="rowId"
        :type="tree.isStatic.value || link ? undefined : 'button'"
        :role="tree.selectable.value ? 'treeitem' : undefined"
        :aria-selected="tree.selectable.value ? active : undefined"
        :aria-level="tree.selectable.value ? level : undefined"
        :tabindex="tree.tabIndex(rowId, active, index)"
        :aria-current="active && !tree.selectable.value ? (link ? 'page' : 'true') : undefined"
        data-nav-tree-item
        :data-nav-tree-active="(active && !group?.railedAway.value) || undefined"
        :class="cn(tree.isStatic.value ? navTreeStaticRowClass : navTreeRowClass, active && 'text-fg', hasActions && 'min-h-10 pr-10', props.class)"
        @click="!tree.isStatic.value && tree.select(value)"
        @keydown="onKeydown"
      >
        <component :is="icon" v-if="icon" aria-hidden="true" :class="navTreeIconClass" />
        <span :class="navTreeLabelVariants({ placement, fade: !label() })">
          <SidebarTypewriter v-if="label()" :text="label()!" :shown="!railed" :index="index" />
          <slot v-else />
        </span>
        <NavTreeMark v-if="mark" v-show="!railed" :mark="mark" />
        <NavTreeCount v-if="count && count > 0" :count="count" :railed="railed" />
      </component>
      <template #content><slot /></template>
    </component>
    <!-- Row actions sit beside the link, not inside it: quiet until pointed at or focused. -->
    <div
      v-if="hasActions"
      class="absolute inset-y-0 right-0 flex items-center pr-1 opacity-0 pointer-events-none transition-opacity duration-150 group-hover/nav-item:pointer-events-auto group-hover/nav-item:opacity-100 group-focus-within/nav-item:pointer-events-auto group-focus-within/nav-item:opacity-100 [@media(pointer:coarse)]:pointer-events-auto [@media(pointer:coarse)]:opacity-100"
    >
      <slot name="actions" />
    </div>
  </li>
</template>
