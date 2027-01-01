import { DurableObject } from 'cloudflare:workers'
import { Room } from './room.js'

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function newCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => alphabet[n % alphabet.length]).join('')
}
export class IslandRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.room = new Room()
  }
  async fetch(request) {
    const url = new URL(request.url)
    const [client, ws] = Object.values(new WebSocketPair())
    // Active rounds tick continuously. Keep the session in memory until everyone leaves.
    ws.accept()
    const drop = () => {
      this.room.disconnect(ws)
      if (!this.room.members.size) {
        clearInterval(this.sweep)
        this.sweep = null
      }
    }
    ws.addEventListener('close', drop)
    ws.addEventListener('error', drop)
    ws.addEventListener('message', (e) => this.room.message(ws, e.data))
    const protocol = Number(url.searchParams.get('v'))
    if (protocol !== 9 && protocol !== 8)
      this.room.reject(ws, 'Update to Last Shore Roadside to play online.')
    else
      this.room.join(ws, {
        protocol,
        code: url.searchParams.get('room'),
        create: url.pathname === '/rooms/new',
        name: url.searchParams.get('name'),
        mode: url.searchParams.get('mode'),
      })
    if (!this.sweep && this.room.members.size) this.sweep = setInterval(() => this.room.expire(), 10000)
    return new Response(null, { status: 101, webSocket: client })
  }
}
const mime = {
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  js: 'text/javascript',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  woff2: 'font/woff2',
  txt: 'text/plain',
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/health')
      return Response.json({ game: 'Last Shore', protocol: 9, revision: env.REVISION })
    if (request.method !== 'GET' && request.method !== 'HEAD')
      return new Response('Method not allowed', { status: 405 })
    const match = url.pathname.match(/^\/rooms\/(new|[A-HJ-NP-Z2-9]{6})$/)
    if (match) {
      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
        return new Response('WebSocket required', { status: 426 })
      const origin = request.headers.get('Origin')
      if (origin && origin !== url.origin && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
        return new Response('Invalid origin', { status: 403 })
      const code = match[1] === 'new' ? newCode() : match[1]
      url.searchParams.set('room', code)
      return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(new Request(url, request))
    }
    const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1)
    if (!/^[\w-]+\.(html|js|css|woff2|svg|png|jpg|txt)$/.test(file))
      return new Response('Not found', { status: 404 })
    const source = 'https://raw.githubusercontent.com/ashin000/Paid-fire/' + env.REVISION + '/dist/' + file
    const res = await fetch(source, {
      cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 86400, '400-599': 0 } },
    })
    if (!res.ok) return new Response('Asset unavailable', { status: res.status })
    const headers = {
      'Content-Type': mime[file.split('.').pop()],
      'Cache-Control':
        file.endsWith('.js') || file.endsWith('.html') || file.endsWith('.css')
          ? 'no-cache'
          : 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy':
        "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' wss://" +
        url.host +
        "; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    }
    return new Response(request.method === 'HEAD' ? null : res.body, { headers })
  },
}
