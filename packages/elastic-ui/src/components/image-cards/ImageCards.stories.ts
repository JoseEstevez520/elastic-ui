import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ImageCards from './ImageCards.vue'

const ITEMS = [
  {
    image: 'https://upload.wikimedia.org/wikipedia/commons/a/a6/Chemical_synapse_schema.jpg',
    title: 'Cruzar el hueco',
    text: 'Las vesículas liberan neurotransmisores sobre la célula siguiente.',
    credit: 'Christy Krames, NIH · dominio público',
  },
  {
    image: 'https://upload.wikimedia.org/wikipedia/commons/8/89/Brain_autopsy_lateral_view.jpg',
    title: 'El órgano entero',
    text: 'Alrededor de 86 000 millones de neuronas.',
    credit: 'Jensflorian · CC BY-SA 4.0',
  },
]

const meta = {
  title: 'Content/ImageCards',
  component: ImageCards,
  parameters: { layout: 'padded' },
  decorators: [() => ({ template: '<div class="mx-auto max-w-3xl"><story /></div>' })],
  args: { items: ITEMS, label: 'Imágenes de la vista' },
} satisfies Meta<typeof ImageCards>
export default meta
type Story = StoryObj<typeof meta>

/** A grid of real image cards with titles, captions and credits. */
export const Default: Story = {}

/** One column on a phone, three on a wide screen. */
export const ThreeColumns: Story = {
  args: {
    columns: 3,
    items: [
      ...ITEMS,
      {
        image: 'https://upload.wikimedia.org/wikipedia/commons/c/ca/Glial_Cell_Types.png',
        title: 'Células de soporte',
        credit: 'Holly Fischer · CC BY 3.0',
      },
    ],
  },
}
