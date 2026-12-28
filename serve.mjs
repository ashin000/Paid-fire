import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
const types = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  woff2: 'font/woff2',
  png: 'image/png',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
  txt: 'text/plain',
  webmanifest: 'application/manifest+json',
}
const port = Number(process.env.PORT || 5173)
createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    const file = path === '/' ? 'index.html' : path.slice(1)
    if (!/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(file)) throw Error()
    const data = await readFile(new URL('./dist/' + file, import.meta.url))
    res.writeHead(200, {
      'Content-Type': types[file.split('.').at(-1)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    })
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
}).listen(port, process.env.HOST || '127.0.0.1', () =>
  console.log('Last Shore running at http://localhost:' + port),
)
