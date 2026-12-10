import { useState } from 'react'

function App() {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    if (loading) return
    const url = new URL(new FormData(event.currentTarget).get('url'))
    setResult(null)

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      setMessage('Enter a web address that starts with https:// or http://.')
      return
    }

    setLoading(true)
    setMessage('')
    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.href }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || typeof data?.summary !== 'string') {
        setMessage(typeof data?.detail === 'string' ? data.detail : 'Could not summarize this page.')
        return
      }
      setResult(data)
    } catch {
      setMessage('Could not reach the summary service. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-6 pt-24 pb-16 sm:pt-40">
      <h1 className="min-w-0 text-[2.75rem] leading-none font-semibold tracking-tight wrap-break-word sm:text-6xl">
        Web Scraper
      </h1>
      <p className="mt-4 text-lg text-(--muted)">Get the gist of a webpage in a few sentences.</p>

      <form className="mt-10" onSubmit={handleSubmit}>
        <label htmlFor="url" className="mb-2 block text-sm font-medium">Webpage URL</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="url"
            name="url"
            type="url"
            required
            readOnly={loading}
            placeholder="https://example.com/article"
            className="min-h-12 min-w-0 flex-1 rounded-md border border-(--border) bg-(--surface) px-4 placeholder:text-(--muted)"
            onChange={() => setMessage('')}
          />
          <button
            type="submit"
            disabled={loading}
            className="min-h-12 rounded-md bg-(--ink) px-6 font-medium text-(--surface) hover:bg-(--hover) active:bg-(--pressed)"
          >
            {loading ? 'Loading…' : 'Summarize'}
          </button>
        </div>
      </form>
      <div aria-live="polite">
        <p className="mt-3 text-sm text-(--muted)">{loading ? 'Scraping and summarizing the page…' : message}</p>
        {result && (
          <section className="mt-6 rounded-md border border-(--border) bg-(--surface) p-5">
            <h2 className="text-xl font-semibold wrap-break-word">{result.title || 'Summary'}</h2>
            <p className="mt-2 leading-relaxed whitespace-pre-line">{result.summary}</p>
          </section>
        )}
      </div>
    </main>
  )
}

export default App
