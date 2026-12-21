/// <reference types="node" />
// La PWA mínima: el manifest es válido, sus íconos existen con el tamaño que
// declaran, los colores son los del tema y no hay service worker.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root))

// Ancho y alto de un PNG, leídos del encabezado IHDR.
function pngSize(buf: Buffer): [number, number] {
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)]
}

const manifest = JSON.parse(read('public/manifest.webmanifest').toString())

test('el manifest tiene lo necesario para instalarse', () => {
  assert.equal(manifest.name, 'Liner')
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.start_url, '/')
})

test('los colores son el fondo del tema (app.css)', () => {
  const css = read('src/app.css').toString()
  const bg = css.match(/--color-background:\s*(#[0-9A-Fa-f]{6})/)?.[1]
  assert.ok(bg)
  assert.equal(manifest.background_color, bg)
  assert.equal(manifest.theme_color, bg)
  assert.match(read('index.html').toString(), new RegExp(`name="theme-color" content="${bg}"`))
})

test('los íconos existen y miden lo que dicen', () => {
  for (const icon of manifest.icons) {
    const buf = read(`public${icon.src}`)
    const [w, h] = pngSize(buf)
    assert.equal(`${w}x${h}`, icon.sizes, icon.src)
  }
  const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes)
  assert.ok(sizes.includes('192x192') && sizes.includes('512x512'))
})

test('index.html enlaza el manifest y no registra service worker', () => {
  const html = read('index.html').toString()
  assert.match(html, /<link rel="manifest" href="\/manifest.webmanifest" \/>/)
  assert.ok(!/serviceWorker/.test(html))
  assert.ok(!existsSync(new URL('public/sw.js', root)))
})
