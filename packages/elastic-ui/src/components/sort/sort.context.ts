import { inject, provide, type InjectionKey, type Ref } from 'vue'

export interface SortChoice {
  value: string
  label: string
}

export interface SortContext {
  choices: Readonly<Ref<SortChoice[]>>
  /** Tells the Sort an item was placed, so it can report it. */
  place: (item: string, choice: string, correct: boolean) => void
}

const SortContextKey: InjectionKey<SortContext> = Symbol('SortContext')

export function provideSortContext(context: SortContext) {
  provide(SortContextKey, context)
}

export function useSortContext(): SortContext {
  const context = inject(SortContextKey, null)
  if (!context) throw new Error('SortItem must be used inside <Sort>.')
  return context
}
