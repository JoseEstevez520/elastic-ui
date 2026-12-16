import { cva, type VariantProps } from 'class-variance-authority'

/**
 * An option is a tray, a tone off what holds it, and takes a tint once picked: the success
 * colour for the right one, the danger colour for a wrong one. Once the right one is found, the
 * ones not picked step back; they can still be opened to read why they were not it.
 */
export const quizOptionVariants = /* @__PURE__ */ cva(
  'rounded-[var(--quiz-radius,var(--radius-lg))] transition-[background-color,opacity] duration-200 ease-out motion-reduce:transition-none',
  {
    variants: {
      state: {
        idle: 'bg-[color:var(--quiz-option-bg,var(--color-bg-subtle))] hover:bg-[color:var(--quiz-option-hover,var(--color-bg-inset))]',
        right: 'bg-[color:color-mix(in_oklab,var(--color-success)_15%,var(--color-bg-subtle))]',
        wrong: 'bg-[color:color-mix(in_oklab,var(--color-danger)_11%,var(--color-bg-subtle))]',
        aside: 'bg-[color:var(--quiz-option-bg,var(--color-bg-subtle))] opacity-55 hover:opacity-80',
      },
    },
    defaultVariants: { state: 'idle' },
  },
)

export type QuizOptionState = NonNullable<VariantProps<typeof quizOptionVariants>['state']>

/** The letter, a glyph in a round mark: filled with the success colour on the right one. */
export const quizMarkVariants = /* @__PURE__ */ cva(
  'grid size-6 flex-none place-items-center rounded-full text-meta font-semibold transition-colors duration-200 ease-out motion-reduce:transition-none',
  {
    variants: {
      state: {
        idle: 'bg-[color:var(--color-bg-inset)] text-fg-secondary',
        right: 'bg-success text-bg',
        wrong: 'bg-[color:color-mix(in_oklab,var(--color-danger)_18%,var(--color-bg-subtle))] text-danger',
        aside: 'bg-[color:var(--color-bg-inset)] text-fg-muted',
      },
    },
    defaultVariants: { state: 'idle' },
  },
)
