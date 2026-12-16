import { inject, provide, type InjectionKey, type Ref } from 'vue'

export type GapState = '' | 'right' | 'wrong'

export interface CodeGapEntry {
  name: string
  accept: readonly string[] | RegExp
  why?: string
}

export interface CodeGapsContext {
  /** The gaps in the order they appear, as they count themselves in. */
  gaps: Ref<CodeGapEntry[]>
  typed: Ref<Record<string, string>>
  states: Ref<Record<string, GapState>>
  /** Enter in a gap: on to the next one still open, or check from the last. */
  advance: (name: string) => void
}

const CodeGapsContextKey: InjectionKey<CodeGapsContext> = Symbol('CodeGapsContext')

export function provideCodeGapsContext(context: CodeGapsContext) {
  provide(CodeGapsContextKey, context)
}

export function useCodeGapsContext(): CodeGapsContext {
  const context = inject(CodeGapsContextKey, null)
  if (!context) throw new Error('CodeGap must be used inside <CodeGaps>.')
  return context
}

/**
 * What was typed against what a gap takes: spaces at the ends and doubled ones don't count, and
 * against an answer written without spaces (`a[i]`, `8(2x+7)^3`) none do. A RegExp takes free text.
 */
export function gapIsRight(typed: string | undefined, accept: readonly string[] | RegExp): boolean {
  const clean = String(typed ?? '').trim().replace(/\s+/g, ' ')
  if (accept instanceof RegExp) return accept.test(clean)
  const tight = clean.replace(/ /g, '')
  return accept.some((a) => a === clean || (!/\s/.test(a) && a === tight))
}
