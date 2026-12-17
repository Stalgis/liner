# Fotos del local (Counter)

El ambiente de Liner es una foto de una disquería porteña con un rincón de
escucha de jazz kissa, a las siete de la tarde después de la lluvia
(`docs/liner-buenos-aires-tokio.md`). Encima, la interfaz dibuja en código
la batea, la funda, el disco y la hoja: la foto no tiene ningún objeto ni
texto de la interfaz.

## Archivos

| Archivo | Uso |
|---|---|
| `design/disqueria/escritorio.png` (fuera de public, no se publica) | Toma A elegida, 1672 × 941 (16:9) |
| `design/disqueria/movil.png` | Toma C, vertical, 941 × 1672 (9:16) |
| `design/disqueria/descartes/toma-b-desde-la-entrada.png` | Toma B descartada, 1774 × 887 |
| `escritorio-{1280,1920,2560}.{avif,webp}` | Lo que sirve `Counter` desde 768 px |
| `movil-{720,1080}.{avif,webp}` | Lo que sirve `Counter` hasta 767 px |

Pesos (17/12/2026): escritorio-1280 47 KB avif / 85 KB webp, escritorio-1920
101 / 150 KB, escritorio-2560 139 / 215 KB, movil-720 34 / 73 KB, movil-1080
79 / 131 KB. Todos debajo del objetivo (500 KB escritorio, 250 KB móvil).

**Reescalado:** el generador entrega como máximo ~1,6 MP. Las variantes de
1920 y 2560 (escritorio) y la de 1080 (móvil) están ampliadas con lanczos
desde los originales; las de 1280 y 720 están reducidas.

## Proceso reproducible

1. Generar las tomas con los prompts A, B y C del encargo (C con la toma
   elegida como imagen de referencia).
2. Guardar la elegida como `design/disqueria/escritorio.png` y la vertical
   como `design/disqueria/movil.png` (una sola fuente por nombre).
3. `bash scripts/disqueria-fotos.sh` (cwebp + ffmpeg con libsvtav1).
4. `node scripts/check-disqueria-fotos.mjs` verifica las diez variantes;
   corre solo antes de cada `npm run build`.

## Origen

- Herramienta: Codex CLI 0.173.0 (`codex exec`), con su generador de
  imágenes integrado. Las tomas B y C se generaron pasando la A como
  referencia (`codex exec -i`).
- Fecha: 17/12/2026.
- Elegida: **Toma A, desde el mostrador.** La lámpara queda arriba a la
  izquierda, fuera del título, que se apoya sobre los estantes en sombra
  (13,9:1 de contraste medido sobre la captura). El centro de la mesa queda
  libre para la funda y a la derecha se ven el parlante, el amplificador, la
  alfombra y el mosaico.
- Descartada: **Toma B, desde la entrada** (2:1). Al recortarla a 16:9 para
  la landing se pierde la lámpara, y la puerta con lluvia, la zona más
  brillante, queda detrás del título.
