import type { Meta, StoryObj } from '@storybook/vue3-vite'
import CodeBlock from '../code-block/CodeBlock.vue'
import CodeGap from './CodeGap.vue'
import CodeGaps from './CodeGaps.vue'

const meta = {
  title: 'Learning/CodeGaps',
  component: CodeGaps,
  render: () => ({
    components: { CodeGaps, CodeGap, CodeBlock },
    setup: () => ({ code: '@GetMapping("/bye")\npublic String bye() {\n    return "See you";\n}' }),
    template: `
      <div class="max-w-xl">
        <p class="mb-3 text-copy font-medium text-fg">Make /bye answer "See you".</p>
        <CodeGaps label="Make /bye answer">
          <CodeBlock :code="code" title="ByeController.java" wrap>
            <span class="block">@<CodeGap name="a" :accept="['GetMapping']" why="It answers a GET: the annotation is named after the method." :width="10" />("/bye")</span>
            <span class="block">public String bye() {</span>
            <span class="block whitespace-pre">{{ '    return ' }}<CodeGap name="b" :accept="['&quot;See you&quot;']" why="It is text: between double quotes." :width="9" />;</span>
            <span class="block">}</span>
          </CodeBlock>
        </CodeGaps>
      </div>`,
  }),
} satisfies Meta<typeof CodeGaps>

export default meta
type Story = StoryObj<typeof meta>

/** Gaps typed in place (each line of code its own block, as a project colouring it lays it out), in the code's face. Enter goes to the next one; checking marks the wrong ones and says why for the first. */
export const Default: Story = {}

/** One gap that takes free text, matched by a pattern. */
export const FreeText: Story = {
  render: () => ({
    components: { CodeGaps, CodeGap, CodeBlock },
    setup: () => ({ any: /^\w+$/ }),
    template: `
      <div class="max-w-xl">
        <CodeGaps label="Name the variable">
          <CodeBlock code="int total = 0;" language="java">int <CodeGap name="v" :accept="any" why="A name is letters and digits, no spaces." /> = 0;</CodeBlock>
        </CodeGaps>
      </div>`,
  }),
}
