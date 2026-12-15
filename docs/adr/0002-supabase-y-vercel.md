# Supabase para datos y login, y seguimos en Vercel

Las cuentas de Liner, los **Gustos**, la **Discoteca**, las **Reseñas** y el **Resumen mensual** se guardan en Supabase (Postgres + Supabase Auth con Google y magic link), y el deploy sigue en Vercel. Los datos son relacionales y el Resumen mensual es una consulta de agregación por mes, algo natural en SQL. Además no hay que migrar el deploy que ya funciona.

## Considered Options

- **AWS Amplify Gen 2** (Cognito + DynamoDB/AppSync + Lambda): pone todo en una sola cuenta de AWS y las funciones pueden durar más. Lo descartamos porque DynamoDB obliga a diseñar de antemano cada consulta del Resumen mensual, porque había que migrar el deploy de Vercel, y porque son más conceptos nuevos para aprender a la vez.
- **Neon + Auth.js** o **Clerk + otra base**: son dos proveedores para algo que Supabase resuelve con uno solo.
