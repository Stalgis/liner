# Liner · La disquería de las siete

## Encargo para el agente de diseño y frontend

Trabajá en el repo SpotifyPlay. Diseñá, implementá y probá el rediseño de Liner. Referencia del producto actual [liner-rho.vercel.app](https://liner-rho.vercel.app/). Revisá primero las instrucciones del repo y el estado de Git. Respetá cambios ajenos. Presentá un plan breve y seguí con la implementación local. Entregá una experiencia funcional con datos reales y evidencia visual. Dejá el despliegue fuera de este encargo.

**La escena que tiene que quedar en la memoria** es el instante en que alguien detrás del mostrador encuentra un disco para vos, lo saca de la batea y te lo acerca con una nota adentro. Todo el recorrido se organiza alrededor de esa misma funda. Si tapás el logo, la forma de encontrar el disco y leer su historia debería seguir siendo reconocible como Liner.

### Qué conservar y qué cambiar

Liner elige un álbum a partir de tus escuchas, te cuenta por qué te puede gustar y te lleva a Spotify. La elección es automática. El usuario mencionó descubrimiento semanal. Las capturas, DailyDiscovery, la caché por fecha y /api/daily hoy son diarios. Mantené esa frecuencia. Separá los textos de fecha y la lógica de datos de la escena animada para poder reutilizarla en una edición semanal. Si encontrás un flujo semanal ya implementado, aplicale también la escena con su propia cadencia. Evitá prometer una función que todavía no existe.

Si tenés las cinco capturas, usá la primera como referencia de ambiente. Las dos siguientes muestran la landing actual con Machine Dreams de Little Dragon. Las dos últimas muestran el dashboard y el scroll de Inspiration Information de Shuggie Otis. Tomalas como inventario de contenido. No publiques las capturas, datos de cuenta ni imágenes de Pinterest. Si faltan las imágenes, seguí esta descripción.

Hoy la landing separa un titular enorme y una tarjeta blanca de demostración sobre un fondo marfil casi vacío. El dashboard repite dos columnas, líneas finas y una tapa con apenas un borde negro asomando. Conservá el cuidado editorial, la marca roja, el número de catálogo y la voz rioplatense. Cambiá la escala, la profundidad y la relación entre los objetos. El papel claro pasa a ser algo que se puede sacar del sobre.

## Dirección de arte

Imaginá una disquería independiente al anochecer. Mirás apenas desde arriba. Una lámpara fuera de cuadro a la izquierda ilumina la veta de una mesa de nogal. Al fondo se distinguen cantos de discos y separadores de cartón en penumbra. Por debajo del borde de la mesa asoma una alfombra persa gastada en granate, tabaco y crema. El centro de luz cae sobre la tapa. La periferia se pierde en sombra cálida. Elegí dos o tres indicios materiales por encuadre. La sensación tiene que sobrevivir en un teléfono.

- Construí el ambiente por planos independientes. Fondo oscuro de bajo detalle, superficie de madera con veta a escala real, objetos con sombras de contacto y papel mate. Dibujá una guarda textil original en SVG o usá texturas locales con licencia verificada. Usá un único sentido de luz. Al elevarse una funda, separá y suavizá su sombra. Evitá filtros sobre el arte del álbum, ruido sobre texto y fotos de stock a pantalla completa.
- Paleta inicial ajustable tras medir contraste. Sombra #16110F, nogal #482C20, madera iluminada #855333, alfombra #6B292B, ámbar #EAB676, papel #F2E5CB, tinta #281D17 y rojo del sello #B8321F. Reservá el verde para Spotify. Definí pares de texto y fondo independientes para ambiente y papel. Revisá menús, bordes, inputs y estados de foco en ambos.
- Usá la serif editorial existente para títulos y relato, sans para acciones y mono para catálogo, año y duración. Probá títulos de 40–64 px en escritorio y 30–42 px en móvil. Cuerpo de 17–19 px, interlínea 1.55 y líneas de 55–70 caracteres cuando haya espacio. Respetá las mayúsculas originales y permití títulos largos.
- Evitá grillas de tarjetas iguales, cápsulas para cada dato, vidrio desenfocado, luces de neón, brillos en los botones y sellos vintage de adorno. Un detalle propio basta. Por ejemplo, repetí el círculo rojo de Liner en la etiqueta del vinilo y en la marca de impresión del inserto.

## Recorrido

**Vidriera pública.** En src/screen/Landing.tsx y src/screen/landing/ componé una sola escena de mostrador. Marca y Entrar en una franja discreta. A la izquierda, probá “Un disco por día, elegido para vos.” y “Antes de darle play, conocé la historia que viene adentro.” Conservá la explicación del acceso por email. A la derecha, la tapa de ejemplo a gran escala apoyada en madera y una hoja que asoma con una frase editorial real. Identificá el ejemplo. Permití desplegar la hoja con “Leer la nota” por toque, clic o teclado. Conservá los enlaces existentes. Debajo, integrá el contenido explicativo como continuación del mostrador. Eliminá el gran hueco antes de la segunda sección. El primer pantallazo ya tiene que mostrar qué recibo y cómo entro.

**Entrada y conexión.** Llevá los mismos materiales y tipografía a Login, Gustos, ConnectSpotify y AccountMenu. Mantené breves los pasos, los mensajes de error visibles y los controles familiares. Reservá la batea para la recomendación. La verificación de sesión y la conexión inicial tienen su propio estado discreto.

**Dashboard.** Arriba, marca, cuenta, fecha y catálogo. En escritorio probá una mesa de 1160–1280 px de ancho útil. A la izquierda, funda de 360–460 px con el vinilo girando en segundo plano, parcialmente recortado por el borde de la escena. Que se distinga la etiqueta. A la derecha, un inserto de papel que sale de la funda y se apoya sobre la mesa. Arriba del pliegue deben verse álbum, artista, año, género, gancho y “Escuchar en Spotify”. La acción abre el enlace real. El giro es ambiental y nunca indica reproducción.

**Lectura.** Al bajar, mantené la continuidad del papel. La lista de temas con duración y detalles expandibles queda bajo la tapa, como el dorso de la funda. La nota se lee como una pequeña publicación, con subtítulos y párrafos en lugar de una tabla de campos. Conservá en orden “Sobre el artista”, “El momento del disco”, “Qué pasaba en el mundo”, “Por qué vos” y “Prestá atención a”. Usá este último como cierre destacado. Evitá un contenedor con scroll interno.

**Móvil.** Encuadrá de nuevo la escena. Tapa de aproximadamente 65–72 vw, arco del disco visible a la derecha, hoja extraída hacia abajo. Priorizá título, artista, gancho y acción antes de la lista completa. Después ofrecé acceso directo a canciones y notas con anclas si la página queda larga. Permití scroll natural durante la transición. Recortá solo las capas decorativas. Nada esencial depende del hover.

## Coreografía obligatoria

Construí primero el estado final estable y después animá cómo se llega a él. Separá la fase visual del estado de red. Usá estos tiempos como punto de partida y ajustalos viendo la secuencia grabada.

| Momento | Acción visible | Condición de salida |
| --- | --- | --- |
| Buscando | En una batea de madera, 6–8 fundas superpuestas se hojean de atrás hacia adelante. Cada 450–650 ms una bascula sobre su borde inferior y deja ver la siguiente. Variá apenas el ángulo y el desgaste de los cantos. | Mientras haya una petición real pendiente. |
| Encontrado | Al llegar el resultado, la siguiente funda visible lleva la tapa real. Frená el movimiento de las vecinas en 120–180 ms. | No esperes a completar una vuelta. |
| Extracción | Esa misma funda sube cerca de un tercio de su altura, libera el borde frontal de la batea y se endereza hacia el lector en 380–480 ms. Las demás quedan atrás. | La funda aterriza en su ubicación definitiva sin cortes. |
| Apertura | Desde detrás de la tapa deslizan el disco y el inserto en planos diferentes. El disco queda atrás. La hoja cruza el borde de la funda y se acomoda a la derecha o abajo en 420–550 ms. Superponé unos 120 ms con la fase anterior. | El texto viaja impreso sobre la hoja y queda quieto para leer. |
| Reposo | El disco gira lentamente, una vuelta cada 24–32 s. Surcos concéntricos, etiqueta asimétrica con marca roja y reflejo tenue fijo respecto de la lámpara. | Pausá fuera de vista, en pestaña oculta o por preferencia del usuario. |

La batea debe tener frente, fondo y oclusión real. Mientras buscás, usá fundas gráficas originales sin nombres ficticios. Ninguna parece un botón. El usuario percibe que alguien hojea discos por él. Evitá una cinta horizontal de portadas flotantes. Para que la extracción resulte creíble, mantené el mismo objeto entre planos mediante layoutId de Motion o una transformación equivalente. Separá los envoltorios de traslación, giro y reflejo. La hoja arranca oculta tras la funda mediante una máscara local. Retirá el recorte al asentarse para admitir notas de cualquier largo.

### Casos que definen la calidad

- Caché local válida o regreso al dashboard ya leído. Mostrá el resultado de inmediato, con el giro ambiental permitido. Evitá repetir la búsqueda al abrir una canción, cambiar foco o volver de Spotify.
- Respuesta casi instantánea. Omití la batea si todavía no se mostró y hacé una apertura breve. Nunca agregues espera artificial. Si la imagen tarda o falla, usá una funda tipográfica con título y artista, sin bloquear el enlace ni cambiar las dimensiones.
- Espera larga. Mostrá “Buscando tu disco…” y, si hace falta, “Seguimos preparando tus notas.” Sin porcentajes inventados. Ofrecé “Pausar movimiento” para los bucles y guardá la preferencia. Pausar el movimiento deja avanzar la petición y muestra el resultado.
- Error. Detené la escena, conservá el motivo útil y el reintento existente. Nunca levantes una funda como si hubiera éxito. Cancelá animaciones y temporizadores obsoletos al reintentar, desmontar o cambiar de usuario.
- Movimiento reducido. Con prefers-reduced-motion usá una batea quieta y pasá directamente a la composición final sin desplazamiento ni giro. Usá un único estado anunciado con aria-live polite, decoraciones aria-hidden y contenido semántico en el DOM. Sin duplicar enlaces ni mover el foco al resolver la petición.

## Implementación y verificación

1. Revisá src/App.tsx, src/app.css, src/components/DailyDiscovery.tsx, Sleeve.tsx y Tracklist.tsx. El stack ya trae React 19, TypeScript, Vite, Tailwind 4 y Motion 12. Usá motion/react y CSS. Revisá la animación vinyl-out existente para evitar dobles transformaciones.
2. Definí los colores y materiales compartidos. Armá la vista final y probala con tapas claras, oscuras, saturadas y títulos largos. Ajustá después la landing y las pantallas de acceso.
3. Sustituí DailySkeleton por la batea y mantené una escena estable al pasar de loading a pick. Conservá localDate, loadDaily, saveDaily, historial, reintentos, autenticación Supabase, Spotify y /api/daily. La animación no debe generar llamadas extra ni cambiar el contrato del backend. Usá datos de prueba locales aislados si falta una sesión.
4. Animá preferentemente transform y opacity. Reservá espacio para la portada. Evitá recalcular el layout por fotograma, animar desenfoques grandes o añadir un motor 3D. Verificá la fluidez en móvil y la limpieza de efectos bajo StrictMode.
5. Ejecutá npm run lint, npm test y npm run build. Probá a 360, 390, 768 y 1440 px, con teclado y zoom al 200 %. Medí contraste de texto normal de al menos 4.5 a 1. Apuntá a controles táctiles de 44 px. Revisá menú de cuenta, login, conexión, enlace a Spotify, canciones expandibles y las cinco notas.
6. Entregá capturas de landing y dashboard en escritorio y móvil, y una grabación corta de la búsqueda hasta la lectura. Incluí evidencia del camino con caché, error y movimiento reducido. Enumerá archivos modificados, procedencia de recursos, pruebas ejecutadas y cualquier estado que solo hayas validado con datos simulados. No publiques credenciales ni datos personales.

**Prueba de aceptación visual.** Mirá la grabación sin audio. ¿Se puede señalar con el dedo la funda elegida y seguirla sin perderla hasta que sale el papel? ¿Se entiende de dónde viene la luz? ¿Se puede leer una nota larga sin que el giro distraiga? Si alguna respuesta es negativa, ajustá primero composición, oclusiones y ritmo antes de sumar decoración.
