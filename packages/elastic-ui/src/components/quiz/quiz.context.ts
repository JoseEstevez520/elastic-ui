import { inject, provide, type InjectionKey, type Ref } from 'vue'

export interface QuizContext {
  /** The options picked so far, in the order they were picked. */
  picked: Ref<string[]>
  /** Whether the right option has been found. */
  solved: Readonly<Ref<boolean>>
  /** The options' values in order, so each knows its letter and its key. */
  ids: Readonly<Ref<string[]>>
  /** Where each option counts itself in, with whether it is the right one. */
  options: Ref<{ value: string; correct: boolean }[]>
  pick: (value: string, correct: boolean) => void
}

const QuizContextKey: InjectionKey<QuizContext> = Symbol('QuizContext')

export function provideQuizContext(context: QuizContext) {
  provide(QuizContextKey, context)
}

export function useQuizContext(): QuizContext {
  const context = inject(QuizContextKey, null)
  if (!context) throw new Error('QuizOption must be used inside <Quiz>.')
  return context
}
