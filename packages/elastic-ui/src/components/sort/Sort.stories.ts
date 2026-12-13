import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Sort from './Sort.vue'
import SortItem from './SortItem.vue'

const choices = [
  { value: 'done', label: 'Already done' },
  { value: 'you', label: 'You write it' },
]

const meta = {
  title: 'Learning/Sort',
  component: Sort,
  args: { choices },
  render: () => ({
    components: { Sort, SortItem },
    setup: () => ({ choices }),
    template: `
      <div class="max-w-2xl">
        <Sort :choices="choices" label="Who does it?">
          <SortItem answer="done">Read the request and find its route<template #why>It is the same in every web app: Spring does it.</template></SortItem>
          <SortItem answer="you">Say that /bye is handled by a piece of your code<template #why>Spring calls your code, but you tell it when.</template></SortItem>
          <SortItem answer="done">Have a web server waiting on the port<template #why>Spring Boot brings it inside your app.</template></SortItem>
          <SortItem answer="you">Write the text "See you"<template #why>The content is your app's: nobody else knows it.</template></SortItem>
        </Sort>
      </div>`,
  }),
} satisfies Meta<typeof Sort>

export default meta
type Story = StoryObj<typeof meta>

/** Each statement and the kinds beside it. A wrong kind shakes and opens why; the right one settles the statement. */
export const Default: Story = {}

/** Three kinds with short names, and code in the statements. */
export const ThreeKinds: Story = {
  render: () => ({
    components: { Sort, SortItem },
    setup: () => ({ choices: [{ value: 'blank', label: '@NotBlank' }, { value: 'size', label: '@Size' }, { value: 'min', label: '@Min' }] }),
    template: `
      <div class="max-w-2xl">
        <Sort :choices="choices" label="Which rule?">
          <SortItem answer="blank">The name is required<template #why>It is a text that can't be empty.</template></SortItem>
          <SortItem answer="size">The password has 3 to 10 letters<template #why>It measures the length.</template></SortItem>
          <SortItem answer="min">At least one unit<template #why>It is a number with a minimum.</template></SortItem>
        </Sort>
      </div>`,
  }),
}

/** Long statements and long kinds: the kinds drop below the statement instead of squeezing it. */
export const Long: Story = {
  render: () => ({
    components: { Sort, SortItem },
    setup: () => ({ choices: [{ value: 'req', label: 'The request' }, { value: 'res', label: 'The response' }] }),
    template: `
      <div class="max-w-md">
        <Sort :choices="choices" label="Request or response?">
          <SortItem answer="res">Carries the HTML the browser is going to draw on the screen<template #why>The HTML is what the server sends back.</template></SortItem>
          <SortItem answer="req">Says which route is wanted<template #why>The route is what is asked for.</template></SortItem>
        </Sort>
      </div>`,
  }),
}
