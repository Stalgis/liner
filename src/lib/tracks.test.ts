/// <reference types="node" />
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { albumIdFromUrl, formatDuration, geniusSearchUrl } from './tracks.ts'

test('saca el id del álbum del link de Spotify', () => {
  assert.equal(
    albumIdFromUrl('https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy'),
    '4aawyAB9vmqN3uQ7FjRGTy',
  )
  assert.equal(
    albumIdFromUrl('https://open.spotify.com/intl-es/album/4aawyAB9vmqN3uQ7FjRGTy?si=abc'),
    '4aawyAB9vmqN3uQ7FjRGTy',
  )
})

test('un link que no es de álbum no da id', () => {
  assert.equal(albumIdFromUrl('https://open.spotify.com/track/4aawyAB9vmqN3uQ7FjRGTy'), null)
  assert.equal(albumIdFromUrl(''), null)
})

test('formatea la duración como m:ss', () => {
  assert.equal(formatDuration(247_000), '4:07')
  assert.equal(formatDuration(59_600), '1:00')
  assert.equal(formatDuration(750_000), '12:30')
})

test('arma la búsqueda en Genius con artista y canción', () => {
  assert.equal(
    geniusSearchUrl('Little Dragon', 'Feather & Fire'),
    'https://genius.com/search?q=Little%20Dragon%20Feather%20%26%20Fire',
  )
})
