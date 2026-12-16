import { inject, provide, type ComputedRef, type InjectionKey, type Ref } from 'vue'

export interface MenuModeContext {
  context: ComputedRef<boolean>
  point: Ref<{ x: number; y: number } | null>
  openAt: (x: number, y: number) => void
}

const MenuModeKey: InjectionKey<MenuModeContext> = Symbol('MenuMode')

export function provideMenuMode(mode: MenuModeContext) {
  provide(MenuModeKey, mode)
}

export function useMenuMode(): MenuModeContext | null {
  return inject(MenuModeKey, null)
}
