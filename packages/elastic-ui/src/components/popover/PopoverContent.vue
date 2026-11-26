<script setup lang="ts">
import {
  PopoverContent,
  PopoverPortal,
  useForwardPropsEmits,
  type PopoverContentEmits,
  type PopoverContentProps,
} from 'reka-ui'
import { onBeforeUnmount, ref, useId, useTemplateRef, watch, type HTMLAttributes, type StyleValue } from 'vue'
import { cn } from '../../utils/cn'
import { useDelegatedProps } from '../../utils/useDelegatedProps'
import {
  floatingPanelClass,
  popoverContentClass,
  popoverFluidClass,
  popoverMorphBodyClass,
  popoverMorphContentClass,
} from './popover.variants'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    PopoverContentProps & {
      /** On a phone, the panel fills the screen's width, less its margin on each side. */
      fluid?: boolean
      /** Smoothly transition width and measured height as content grows or changes steps. */
      morph?: boolean
      class?: HTMLAttributes['class']
    }
  >(),
  {
    sideOffset: 8,
    // Keeps the panel off the screen's edges on a phone.
    collisionPadding: 16,
  },
)
const emits = defineEmits<PopoverContentEmits>()
const owner = useId()
function keepSelectionActions(event: { target: EventTarget | null; preventDefault: () => void }) {
  const actions = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-selection-owner]') : null
  if (actions?.dataset.selectionOwner === owner) event.preventDefault()
}

const body = useTemplateRef<HTMLElement>('body')
const morphHeight = ref<number>()
let observer: ResizeObserver | undefined

watch(
  () => (props.morph ? body.value : null),
  (el) => {
    observer?.disconnect()
    observer = undefined
    if (!el) {
      morphHeight.value = undefined
      return
    }
    const measure = () => {
      morphHeight.value = el.offsetHeight + 2
    }
    measure()
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure)
      observer.observe(el)
    }
  },
  { immediate: true },
)
onBeforeUnmount(() => observer?.disconnect())

const delegated = useDelegatedProps(props, 'fluid', 'morph')
const forwarded = useForwardPropsEmits(delegated, emits)
</script>

<template>
  <PopoverPortal>
    <PopoverContent
      v-bind="{ ...forwarded, ...$attrs }"
      :data-elastic-popover="owner"
      :style="[($attrs.style as StyleValue), morph && morphHeight ? { height: `${morphHeight}px` } : undefined]"
      @interact-outside="keepSelectionActions"
      :class="cn(floatingPanelClass, popoverContentClass, fluid && popoverFluidClass, morph && popoverMorphContentClass, props.class)"
    >
      <!-- Its own element: the wave animates the content, and on the panel it would replace the
           panel's own entrance. Comes in as the panel appears, as Select's options do. -->
      <div
        ref="body"
        :class="cn('stagger-children [--stagger-delay:0.05s]', morph && popoverMorphBodyClass, morph && fluid && popoverFluidClass)"
      >
        <slot />
      </div>
    </PopoverContent>
  </PopoverPortal>
</template>
