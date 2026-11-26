<script setup lang="ts">
import { PopoverAnchor, type PopoverAnchorProps } from 'reka-ui'

/** A real or virtual anchor, such as the Range of selected text. */
const props = defineProps<PopoverAnchorProps>()
</script>

<template>
  <PopoverAnchor v-bind="props"><slot /></PopoverAnchor>
</template>
