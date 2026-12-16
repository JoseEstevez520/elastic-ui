import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Video from './Video.vue'

const CLIP = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'

const meta = {
  title: 'Content/Video',
  component: Video,
  args: { src: CLIP },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Video>

export default meta
type Story = StoryObj<typeof meta>

/** A clip played in place: native controls, metadata only until play, and its title and line under it. */
export const Default: Story = {
  render: () => ({
    components: { Video },
    template: `
      <div class="mx-auto max-w-xl">
        <Video src="${CLIP}" title="A flower opening" meta="0:16 · MP4" />
      </div>`,
  }),
}

/** Without a title or line, only the frame; give it a `label` to name it for screen readers. */
export const FrameOnly: Story = {
  render: () => ({
    components: { Video },
    template: `
      <div class="mx-auto max-w-xl">
        <Video src="${CLIP}" label="A flower opening" />
      </div>`,
  }),
}

/** A portrait clip stays inside the 16:9 frame instead of stretching. */
export const Portrait: Story = {
  render: () => ({
    components: { Video },
    template: `
      <div class="mx-auto max-w-xl">
        <Video
          src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm"
          title="A tall clip"
          meta="WebM"
        />
      </div>`,
  }),
}

/** On a phone it keeps the column's width. */
export const PhoneWidth: Story = {
  ...Default,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
}

export const Dark: Story = {
  ...Default,
  globals: { theme: 'dark' },
}
