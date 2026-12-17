/** One clickable part listed under an image. */
export interface ImagePart {
  /** Stable key for the part; the index is used when left out. */
  key?: string | number
  title: string
  /** One sentence shown when the part is selected. */
  text?: string
}
