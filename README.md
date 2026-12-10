# AI Web Scraper

**Get the gist of a webpage in a few sentences.**

Paste a public article URL and select **Summarize**. The app extracts its readable text and returns a short overview with takeaways from the page’s main sections. The interface shows progress while it works and explains when a page cannot be read.

`React + Tailwind` · `FastAPI` · `Selenium` · `Gemini`

## How it works

```text
URL form → FastAPI → HTML extraction → Gemini → Overview and key sections
```

Local runs use Selenium and headless Chrome. The public service fetches basic HTML directly, checks the destination of each redirect, and rejects private network addresses. Pages that require sign-in, an access challenge, or client-side rendering may be unavailable in the hosted app.

## Run locally

Install Python 3.14, Node.js 24, and Chrome. Selenium Manager can download the Chrome driver on the first scrape.

From the repository root in PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Set `GEMINI_API_KEY` in the root `.env` file, then start the backend:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend:app --port 8000
```

In a second terminal:

```powershell
cd web-scraper
npm ci
npm run dev
```

Open the URL Vite prints and try `https://example.com`. The API docs are available at [localhost:8000/docs](http://localhost:8000/docs).

## Deploy on Render

The `Dockerfile` builds the React frontend and serves it from FastAPI alongside the API. The `render.yaml` blueprint defines the web service and health check.

1. Connect the public GitHub repository to Render as a **Blueprint**.
2. Set `GEMINI_API_KEY` when Render prompts for the environment variable. The key belongs in the service environment.
3. Open the generated URL, check `/health`, and summarize `https://example.com/`.

## API

| Endpoint | What it returns |
| --- | --- |
| `GET /health` | Service health |
| `POST /api/scrape` | Page title and extracted text |
| `POST /api/summarize` | Page title and Gemini summary |

Both POST routes accept JSON such as `{"url":"https://example.com/"}`.

## Secret handling

`.env.example` contains the variable name with a blank value. Git and Docker exclude local environment files. Gemini calls originate in FastAPI, and the API responses contain page content or a user-facing error.
