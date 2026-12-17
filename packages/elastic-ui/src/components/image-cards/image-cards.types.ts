/** One image card in an `ImageCards` grid. */
export interface ImageCardItem {
  key?: string | number
  image: string
  alt?: string
  title: string
  text?: string
  credit?: string
  href?: string
}
