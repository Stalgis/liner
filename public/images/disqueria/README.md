# Fotos del local (Counter)

El ambiente de Liner es una foto de una disquería a las siete de la tarde.
Encima, la interfaz dibuja en código la batea, la funda, el disco y la hoja:
la foto no tiene ningún objeto ni texto de la interfaz.

## Archivos

| Archivo | Uso |
|---|---|
| `design/disqueria/escritorio.png` (fuera de public, no se publica) | Toma elegida, 16:9, en alta |
| `design/disqueria/movil.png` | La misma toma reencuadrada, 9:16 |
| `escritorio-{1280,1920,2560}.{avif,webp}` | Lo que sirve `Counter` en tablet y escritorio |
| `movil-{720,1080}.{avif,webp}` | Lo que sirve `Counter` hasta 767 px |

Para generar las variantes: `scripts/disqueria-fotos.sh`.
Objetivo de peso de la toma inicial: menos de 250 KB en móvil y 500 KB en
escritorio.

Si faltan los archivos, `Counter` muestra un fondo café liso y la app
funciona igual.

## Origen

Generadas con los prompts A (escritorio) y B (móvil) de
`docs/liner-disqueria-fotorealista.md`. Completar acá:

- Herramienta y fecha:
- Encuadre elegido (cercano al mostrador o con más local) y por qué:
- Variantes descartadas:
