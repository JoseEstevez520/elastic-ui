import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Order from './Order.vue'

const steps: Record<string, { text: string; why: string }> = {
  type: { text: 'You type an address in the browser', why: 'Until there is an address, the browser knows neither what to ask nor whom.' },
  send: { text: 'The browser sends the request', why: 'It goes out as soon as the browser knows the address.' },
  route: { text: 'The app looks at the route', why: 'It can only look once the request has arrived.' },
  run: { text: 'It runs the code for that route', why: 'First it needs the route to pick the code.' },
  answer: { text: 'It sends the answer with a status code', why: 'The answer comes from what the code did.' },
}

const meta = {
  title: 'Learning/Order',
  component: Order,
  args: { items: Object.keys(steps) },
  render: (args) => ({
    components: { Order },
    setup: () => ({ args, steps }),
    template: `
      <div class="max-w-xl">
        <Order v-bind="args" label="The journey of a request">
          <template #default="{ value }">{{ steps[value].text }}</template>
          <template #why="{ value }">{{ steps[value].why }}</template>
        </Order>
      </div>`,
  }),
} satisfies Meta<typeof Order>

export default meta
type Story = StoryObj<typeof meta>

/** Shuffled steps, moved by their grip (or Alt with the arrows). Checking settles the ones in place and marks the rest, with the first one's reason. */
export const Default: Story = {}

/** Three steps of code, in a monospaced face. */
export const Code: Story = {
  args: { items: ['a', 'b', 'c'] },
  render: (args) => ({
    components: { Order },
    setup: () => ({ args, lines: { a: 'System.out.println("Hello");', b: 'System.out.println("I am Ana");', c: 'System.out.println("Bye");' } }),
    template: `
      <div class="max-w-xl">
        <Order v-bind="args" label="Print Hello, I am Ana, Bye">
          <template #default="{ value }"><code class="font-mono text-ui">{{ lines[value] }}</code></template>
        </Order>
      </div>`,
  }),
}
