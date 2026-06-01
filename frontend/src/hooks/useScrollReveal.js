import { useEffect } from 'react'

/**
 * Reveals elements with class "scroll-reveal" when they enter the viewport.
 */
export default function useScrollReveal(rootRef, deps = []) {
  useEffect(() => {
    const root = rootRef?.current
    if (!root) return

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const nodes = root.querySelectorAll('.scroll-reveal')
    if (!nodes.length) return

    if (prefersReduced) {
      nodes.forEach((el) => el.classList.add('is-visible'))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { root: null, rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    )

    nodes.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, deps)
}
