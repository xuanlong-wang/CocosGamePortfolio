// Keep each stagger local. A long section or a fast navigation jump must not
// make the reader wait for animations that started further up the page.
const groups = [
  '#works :is(.wx-collections, .wx-genres, .wx-orbit)',
  '#works :is(.wx-switchtitle, .wx-highlight, .wx-ring-bottom)',
  '#series :is(.wx-heading, .wx-topic)',
  '#wx-drawer',
  '#lab :is(.wx-pad, .wx-sample)',
  '#lab .wx-demo-types, #lab .wx-game-tabs button',
  '#platform :is(.wx-heading, .wx-devices, .wx-platform-info)',
  '.vc-lead > :is(.wx-caption, h2, .vc-game, .vc-intro)',
  '.vc-cover',
  '.vc-navigation, #vc-case > :is(.vc-text, .vc-example)',
  '.vc-screens > :is(.vc-text, .vc-monitor, .vc-check)',
  '#contact .wx-pad > *',
  '#contact :is(.wx-outro, .wx-foot)',
]

export function mountReveals(reduced: MediaQueryList) {
  if (reduced.matches) {
    document.querySelectorAll('#intro .reveal-in').forEach(node => node.classList.remove('reveal-in'))
    return
  }
  if (!('IntersectionObserver' in window)) return

  const pending = new Map<HTMLElement, { next: number }>()
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const node = entry.target as HTMLElement
      const group = pending.get(node)
      if (!entry.isIntersecting || !group) continue
      observer.unobserve(node)
      pending.delete(node)
      node.classList.remove('reveal-wait')

      // No delayed entrance on a control reached by keyboard or on history restore.
      if (node.matches(':focus-within') || entry.boundingClientRect.top < 0) continue
      const delay = Math.min(440, Math.max(0, group.next - entry.time))
      group.next = entry.time + delay + 115
      node.style.setProperty('--enter-delay', delay + 'ms')
      node.classList.add('reveal-in')
    }
  }, { rootMargin: '0px 0px -32px' })

  for (const selector of groups) {
    const group = { next: 0 }
    for (const node of document.querySelectorAll<HTMLElement>(selector)) {
      if (node.hidden) continue
      pending.set(node, group)
      node.classList.add('reveal-wait')
      observer.observe(node)
    }
  }

  function finish(node: HTMLElement) {
    observer.unobserve(node)
    pending.delete(node)
    node.classList.remove('reveal-in', 'reveal-wait')
    node.style.removeProperty('--enter-delay')
  }
  // Switching platforms or closing the release table can hide a node mid-animation.
  function onStop(event: AnimationEvent) {
    if (event.animationName === 'portfolio-enter' && event.target instanceof HTMLElement) {
      finish(event.target)
    }
  }
  document.addEventListener('animationend', onStop)
  document.addEventListener('animationcancel', onStop)
  document.addEventListener('focusin', event => {
    const node = (event.target as Element).closest<HTMLElement>('.reveal-wait, .reveal-in')
    if (node) finish(node)
  })
  reduced.addEventListener('change', () => {
    observer.disconnect()
    document.querySelectorAll<HTMLElement>('.reveal-wait, .reveal-in').forEach(finish)
  }, { once: true })
}
