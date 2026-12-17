import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import ImageParts from './ImageParts.vue'

const PARTS = [
  { title: 'Dendritas', text: 'Reciben las señales de otras neuronas.' },
  { title: 'Cuerpo celular', text: 'Suma todo lo que llega.' },
  { title: 'Axón', text: 'Lleva el impulso lejos del cuerpo celular.' },
]

const meta = {
  title: 'Content/ImageParts',
  component: ImageParts,
  parameters: { layout: 'padded' },
  decorators: [() => ({ template: '<div class="mx-auto max-w-2xl"><story /></div>' })],
  args: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/1/10/Blausen_0657_MultipolarNeuron.png',
    alt: 'Diagrama de una neurona multipolar',
    parts: PARTS,
    caption: 'Una neurona multipolar.',
    credit: 'Blausen Medical · CC BY 3.0',
    creditHref: 'https://commons.wikimedia.org/wiki/File:Blausen_0657_MultipolarNeuron.png',
    label: 'Partes de la neurona',
  },
} satisfies Meta<typeof ImageParts>
export default meta
type Story = StoryObj<typeof meta>

/** A real image with its parts as buttons under it; press one to see its sentence. */
export const Default: Story = {
  render: (args) => ({
    components: { ImageParts },
    setup: () => ({ args, selected: ref<number | null>(0) }),
    template: '<ImageParts v-bind="args" v-model:selected="selected" />',
  }),
}

/** No parts: just the image, caption and credit. */
export const Plain: Story = {
  args: { parts: [] },
  render: (args) => ({
    components: { ImageParts },
    setup: () => ({ args }),
    template: '<ImageParts v-bind="args" />',
  }),
}
