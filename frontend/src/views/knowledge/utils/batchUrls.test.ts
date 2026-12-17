import assert from 'node:assert/strict'
import test from 'node:test'
import { parseBatchUrls } from './batchUrls'

test('keeps distinct policy details in order and skips blanks and duplicates', () => {
  const urls = [244, 219, 176, 128, 5, 4, 3, 2, 1].map(id => 'https://zs.cqjtu.edu.cn/admissions/policy?detail=' + id)
  urls.splice(3, 0, 'http://midc.cqjtu.edu.cn/info/1073/5569.htm')
  assert.deepEqual(parseBatchUrls(['', ...urls, '  ' + urls[0] + ' ', ''].join('\r\n')), {
    urls, duplicates: 1, invalid: [],
  })
})
test('reports original line numbers for malformed links', () => {
  const input = '\nhttps://example.org\nftp://example.org\nnot a URL\nhttps://a.test https://b.test\nhttps://user:pass@example.org'
  assert.deepEqual(parseBatchUrls(input).invalid, [3, 4, 5, 6])
})
test('empty input and equivalent hostnames', () => {
  assert.equal(parseBatchUrls('  \n ').urls.length, 0)
  assert.equal(parseBatchUrls('https://EXAMPLE.org\nhttps://example.org/').duplicates, 1)
})
