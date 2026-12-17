# Liner V4 · Buenos Aires × Tokio Jazz Kissa

## Encargo para el agente de implementación

Actuá como director de fotografía, diseñador de interacción y desarrollador frontend senior. Trabajá en el repositorio SpotifyPlay. **Generá las fotografías originales, guardalas en el proyecto, integralas en Liner y demostrá con capturas del navegador que se ven en la aplicación compilada.** Después afiná los objetos animados y la lectura. Ejecutá el trabajo completo en esta sesión. Un plan, un prompt de imagen, una vista previa del generador o un componente preparado para recibir archivos dejan el encargo pendiente.

Leé las instrucciones del repositorio y revisá Git antes de editar. Respetá el trabajo ajeno. Esta dirección actualiza docs/liner-disqueria-fotorealista.md. Conservá el producto actual, sus textos en español rioplatense y el descubrimiento diario. No cambies autenticación, historial, recomendaciones, caché, llamadas de red ni Spotify. No despliegues ni publiques.

### Por qué empezamos por las fotos

En la revisión previa, design/disqueria/ estaba vacío y public/images/disqueria/ solo contenía README.md. Counter ya intenta cargar una foto y, si falla, retira el elemento picture y deja un degradado café. La aplicación puede compilar, funcionar y verse prolija sin que exista una sola foto. Verificá el estado actual antes de tocar archivos. La primera entrega interna tiene que ser **la landing abierta en el navegador con la fotografía real detrás del contenido**. Resolvé eso antes de pulir sombras o animaciones.

## 1 · Dirección de arte

Imaginá una disquería porteña de barrio a las siete de la tarde, después de la lluvia. Entrás a un local angosto de techos altos. Al fondo hay un rincón de escucha inspirado en un jazz kissa de Tokio. Alguien acaba de despejar un espacio del mostrador para apoyarte un disco.

De Buenos Aires tomá la arquitectura, el revoque gastado, una puerta de madera con vidrio repartido, un indicio de mosaico calcáreo, la alfombra persa bordó y la mezcla de muebles de distintas épocas. Del kissa tomá el nogal aceitado, la luz de tungsteno contenida, un parlante grande con frente de tela, un amplificador analógico y el cuidado con que está ordenada la colección. Elegí pocos indicios legibles. El resultado tiene que parecer un único negocio que lleva treinta años en esa esquina. Evitá banderas, tango decorativo, ideogramas, neón, estética de bar temático y exceso de utilería.

La atención se mueve en este orden durante la experiencia. Primero se reconoce el lugar. Después interesa el disco. Al leer, el papel domina sin que el ambiente distraiga. Dejá las señales de identidad en los márgenes que la interfaz realmente deja visibles.

## 2 · Generación obligatoria y selección

Usá la herramienta de generación de imágenes disponible en tu entorno. Si tenés la habilidad imagegen, leé sus instrucciones y ejecutá la generación. Comprobá dónde quedaron los archivos resultantes y copialos al proyecto. Si el generador devuelve datos en memoria, guardalos mediante el mecanismo de exportación admitido. Abrí los archivos guardados y comprobá que se puedan decodificar. No uses URLs efímeras, fotos de Pinterest, capturas de la aplicación, imágenes de stock ni fondos sintéticos de CSS para sustituir estas fotografías originales.

Generá **dos tomas horizontales independientes** y **una vertical basada en la ganadora**. Producí cada imagen por separado, sin collage. Usá la resolución nativa más alta disponible. Si el formato del generador difiere del solicitado, componé con margen y adaptá el encuadre sin estirar la imagen. El siguiente texto es para el generador de imágenes.

### Toma A · Desde el mostrador

> Fotografía editorial de interiores de una pequeña disquería porteña con un rincón de escucha japonés de jazz, al anochecer después de llover. Formato panorámico 16:9. Cámara del lado del cliente, a la altura del pecho, mirada levemente descendente, lente natural de 40 mm, líneas rectas. En primer plano un mostrador ancho de nogal oscuro aceitado, completamente vacío, ocupa aproximadamente el 62 % inferior del cuadro. Poros finos, veta discreta a escala real, leves marcas de décadas de uso y brillo satinado suave. La madera se extiende hasta el borde inferior. Una lámpara pequeña de pantalla opalina en el margen superior izquierdo, fuera del área de texto, derrama luz de tungsteno cálida y amplia sobre el centro de la mesa. Las sombras se proyectan a la derecha. Arriba y al fondo se distinguen estantes de madera llenos de lomos de discos irregulares, separadores gastados y un gran parlante vintage con frente de tela junto a un amplificador de luz tenue en el extremo derecho. Un reflejo azul grisáceo de calle mojada en una puerta antigua de vidrio repartido. A un costado del mostrador se alcanza a ver una pequeña sección de alfombra persa color vino sobre mosaico porteño. Profundidad de campo moderada. Se reconoce el interior incluso en miniatura. Altas luces controladas y negros con detalle, grano fotográfico fino, sensación íntima y silenciosa. La zona media izquierda está en sombra tranquila. El centro de la mesa está despejado para apoyar un álbum posteriormente. Fotografía verosímil sin personas, manos, carteles legibles, marcas, texto, interfaz ni marcas de agua. Ningún objeto sobre el mostrador frontal. Evitar ojos de pez, madera rayada, filtros sepia, exceso naranja, luces de neón, render 3D y desenfoque artificial intenso.

### Toma B · Desde la entrada

Usá A como referencia del local. Generá otra fotografía del mismo espacio, retrocediendo medio paso y desplazando la cámara apenas hacia la derecha. Lente de 35 mm. Dejá ver un poco más de la puerta con lluvia, el piso lateral y la alfombra. Mantené al menos el 55 % inferior de mostrador despejado y una zona calma para el titular. La lámpara, los estantes, el parlante y las sombras deben conservar su relación espacial. El local tiene que seguir sintiéndose cercano.

### Cómo elegir

Probá A y B temporalmente detrás de la landing y del resultado real en 1440 × 900 y 1366 × 768. Compará capturas con la interfaz visible. Elegí la que permita distinguir la disquería en los márgenes, leer el titular sin tapar el local y apoyar el disco sin que flote. Si ambas dejan la lámpara detrás del título o los objetos parecen atravesar el borde de la mesa, corregí el encuadre y regenerá. Guardá la toma elegida como design/disqueria/escritorio.png o .jpg. Conservá una referencia de la descartada para explicar la decisión, fuera de public.

### Toma C · Móvil

Adjuntá la toma elegida como referencia visual al generador y pedí una nueva composición vertical.

> Reencuadrá este mismo local en una fotografía vertical 9:16. Mismo mostrador, lámpara, parlante, estantes, materiales, hora y dirección de luz. Cámara algo más elevada, ángulo descendente suave. En el cuarto superior se reconocen el local y la lámpara cerca de un lateral. El centro queda tranquilo para un disco cuadrado. La mesa de nogal ocupa el resto y continúa por debajo del cuadro. Conservá un detalle de la arquitectura porteña y un detalle del equipo de escucha en los márgenes. Luz cálida con sombras de textura visible. Sin personas, objetos sobre la mesa, palabras, marcas ni interfaz. Evitá agrandar artificialmente la veta. La imagen debe funcionar en un teléfono estrecho sin depender de un recorte horizontal.

Guardala como design/disqueria/movil.png o .jpg. Mantené una sola fuente activa por nombre para que el script no elija una versión anterior. No renombres extensiones para simular una conversión.

Si el generador falla, diagnosticá el error y reintentá con otra herramienta de generación habilitada o un tamaño compatible. Si ninguna está operativa, indicá el bloqueo concreto y qué acceso falta. Podés avanzar con ajustes independientes, pero la entrega queda **incompleta**. No afirmes que hay fotos por haber escrito sus nombres en el README.

## 3 · Integración real en el proyecto

1. Inspeccioná src/scene/Counter.tsx, src/app.css y scripts/disqueria-fotos.sh. Ya existen picture, srcset, puntos de foco y manejo de errores. Aprovechalos. El script usa cwebp y ffmpeg con libsvtav1. Verificá las herramientas y la proporción de las fuentes antes de procesarlas.
2. Desde la raíz ejecutá `bash scripts/disqueria-fotos.sh`. Si falla AVIF, revisá el stderr que el script actualmente silencia. Corregí el fallo y volvé a ejecutar. Confirmá que se generaron las diez variantes.
3. En public/images/disqueria/ deben existir escritorio-1280, escritorio-1920, escritorio-2560, movil-720 y movil-1080, cada uno en .avif y .webp. Verificá formato real, dimensiones y decodificación. Apuntá a menos de 500 KB para la foto inicial de escritorio y 250 KB para móvil. Informá pesos reales y cualquier reescalado. Los originales quedan fuera de public.
4. Registrá en public/images/disqueria/README.md la herramienta usada, fecha, encuadre elegido, descarte, procedencia y proceso reproducible. Verificá con Git que originales y variantes se incluyan en la entrega y que ninguna regla los ignore. No dependas de archivos almacenados solo en una carpeta temporal.
5. Abrí la app en desarrollo con caché desactivada. Confirmá que en móvil se solicita movil-* y en escritorio escritorio-*. El navegador debe descargar solo la variante adecuada en cada carga inicial. Validá también WebP en una prueba que omita las fuentes AVIF. Un error de red en AVIF puede dejar activo el degradado aunque exista WebP.
6. Ajustá object-position y la exposición comprobando el resultado en cada pantalla. La imagen debe verse después del fundido. Probá quitar temporalmente las capas oscuras para comparar. Si la foto solo se aprecia al quitarlas, bajá su intensidad. El foco puede variar entre landing, búsqueda y lectura manteniendo fija la perspectiva durante la animación. No desplaces el local al seleccionar un disco.
7. Mantené la fotografía limitada al primer encuadre y fundí el borde inferior con el nogal oscuro para artículos largos. Evitá cortes, repeticiones o estiramientos. Revisá alturas bajas y pantallas ultrapanorámicas. Evitá que el encuadre móvil se pierda al girar el teléfono.

## 4 · Ajustes de interacción sobre la fotografía elegida

**Landing.** Conservá “Hoy tenemos un disco para vos”, “Descubrir mi disco”, el acceso por email, el enlace superior y la nota de ejemplo desplegable. Dejá aire alrededor de la portada y reservá la zona más tranquila para el título. Medí contraste real sobre la foto. Oscurecé localmente detrás del texto si hace falta. No cubras todo el local con una capa marrón. Aplicá un encuadre más sereno a Login, Gustos, ConnectSpotify y AccountMenu.

**Batea.** Conservá la posición centrada, la perspectiva, las fundas ilustradas y su ritmo irregular. En src/scene/Crate.tsx vinculá el apoyo a la superficie con una sombra corta de contacto y otra amplia hacia abajo a la derecha. Ajustá el tamaño según la altura disponible. “Buscando tu disco…” y la pausa tienen que quedar visibles. La batea es parte de la interfaz animada y nunca debe formar parte de la fotografía.

**Extracción.** Preservá la coreografía de src/scene/DiscoveryScene.tsx, phase.ts y useScenePhase.ts. Tomá como referencia 1,8 s cuando la batea llegó a mostrarse. Durante los primeros 500 ms frenan las vecinas y se reconoce la elegida. Entre 500 y 1050 ms sube la funda. Entre 850 y 1300 ms se acerca y se apoya. Entre 1050 y 1650 ms sale el disco. Entre 1150 y 1800 ms emerge la hoja. Mantené los solapamientos y afiná la sensación de peso mediante aceleración y sombras. Al subir, la sombra se separa y suaviza. Al apoyar, se cierra. El frente de la batea oculta la base hasta que la funda lo supera. Seguí la misma portada sin saltos, duplicados, destellos ni rebotes elásticos. No agregues latencia cuando el resultado está en caché o llega enseguida.

**Vinilo.** En Vinyl.tsx y RecordSleeve.tsx recuperá la silueta negra sobre el nogal. Usá un borde iluminado desde arriba a la izquierda, surcos agrupados, brillo especular fijo y etiqueta roja asimétrica con detalle editorial. Separá el giro del disco del reflejo fijo. Probá dejar visible un tercio de su diámetro. Comprobá con tapa clara y saturada que se ve girar sin distraer. Conservá la pausa, la preferencia de movimiento reducido y el ahorro de recursos fuera de pantalla. El giro ambiental no implica que Spotify esté reproduciendo.

**Papel.** En Insert.tsx y src/app.css incorporá fibra de baja opacidad, un pliegue sutil entre secciones, marca de impresión roja, catálogo y sombra en el canto. El texto se desplaza con la hoja al salir de la funda y permanece nítido en reposo. Conservá Newsreader, Instrument Sans e IBM Plex Mono, las cinco notas, el enlace a Spotify y las canciones expandibles. Respetá los colores de las tapas. Paleta de referencia para objetos y texto: nogal #302018, sombra #120E0B, bordó #582327, ámbar #DBA263, papel #EDE0C4, tinta #251D17 y sello #AE3525.

**Error cortado en la grabación alrededor de 00:32.** Al fallar, frená el movimiento y reservá altura primero para el motivo y “Reintentar”. Achicá la batea o retirala en pantallas bajas. A 1366 × 768 y 390 × 844 el mensaje habitual y la acción deben entrar sin scroll. Con zoom o errores largos permití desplazamiento natural. Verificá reintento, teclado, foco visible y anuncio accesible. Evitá duplicar peticiones.

**Vacío a la izquierda alrededor de 00:43.** En escritorio y únicamente en reposo, probá que el conjunto de tapa y vinilo acompañe la lectura con position: sticky dentro de un tramo limitado. Aplicalo solo cuando la altura disponible lo permita. Revisá el overflow-hidden de Counter y los ancestros transformados, que pueden afectar sticky. Separá el recorte del fondo decorativo del contenedor de lectura. Evitá superponer la portada a las canciones o dejar filas inaccesibles. Si la lista es larga, priorizá el acceso a todas las pistas y limitá o desactivá el anclaje. Sin scroll interno ni anclaje en móvil. Verificá ida y vuelta hasta el final de la nota.

## 5 · Pruebas de aceptación obligatorias

Agregá al proyecto una verificación automática de los diez archivos esperados que falle si falta alguno, está vacío o no es una imagen válida. Integrala al proceso de validación previo al build. Usá herramientas compatibles con el entorno de compilación. No obligues a instalar los codificadores en producción si las imágenes ya están versionadas. Probá la verificación también sobre un directorio temporal incompleto, sin borrar recursos reales.

Ejecutá npm run lint, npm test y npm run build. Revisá los diez archivos en dist/images/disqueria/. Serví el resultado con npm run preview. Abrí la landing compilada en contextos nuevos de escritorio y móvil con caché fría. Para cada tamaño guardá evidencia de la solicitud, estado HTTP 200, Content-Type de imagen, currentSrc, dimensiones decodificadas y opacidad final. Una respuesta HTML con estado 200 es un fallo. Compará visualmente la captura con el original.

Este control de consola sirve de base en una página que usa Counter. Ejecutalo tras la carga y el fundido. Si cambia el marcado, agregá un selector estable al plano fotográfico.

```js
const foto = document.querySelector('picture img[src*="/images/disqueria/"]')
if (!foto) throw new Error('No se encontró la foto del local')
await foto.decode()
const variante = matchMedia('(max-width: 767px)').matches ? 'movil-' : 'escritorio-'
const url = new URL(foto.currentSrc)
const estilo = getComputedStyle(foto)
const rect = foto.getBoundingClientRect()
if (!url.pathname.startsWith('/images/disqueria/' + variante) ||
    !foto.naturalWidth || !foto.naturalHeight ||
    Number(estilo.opacity) < 0.95 || estilo.visibility !== 'visible' ||
    !rect.width || !rect.height) throw new Error('Revisar foto, tamaño o visibilidad')
console.table({ recurso: url.pathname, ancho: foto.naturalWidth,
  alto: foto.naturalHeight, opacidad: estilo.opacity })
```

La inspección del DOM no detecta una foto tapada por otra capa. Revisá también las capturas a tamaño real. En una prueba aislada bloqueá las fotos y compará con el fondo de respaldo. Restaurá la carga normal y verificá que se distingue claramente la disquería. Comprobá acceso real cuando haya sesión disponible. No expongas el simulador en producción.

Con npm run dev probá estas rutas del simulador local.

| Ruta | Resultado que hay que observar |
|---|---|
| /?escena=normal | Fotografía visible, una sola funda desde la batea hasta el inserto |
| /?escena=lenta | Ambiente estable, batea centrada, pausa y texto legible |
| /?escena=instantanea | Sin destello de batea ni espera artificial |
| /?escena=error | Mensaje completo, botón visible y reintento funcional |
| /?escena=cache | Lectura inmediata, sin repetir la búsqueda |
| /?escena=larga | Título completo, acceso a Spotify y scroll sin superposiciones |
| /?escena=clara | La tapa conserva blancos y el vinilo se distingue |
| /?escena=saturada | La tapa mantiene su color sin competir con la iluminación |

Revisá 360, 390, 768, 1024, 1366, 1440 y 1920 px, teclado, zoom al 200 %, movimiento reducido y pausa a mitad de extracción. Medí contraste de texto sobre los recortes reales, mínimo 4,5 a 1 para cuerpo y 3 a 1 para texto grande. Probá que cambiar de tamaño o abrir una canción no reinicie el ritual.

## 6 · Qué tenés que entregar

- Los dos originales elegidos, las diez variantes y el README completo. Mostrá las imágenes originales y enlazá los archivos reales.
- Capturas de la landing compilada en escritorio y móvil con la fotografía visible. Incluí la comparación con el fondo de respaldo y los resultados de carga en ambos tamaños.
- Capturas de búsqueda, resultado, lectura avanzada y error con reintento. Identificá qué vistas provienen del simulador.
- Una grabación del navegador desde la búsqueda hasta la lectura, con la foto integrada y el vinilo girando. Sin datos personales.
- Resumen del encuadre elegido y motivo, cambios realizados, pruebas ejecutadas, pesos de archivos y cualquier limitación.

**Condición de cierre.** Solo marcá “Fotografías generadas e integradas” cuando existan los originales, las diez variantes, la comprobación del build y evidencia visual del navegador en ambos formatos. Si falla una verificación, corregila y repetila. Si queda un bloqueo real, describí exactamente qué falta. El degradado café sigue siendo útil como contingencia y nunca cuenta como la dirección de arte terminada.
