import { onScopeDispose, reactive, watch } from 'vue'

type Lookup = (kb: string, url: string, signal: AbortSignal) => Promise<string>

// Limit concurrent page loads, even when a long list is pasted at once.
export function useUrlTitles(scope: () => string, urls: () => string[], lookup: Lookup) {
  const titles = reactive<Record<string, string>>({})
  const pending = reactive(new Set<string>())
  const tasks = new Map<string, AbortController>()
  const queue = new Set<string>()
  let active = 0

  function remove(url: string) {
    tasks.get(url)?.abort()
    tasks.delete(url)
    queue.delete(url)
    pending.delete(url)
    delete titles[url]
  }

  function run() {
    for (const url of queue) {
      if (active >= 2) break
      queue.delete(url)
      const controller = new AbortController()
      tasks.set(url, controller)
      active++
      lookup(scope(), url, controller.signal).then(title => {
        // Even a deliberate edit back to an empty string takes precedence.
        if (!controller.signal.aborted && !(url in titles)) titles[url] = title
      }).catch(() => {
        // Preview is optional. Import can still extract a title or use a manual one.
      }).finally(() => {
        if (tasks.get(url) === controller) {
          tasks.delete(url)
          pending.delete(url)
        }
        active--
        run()
      })
    }
  }

  let current = new Set<string>()
  function clear() {
    current.forEach(remove)
    current.clear()
  }
  watch([scope, urls], ([kb, list], [previous]) => {
    if (kb !== previous) clear()
    const next = new Set(kb ? list : [])
    for (const url of current) if (!next.has(url)) remove(url)
    for (const url of next) {
      if (current.has(url)) continue
      pending.add(url)
      queue.add(url)
    }
    current = next
    run()
  }, { immediate: true })
  onScopeDispose(clear)
  return { titles, pending }
}
