export function parseBatchUrls(input: string) {
  const urls: string[] = []
  const invalid: number[] = []
  const seen = new Set<string>()
  let duplicates = 0
  input.split(/\r\n?|\n/).forEach((line, index) => {
    const value = line.trim()
    if (!value) return
    try {
      const url = new URL(value)
      if (!/^https?:\/\//i.test(value) || /\s/.test(value) || url.username || url.password) {
        invalid.push(index + 1)
        return
      }
      if (seen.has(url.href)) duplicates++
      else {
        seen.add(url.href)
        urls.push(value)
      }
    } catch {
      invalid.push(index + 1)
    }
  })
  return { urls, invalid, duplicates }
}
