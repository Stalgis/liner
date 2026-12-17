# Freemium con días fijos y Generación a demanda

Liner tiene que pagarse sola: cada **Generación** cuesta plata (Claude), y un usuario que entra todos los días genera unas 30 por mes. Por eso Liner es freemium. Un usuario sin **Membresía** recibe su **Descubrimiento del día** solo los lunes, miércoles y viernes. Un **Socio** lo recibe todos los días y además tiene el **Filtro del día** y el **Resumen mensual**. Los Descubrimientos se generan cuando el usuario abre Liner, no por adelantado. Cuando un Socio deja de pagar, conserva su **Discoteca** y sus **Reseñas**, y vuelve a los días fijos. El cobro, en dólares y con un merchant of record (Paddle), se implementa recién cuando la beta cerrada muestra que la gente vuelve.

## Considered Options

- **Solo donaciones**: casi nunca cubren el costo de un producto que gasta en cada uso.
- **Todo pago con prueba gratis**: cada usuario se paga solo, pero muy poca gente se suma a una app que todavía no conoce.
- **3 días a elección por semana para el usuario sin Membresía**: quien entra todos los días se queda sin disco desde el jueves y lo vive como un castigo. Los días fijos se explican en una frase y dejan un lugar natural para ofrecer la Membresía ("hoy el disco es para Socios").
- **Generar todo por la noche con la Batch API (50% más barato)**: obliga a pagar Descubrimientos de gente que ese día no entra, y rompe el Filtro del día, que se elige antes de revelar el disco.
- **Esconder la Discoteca al que cancela**: no ahorra nada (los datos ya están guardados) y le saca a la persona el principal motivo para volver.

## Consequences

- Hace falta saber, para cada usuario, si es Socio, y para cada fecha, si le toca Descubrimiento.
- Los topes de Generaciones (por usuario y global) y el techo de gasto en la consola de Anthropic siguen siendo la red de seguridad: el freemium no reemplaza a los límites.
- Los participantes de la beta cerrada son **Socios fundadores**: pagan su primer año a mitad de precio.
- El paso al cobro está condicionado a dos números de la beta: que al menos el 40% abra Liner 3 o más días por semana en la semana 3, y que cada Descubrimiento cueste menos de USD 0,07.
