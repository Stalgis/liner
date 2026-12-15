# Login propio y Gustos de varias fuentes, no login con Spotify

Liner quiere ser público, pero una app de Spotify en Development Mode admite solo 5 usuarios en su allowlist, y la extended quota solo se le da a organizaciones registradas con ~250.000 usuarios activos por mes (2026). Por eso Liner tiene su propia cuenta de usuario y arma los **Gustos** de cada uno (los artistas y álbumes que elige el usuario) con varias fuentes: elegidos a mano, Last.fm, o Spotify para quien esté en la allowlist. Las **Reseñas** también orientan cada Descubrimiento del día, pero no cambian los Gustos. El servidor usa la API de Spotify solo con credenciales de la app (Client Credentials), para buscar discos, tapas y links.

## Considered Options

- **Seguir con el login de Spotify**: es la experiencia más directa (los Gustos salen solos de tu top), pero deja la app limitada a 5 personas.
- **Pedir el export de datos de Spotify, o leer playlists públicas**: el export tarda días, y Spotify viene cerrando el acceso a playlists ajenas y algorítmicas.

## Consequences

- El usuario de Liner ya no es "un ID de Spotify": la Discoteca, las Reseñas y los Gustos se guardan del lado del servidor, asociados a la cuenta de Liner, y no en el localStorage del navegador.
- Conectar Spotify pasa a ser opcional y solo está disponible para quienes estén en la allowlist.
