// Native lazy loading can run several screens ahead. Keep large galleries
// within one short scroll of the viewport. Disconnect after the first use.
export function whenNear(element: Element, run: () => void, margin = '280px 0px') {
  if (!('IntersectionObserver' in window)) return run()
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return
    observer.disconnect()
    run()
  }, {rootMargin: margin})
  observer.observe(element)
}

export function loadPicture(image: HTMLImageElement) {
  const src = image.dataset.src
  if (!src) return
  // A deep link or a very fast tap can select a different frame first.
  if (!image.hasAttribute('src')) {
    image.decoding = 'async'
    image.src = src
  }
  delete image.dataset.src
}

export function lazyPictures(root: ParentNode = document) {
  const images = root.querySelectorAll<HTMLImageElement>('img[data-src]')
  if (!images.length) return
  if (!('IntersectionObserver' in window)) return images.forEach(loadPicture)
  // scrollMargin also warms the next column in horizontally clipped rails.
  // Engines without that option still observe the visible cells normally.
  const options = {rootMargin: '280px 0px', scrollMargin: '0px 240px'}
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      observer.unobserve(entry.target)
      loadPicture(entry.target as HTMLImageElement)
    }
  }, options)
  images.forEach(image => {
    image.loading = 'lazy'
    observer.observe(image)
  })
}
