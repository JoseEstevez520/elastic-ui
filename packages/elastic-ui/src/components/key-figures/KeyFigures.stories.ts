import type { Meta, StoryObj } from '@storybook/vue3-vite'
import KeyFigures from './KeyFigures.vue'

const meta = {
  title: 'Content/KeyFigures',
  component: KeyFigures,
  parameters: { layout: 'padded' },
  decorators: [() => ({ template: '<div class="mx-auto max-w-2xl"><story /></div>' })],
  args: {
    label: 'Cifras clave',
    items: [
      { value: '20 nm', label: 'Hueco sináptico', note: 'Entre dos células.' },
      { value: '120 m/s', label: 'Impulso mielinizado', note: 'El más rápido.' },
      { value: '86 000 M', label: 'Neuronas', note: 'En el cerebro humano.' },
    ],
  },
} satisfies Meta<typeof KeyFigures>
export default meta
type Story = StoryObj<typeof meta>

/** Key figures in flat tonal tiles, responsive from one to three columns. */
export const Default: Story = {}
