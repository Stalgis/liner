# Liner · Una disquería a las siete de la tarde
## Prompt de implementación para el agente de diseño y frontend

Actuá como director de arte, diseñador de interacción y desarrollador frontend senior. Trabajá sobre la versión actual del proyecto SpotifyPlay, producto Liner. Implementá y verificá el rediseño en el repositorio. Quiero ver una disquería independiente fotografiada al anochecer, con un disco elegido para mí sobre el mostrador. Conservá la experiencia animada que ya funciona. Entregá la implementación local, los recursos visuales y evidencia de las pruebas. No despliegues ni publiques nada.

### Punto de partida

Revisá las instrucciones del repositorio y el estado de Git antes de editar. Respetá cambios ajenos. Esta dirección actualiza docs/liner-disqueria.md y tiene prioridad sobre sus decisiones visuales anteriores. La referencia pública es [Liner](https://liner-rho.vercel.app/). La versión local y su simulador son la referencia funcional si producción difiere.

Si tenés la grabación de 1 min 42 s del 17 de diciembre, mirá el dashboard al inicio, la búsqueda larga entre 00:12 y 00:20, la selección alrededor de 00:20–00:21, el título largo cerca de 00:38, la segunda extracción cerca de 00:50 y la landing desde 01:00. La captura de Pinterest con locales de vinilos aporta luz, materiales y profundidad. Usá esas imágenes solo como referencia. El encargo se puede ejecutar sin los adjuntos.

Hoy hay una buena idea de interacción, pero la veta horizontal estirada ocupa toda la página. El fondo compite con la tapa, la batea queda a la izquierda con demasiado vacío y la hoja parece un panel beige. La extracción dura tan poco que cuesta seguir el disco. Quiero resolver esos cuatro problemas sin perder velocidad de uso.

Liner recomienda un álbum por día según lo que escuchás y te cuenta su historia antes de abrir Spotify. Conservá esa cadencia, la elección automática, el voseo y el nombre Liner. Mantené la escena independiente de la frecuencia para una futura edición semanal. No cambies recomendaciones, endpoints, autenticación, historial, almacenamiento, costos de generación ni integración con Spotify.

## 1. La imagen que buscamos

Entrás a un local chico después de la lluvia. Desde el lado del cliente ves de cerca un mostrador de nogal oscuro. Una lámpara arriba a la izquierda deja una zona de luz ámbar sobre la superficie. Las estanterías de atrás se distinguen en penumbra. Hay discos de distintos grosores, alguna pestaña de cartón y un rincón de alfombra persa bordó. La madera tiene poros, pequeñas marcas de uso y brillo satinado. El lugar se siente habitado aunque nadie aparezca en cuadro.

En una mirada quiero reconocer el local. En la segunda quiero mirar la portada. Cuando empiece a leer, el entorno debe pasar a segundo plano. La tapa conserva sus colores originales, incluso si es blanca, negra o muy saturada.

**Decisión central.** Generá fotografía ambiental original para el espacio físico. Construí encima los elementos vivos con React, Motion, CSS y SVG. La batea activa, las fundas, el vinilo, la hoja, los textos y controles siguen siendo elementos independientes. Ningún píxel de la interfaz debe venir incrustado en la foto. Evitá animar la fotografía entera, deformarla o simular movimiento con un video de fondo.

## 2. Producción fotográfica

Usá la herramienta de generación de imágenes disponible. Producí al menos dos encuadres de prueba de escritorio y elegí el que mejor funcione con la UI real encima. Probá uno cercano al mostrador y otro con más local visible. Derivá la toma vertical a partir de la elegida usando la imagen como referencia para mantener el mismo lugar. Si no podés generar imágenes, buscá fotografía con licencia que permita su uso, documentá la fuente y conservá la separación de planos. Si tampoco hay material utilizable, dejá preparado el montaje con un fondo oscuro temporal e indicá qué recurso falta. No des por cumplido el ambiente fotográfico con otra textura procedural.

### Prompt de imagen A · Escritorio

> Fotografía editorial de interiores, horizontal 16:9, de una pequeña disquería independiente al anochecer, vista desde el lado del cliente muy cerca de un mostrador de nogal oscuro. Cámara ligeramente elevada e inclinada hacia abajo, óptica natural de 40 mm, verticales rectas, perspectiva moderada. El tercio superior muestra estanterías reales con cientos de lomos de vinilos de espesor irregular, separadores de cartón gastado, una lámpara de tungsteno velada cerca del extremo superior izquierdo, una insinuación de ventana lluviosa azul grisáceo al fondo. Profundidad óptica suave, con suficiente detalle para reconocer una disquería. El mostrador ocupa los dos tercios inferiores y queda completamente vacío. Superficie de nogal auténtico aceitado, poros pequeños, veta irregular discreta, señales sutiles de uso, reflejo mate. Luz cálida amplia desde arriba a la izquierda que roza la madera y se desvanece hacia los bordes, sombras profundas con detalle. Una pequeña franja de alfombra persa color vino y tabaco asoma por un lateral más allá de la mesa. Reservá el 75 % central del ancho del mostrador limpio y despejado para objetos que se agregarán después. Silencio, intimidad, carácter de comercio de barrio, fotografía analógica de grano fino, colores naturales, sombras neutras, sin dominante naranja. Imagen de un lugar real, sin personas ni manos, sin textos legibles, sin marcas, sin interfaz, sin carteles protagonistas. Ningún objeto encima del mostrador, ni discos sueltos, bateas, hojas, tocadiscos, vasos o plantas. Sin gran angular extremo, HDR, rayos de luz teatrales, neón, render 3D, desenfoque de movimiento ni madera a rayas.

Para el segundo encuadre, retrocedé ligeramente la cámara y dejá entrar más estanterías en los extremos. Descartá tomas en las que la mesa parezca una pared vertical o el horizonte atraviese el título. Comprobá el resultado con una portada y un inserto superpuestos antes de elegir.

### Prompt de imagen B · Móvil

> Reencuadrá la fotografía elegida en formato vertical 9:16 desde un punto de vista un poco más alto y cercano. Conservá exactamente el local, la madera, la lámpara y la dirección de la luz. En el cuarto superior se reconocen los estantes y la lámpara hacia un costado. El resto es una superficie amplia de nogal despejada, con el centro libre y luz suave sobre el eje vertical. La mesa continúa más allá del borde inferior. Sin objetos nuevos, palabras, discos sobre la mesa ni elementos gráficos. Mantené la escala de la veta y la calidez natural.

### Integración y scroll

- Guardá recursos optimizados y versionados dentro del proyecto, por ejemplo en public/images/disqueria/. Documentá origen, variantes y prompts. Evitá URLs temporales. Prepará tamaños adecuados para móvil, portátil y escritorio en AVIF o WebP. Como referencia, apuntá a menos de 250 KB en móvil y 500 KB en escritorio para la toma inicial, ajustando según calidad visible.
- En Counter usá picture, source, srcset y sizes o una solución equivalente para descargar un solo encuadre adecuado. Reservá dimensiones y mostrale al usuario un fondo café estable si el archivo tarda o falla. La foto es decorativa. Evitá carga diferida de la imagen principal visible.
- La foto tiene una altura acotada al primer encuadre. Nunca la estires al alto del artículo. Fundí su borde inferior en una superficie oscura de bajo contraste, del mismo tono que el nogal en sombra. Si necesitás extender la mesa, usá un detalle fotográfico compatible sin uniones visibles. Mantené la hoja continua mientras se lee. Evitá repetir estantes, lámparas o alfombras en cada pantalla.
- Definí posiciones focales por ancho. Probá la transición entre la sala y el mostrador con el encabezado, la batea y la hoja. En landing, la tapa está a la derecha. En búsqueda, al centro. En lectura, a la izquierda. Usá luz amplia coherente en las tres. Si hace falta, modulá suavemente una capa de exposición localizada. La lámpara permanece fija.
- Retirá de la vista principal los lomos SVG y la madera sintética cuando la foto ya aporta esos materiales. Una sola alfombra visible alcanza. Evitá sumar la guarda anterior sobre una alfombra fotografiada. Nada de partículas, lluvia animada, humo ni sonido automático.

## 3. Materiales y tipografía

| Función | Color inicial |
|---|---|
| Sombra ambiente | #120E0B |
| Nogal profundo | #302018 |
| Madera iluminada | #62402B |
| Alfombra persa | #582327 |
| Luz ámbar | #DBA263 |
| Papel antiguo | #EDE0C4 |
| Tinta | #251D17 |
| Sello rojo | #AE3525 |

Usá estos tonos como guía para la interfaz y la calibración de la foto. Conservá Newsreader para títulos y relato, Instrument Sans para acciones e IBM Plex Mono para catálogo y tiempos. Comprobá el contraste sobre los píxeles reales en cada recorte. Protegé el texto con sombra ambiental o un degradado oscuro localizado, evitando cajas translúcidas genéricas. Reservá el verde para Spotify.

**Objetos.** Hacé que todos compartan la luz superior izquierda. Combiná sombra de contacto corta y oscura con sombra proyectada suave hacia abajo a la derecha. Cuando una funda sube, separá y suavizá la sombra. Al apoyarse, recuperá el contacto. Permití una rotación mínima de la funda en la landing, de uno o dos grados. Mantené el bloque de lectura horizontal, el texto nítido y las tapas completas en proporción 1:1.

**Papel.** Usá fibra fina de baja opacidad, un borde sutil, una sola marca de pliegue fuera de las líneas de texto y una pequeña marca editorial roja. El número de catálogo y la fecha ayudan a identificar la edición. Evitá manchas artificiales, papel quemado y ruido sobre las letras. La hoja y la lista de canciones pueden tener distinto gramaje visual. Inspirate en un inserto de LP y en revistas musicales de los setenta.

**Vinilo.** Dejá visible aproximadamente un tercio del diámetro por fuera de la funda, ajustando según el ancho disponible. Dibujá surcos finos agrupados por pistas, borde con espesor, agujero central y etiqueta asimétrica propia de Liner. Girá disco y etiqueta en un contenedor. El reflejo de la lámpara queda fijo en otra capa. Evitá patrones que produzcan parpadeo. El giro ambiental lento, de 24–32 segundos por vuelta, no representa reproducción de audio.

## 4. Diseñá el recorrido completo

### Vidriera pública

Componé un primer encuadre inmersivo de aproximadamente 80–95 svh en escritorio, flexible en pantallas bajas. Conservá marca y acceso superior. Usá la zona tranquila a la izquierda para el mensaje, con la tapa de ejemplo a la derecha apoyada cerca del límite entre mesa y estantes. El disco asoma y la nota cruza una esquina de la funda. Permití que las piezas se solapen de forma intencional. Eliminá el efecto de dos columnas rígidas y el rectángulo beige ancho que irrumpe debajo.

Probá este texto en la composición final.

> **Hoy tenemos un disco para vos.**
>
> Una recomendación por día, elegida a partir de lo que escuchás. Con toda la historia que viene adentro.
>
> **Descubrir mi disco ↗**
>
> Te mandamos un enlace a tu email para entrar.

El botón principal inicia el flujo real de ingreso. Conservá “Entrar” en la navegación. Identificá el álbum de muestra como ejemplo, mantené “Leer la nota” accesible con teclado y toque, y permití cerrar la hoja sin perder el lugar. Integrá el resto de la explicación en la continuación editorial de la página. Conservá el contenido útil y los enlaces. El usuario debe entender la propuesta y encontrar la acción principal sin hacer scroll en tamaños habituales.

### Acceso y conexión

Aplicá el mismo ambiente a Login, Gustos, ConnectSpotify y AccountMenu, con un encuadre más tranquilo y superficie estable para formularios y errores. Conservá la navegación, estados de foco y mensajes. Reservá el ritual de la batea para elegir el álbum.

### Búsqueda

Mientras se genera la recomendación, centrala en el área útil debajo del encabezado. Probá una batea de 380–480 px en escritorio y 75–85 vw en móvil. Dejá espacio arriba para levantar la funda. Colocá “Buscando tu disco…” debajo, con contraste suficiente. En esperas largas conservá el estado de progreso honesto y el control de pausa. Evitá porcentajes o pasos de backend inventados.

La batea se observa levemente desde arriba. Se distinguen el frente de madera, los laterales, los cantos de varias fundas y el espacio entre ellas. Usá de seis a ocho diseños originales de cartón con ilustraciones editoriales, collage, fotografía autorizada o tipografías de imprenta. Evitá la repetición obvia de cuadrados, círculos y franjas. No hagas pasar portadas de relleno por recomendaciones reales. Las fundas pivotan desde el borde inferior con una variación suave de ritmo entre 450 y 650 ms. La elección la hace Liner.

### Resultado y lectura

En escritorio llevá la misma funda del centro a su posición a la izquierda, con el vinilo detrás y el inserto saliendo hacia la derecha. Reservá el espacio final antes de animar. Ajustá el inicio de la hoja para evitar el gran hueco encima del título de la versión actual. El primer encuadre debe mostrar portada, artista, álbum, año, género, gancho y “Escuchar en Spotify” en condiciones normales. Priorizá legibilidad si el título ocupa varias líneas. Conservá la cuenta, fecha, catálogo y pausa.

Debajo de la tapa queda la lista de canciones con duraciones y detalles desplegables. La hoja continúa como una publicación musical con las cinco secciones en orden “Sobre el artista”, “El momento del disco”, “Qué pasaba en el mundo”, “Por qué vos” y “Prestá atención a”. Destacá la última como recomendación de escucha. Cuerpo de 17–19 px, interlínea cercana a 1,55 y unas 55–70 letras por línea cuando haya espacio. Evitá scroll interno y espacios muertos largos cuando falten canciones.

En móvil reencuadrá la escena. La funda termina centrada, con arco del vinilo visible y la hoja saliendo hacia abajo. Mostrá primero identidad del álbum, gancho y acción. Hacé accesibles canciones y notas sin atravesar una lista extensa para llegar al botón. Permití scroll, zoom y cambio de orientación durante la transición. Recortá únicamente planos decorativos.

## 5. Conservá y afiná la animación existente

Primero grabá el caso normal actual. Respetá la máquina de estados, la preferencia de movimiento, el margen para respuestas rápidas y los escenarios de desarrollo. Ajustá tiempos y geometría de forma coordinada. La continuidad visual de la misma funda es el criterio principal.

| Tiempo desde que llega el resultado con batea visible | Acción |
|---|---|
| 0–250 ms | Frenan las fundas vecinas. La elegida queda visible detrás del frente de la batea. |
| 250–500 ms | Reconocemos la portada real durante una pausa breve. |
| 500–1050 ms | La funda sube y libera el borde. La sombra se separa del cartón. |
| 850–1300 ms | Se acerca al lector, se endereza y viaja hasta su lugar definitivo. La batea pierde protagonismo detrás. |
| 1050–1650 ms | El vinilo se desliza desde el interior de la funda y empieza a girar. |
| 1150–1800 ms | La hoja impresa emerge desde detrás de la tapa, se apoya y queda lista para leer. |

Estos tramos se superponen. El total de referencia es 1,8 s. Evitá sumar seis esperas consecutivas. Probá como punto de partida 500 ms en encontrado, 550 ms en extraccion y 750 ms en apertura, con solapamientos internos en Motion. Ajustá también los tiempos locales de cada componente. Evitá que el cambio de fase desmonte un elemento en movimiento. No agregues demora a la petición ni bloquees acciones para terminar la animación.

- Seguí la misma tapa mediante un elemento persistente, layoutId o transformación entre posiciones medidas. Animá desde el centro real de la batea al destino real, incluso al cruzar el punto de corte de 1024 px. Evitá duplicados, saltos de escala, fundidos que sustituyen el recorrido y cambios bruscos de altura.
- Separá el frente de la batea del fondo. La funda permanece ocluida hasta superar el borde. La hoja nace detrás de la tapa con máscara local y el contenido impreso se desplaza con el papel. Liberá el recorte al llegar a reposo. Conservá un único contenido semántico.
- Si vuelve desde caché, entrá directo a reposo. Si la respuesta llega antes del margen existente de 220 ms, omití la batea y usá una apertura abreviada. Si la portada demora o falla, usá una funda tipográfica estable y mantené el enlace disponible.
- Si hay error, detené la escena y mostrá motivo y reintento. Limpiá temporizadores y efectos al desmontar o reintentar. Si se pausa durante la extracción, resolvé a la composición final. La pausa nunca interrumpe la red.
- Respetá prefers-reduced-motion y la preferencia manual existente. En modo reducido mostrá una batea quieta durante la espera y pasá al resultado sin giro ni desplazamientos. Pausá bucles fuera de vista o en pestaña oculta. Mantené un solo anuncio aria-live, controles con foco visible y objetivos táctiles de aproximadamente 44 px.

## 6. Mapa técnico y orden de trabajo

El proyecto usa React 19, TypeScript, Vite, Tailwind 4 y Motion 12. Aprovechá lo instalado. No agregues un motor 3D para esta escena.

1. Revisá src/App.tsx y src/scene/DevScene.tsx. Tomá capturas iniciales con el simulador. Identificá las ramas de caché, error y acceso real.
2. Trabajá la foto y el montaje en src/scene/Counter.tsx y src/app.css. Conservá el contrato de Counter o actualizá todos sus usos. Revisá lightX, lightY y rug para que no dupliquen luz o alfombra.
3. Ajustá primero el resultado estático en src/components/DiscoveryView.tsx, src/scene/RecordSleeve.tsx, Vinyl.tsx, Insert.tsx y src/components/Tracklist.tsx. Verificá que sea excelente con movimiento desactivado.
4. Ajustá src/scene/Crate.tsx, DiscoveryScene.tsx, phase.ts y useScenePhase.ts. Revisá useMotionPref.ts y ampliá phase.test.ts si cambia el comportamiento. Mantené src/components/DailyDiscovery.tsx a cargo de los datos. Evitá disparar nuevas solicitudes por animaciones o cambios de tamaño.
5. Adaptá src/screen/Landing.tsx y src/screen/landing/Preview.tsx, luego los flujos de ingreso. Reutilizá materiales, encuadres y componentes sin duplicar lógica.
6. Priorizá transform y opacity. Evitá filtros grandes animados y cálculos de layout por fotograma. Comprobá que el fondo no desplace la interfaz al decodificarse. Si la foto se descarga lentamente, la aplicación sigue siendo utilizable.

## 7. Pruebas y entrega

Ejecutá npm run dev para el simulador. Usá la URL local que indique Vite. Estos casos existen solo en desarrollo.

| Ruta | Verificá |
|---|---|
| /?escena=normal | Continuidad del disco desde la batea hasta el papel abierto |
| /?escena=lenta | Batea centrada, ritmo, mensaje, pausa y consumo durante espera prolongada |
| /?escena=instantanea | Sin destello de batea ni demora artificial |
| /?escena=error | Error legible, reintento y ausencia de falsa selección |
| /?escena=cache | Resultado inmediato sin repetir el ritual |
| /?escena=larga | Título largo completo, acción accesible y hoja sin recortes |
| /?escena=clara y /?escena=saturada | Portada fiel y contraste del entorno |

Probá además la landing real, la nota desplegable, acceso, menú, pistas y Spotify en la medida en que haya sesión disponible. Distinguí lo simulado de lo validado con sesión. Verificá 360, 390, 768, 1024, 1440 y 1920 px, una pantalla de portátil baja y zoom al 200 %. Revisá teclado, reducción de movimiento, pausa en plena extracción, falta de imagen y cambio de tamaño. Medí contraste mínimo de 4,5 a 1 para texto normal y 3 a 1 para texto grande. Ejecutá npm run lint, npm test y npm run build. Informá fallos preexistentes y pendientes con precisión.

Entregá capturas comparables de antes y después, landing y dashboard en móvil y escritorio, búsqueda centrada, un fotograma de la extracción y una grabación breve del recorrido completo. Incluí las rutas de los recursos fotográficos, su procedencia, archivos modificados, resultados de pruebas y límites de verificación. Mantené el simulador fuera de producción y excluí datos personales de la evidencia.

**Revisión final.** Mirá una captura sin leer el texto. ¿Se reconoce una disquería real con profundidad, luz y materiales? Reproducí la extracción a velocidad normal. ¿Podés seguir con el dedo la misma funda hasta que sale la nota? Leé dos párrafos con el disco girando. ¿La mirada se queda en la historia? Corregí la composición, las sombras o el ritmo si alguna respuesta es negativa antes de dar el trabajo por terminado.
