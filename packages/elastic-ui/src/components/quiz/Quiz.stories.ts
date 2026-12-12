import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import CodeBlock from '../code-block/CodeBlock.vue'
import Quiz from './Quiz.vue'
import QuizOption from './QuizOption.vue'

const meta = {
  title: 'Learning/Quiz',
  component: Quiz,
  render: () => ({
    components: { Quiz, QuizOption },
    template: `
      <div class="max-w-xl">
        <p class="mb-3 text-copy font-medium text-fg">You open /prices and see a 404. What happened?</p>
        <Quiz label="You open /prices and see a 404. What happened?">
          <QuizOption>No program is waiting on port 8080<template #why>Then there would be no answer at all. Someone sent that 404.</template></QuizOption>
          <QuizOption correct>The server answers that it can't find what was asked for<template #why>A 404 means what was asked for wasn't found.</template></QuizOption>
          <QuizOption>The browser never sent the request<template #why>The 404 is an answer, and there is only an answer if there was a request.</template></QuizOption>
          <QuizOption>It all went well and the page is empty<template #why>When it goes well, the status is 200.</template></QuizOption>
        </Quiz>
      </div>`,
  }),
} satisfies Meta<typeof Quiz>

export default meta
type Story = StoryObj<typeof meta>

/** One right answer among four. A wrong pick shakes and says why; the right one sets the others aside, still there to read. Letters pick from the keyboard. */
export const Default: Story = {}

/** Predicting: the code above, the outputs as options in a monospaced face. */
export const Predict: Story = {
  render: () => ({
    components: { Quiz, QuizOption, CodeBlock },
    setup: () => ({ code: 'System.out.println("2 + 2");\nSystem.out.println("End");' }),
    template: `
      <div class="max-w-xl">
        <p class="mb-3 text-copy font-medium text-fg">What does it print?</p>
        <CodeBlock :code="code" language="java" class="mb-3" />
        <Quiz label="What does it print?" class="sm:grid-cols-3">
          <QuizOption mono correct>{{ '2 + 2\\nEnd' }}<template #why>Between quotes it is text, written as it is.</template></QuizOption>
          <QuizOption mono>{{ '4\\nEnd' }}<template #why>Nothing between quotes is calculated.</template></QuizOption>
          <QuizOption mono>End<template #why>Two instructions write, so two lines come out.</template></QuizOption>
        </Quiz>
      </div>`,
  }),
}

/** Long answers wrap, the letter staying on the first line's height; on a phone it is one column. */
export const LongText: Story = {
  render: () => ({
    components: { Quiz, QuizOption },
    template: `
      <div class="max-w-md">
        <Quiz label="Which one is a framework?">
          <QuizOption>Code someone already wrote that your code calls whenever it needs it, at the moment it chooses, and only then<template #why>That is a library: you call it.</template></QuizOption>
          <QuizOption correct>A program already put together that calls your code when its moment comes<template #why>A framework calls you: you write what, it decides when.</template></QuizOption>
        </Quiz>
      </div>`,
  }),
}

/** Bound to a state already answered: solved from the start, as when a page comes back. */
export const Answered: Story = {
  render: () => ({
    components: { Quiz, QuizOption },
    setup: () => ({ picked: ref(['a', 'b']) }),
    template: `
      <div class="max-w-xl">
        <Quiz v-model="picked" label="Library or framework?">
          <QuizOption value="a">A library<template #why>A library is called by your code.</template></QuizOption>
          <QuizOption value="b" correct>A framework<template #why>It calls your code.</template></QuizOption>
          <QuizOption value="c">A default value<template #why>That is a setting, not code.</template></QuizOption>
        </Quiz>
      </div>`,
  }),
}

/** Two on one page: each keeps its own picks and keys. */
export const Two: Story = {
  render: () => ({
    components: { Quiz, QuizOption },
    template: `
      <div class="grid max-w-xl gap-8">
        <Quiz label="First">
          <QuizOption correct>Right</QuizOption>
          <QuizOption>Wrong</QuizOption>
        </Quiz>
        <Quiz label="Second">
          <QuizOption>Wrong</QuizOption>
          <QuizOption correct>Right</QuizOption>
        </Quiz>
      </div>`,
  }),
}
