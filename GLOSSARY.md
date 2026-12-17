# Liner

Descubrimiento musical diario: a partir de los gustos del usuario en Spotify, Liner elige cada día un álbum que probablemente no conoce y le cuenta la historia detrás antes de darle play.

## Language

**Descubrimiento del día**:
El álbum que Liner le propone a un usuario para una fecha dada, junto con sus **Liner notes**. Es uno solo por usuario y por día.
_Avoid_: Recomendación, pick, álbum del día

**Liner notes**:
El texto que acompaña al **Descubrimiento del día** y cuenta quién es el artista, en qué momento sacó el disco, qué pasaba en el mundo, por qué se lo proponemos y qué escuchar.
_Avoid_: Descripción, reseña

**Álbum disponible**:
Un álbum que existe en el catálogo de Spotify con el mismo artista y el mismo título que propuso Liner. Que esté disponible no garantiza que las **Liner notes** sean correctas.
_Avoid_: Álbum verificado, álbum validado

**Generación**:
Cada vez que Liner arma un **Descubrimiento del día** nuevo con Claude, termine bien o mal. Mostrar uno que ya estaba armado no es una Generación. Las Generaciones son lo que cuesta plata y lo que cuentan los límites diarios: por usuario y para todo Liner.
_Avoid_: Pedido, request, intento

**Gustos**:
Los artistas y álbumes que un usuario eligió como punto de partida para su **Descubrimiento del día**. Son solo lo que él eligió: sus **Reseñas** también orientan la elección, pero no cambian sus Gustos.
_Avoid_: Perfil musical, preferencias, top

**Discoteca**:
La lista de todos los **Descubrimientos del día** que recibió un usuario, cada uno con su tapa, su título y su **Reseña** si la escribió.
_Avoid_: Historial, biblioteca, archivo

**Escuchado**:
La marca que el propio usuario le pone a un **Descubrimiento del día** para decir que lo escuchó. Liner no lo detecta solo.
_Avoid_: Reproducido, visto

**Reseña**:
La opinión de un usuario sobre un **Descubrimiento del día** **Escuchado**: un puntaje, un texto breve y su canción favorita del disco.
_Avoid_: Review, calificación, comentario

**Resumen mensual**:
El repaso de un mes de **Descubrimientos del día** de un usuario: cuántos recibió y cuántos quedaron **Escuchados**, su mejor puntuado, lo que más le gustó y sus canciones favoritas de las **Reseñas**.
_Avoid_: Wrapped, recap, resumen semanal

**Preferencia**:
Una condición fija y opcional que el usuario guarda junto a sus **Gustos** (por ejemplo, "en español") y que se aplica a todos sus **Descubrimientos del día**. Se elige de una lista cerrada.
_Avoid_: Filtro permanente, ajuste

**Filtro del día**:
Una condición opcional que el usuario elige de una lista cerrada antes de revelar su **Descubrimiento del día** y que vale solo para ese día. No da un segundo disco: orienta el único del día.
_Avoid_: Búsqueda, pedido, mood

**Socio**:
Un usuario con la **Membresía** activa. Recibe un **Descubrimiento del día** todos los días y puede usar el **Filtro del día** y el **Resumen mensual**. Un usuario sin Membresía recibe su Descubrimiento del día solo los lunes, miércoles y viernes. Cuando un Socio deja de pagar, conserva su **Discoteca** y sus **Reseñas**.
_Avoid_: Premium, Pro, suscriptor, usuario pago

**Membresía**:
Lo que un usuario paga, por mes o por año, para ser **Socio**.
_Avoid_: Suscripción, plan, plan pago

**Socio fundador**:
Un **Socio** que participó en la beta cerrada de Liner y por eso paga su primer año de **Membresía** a mitad de precio.
_Avoid_: Early adopter, beta tester
