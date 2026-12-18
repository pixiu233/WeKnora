import test from 'node:test'
import assert from 'node:assert/strict'
import { effectScope, nextTick, ref } from 'vue'
import { useUrlTitles } from './useUrlTitles'

const tick = () => new Promise<void>(resolve => setImmediate(resolve))

test('fills each link independently and preserves edits before preview completes', async () => {
  const scope = effectScope()
  const urls = ref(['a', 'b', 'c'])
  const calls = new Map<string, (value: string) => void>()
  const model = scope.run(() => useUrlTitles(() => 'kb', () => urls.value,
    async (_, url) => new Promise<string>(resolve => calls.set(url, resolve))))!
  assert.equal(calls.size, 2)
  model.titles.a = '自定义标题'
  calls.get('a')!('抓取的值')
  await tick()
  assert.equal(model.titles.a, '自定义标题')
  calls.get('c')!('第三篇')
  urls.value = ['b', 'c']
  await tick()
  assert.equal(model.titles.c, '第三篇')
  assert.equal(model.titles.a, undefined)
  model.titles.b = ''
  calls.get('b')!('第二篇')
  await tick()
  assert.equal(model.titles.b, '')
  assert.equal(model.pending.size, 0)
  scope.stop()
})

test('cancels on close, ignores stale results and permits manual fallback on failure', async () => {
  const scope = effectScope()
  const kb = ref('first')
  const requests: AbortSignal[] = []
  let finish!: (s: string) => void
  const model = scope.run(() => useUrlTitles(() => kb.value, () => ['one'], async (key, _, signal) => {
    requests.push(signal)
    if (key === 'first') return new Promise<string>(resolve => { finish = resolve })
    throw new Error('unavailable')
  }))!
  kb.value = ''
  await nextTick()
  assert.equal(requests[0]?.aborted, true)
  kb.value = 'second'
  await tick()
  finish('old')
  await tick()
  assert.equal(model.titles.one, undefined)
  assert.equal(model.pending.size, 0)
  model.titles.one = '手填'
  assert.equal(model.titles.one, '手填')
  scope.stop()
})
