# Armá tu PC ideal (Lagu Store)

Aplicación web simple (HTML/CSS/JS) para recomendar una PC en función de:

- Presupuesto (USD)
- Objetivo principal (gaming, edición, streaming, oficina o programación)
- Programas que piensa usar la persona

## Fuente de productos y precios

La app usa **exclusivamente** datos del catálogo de tu web:

- `https://lagustore.com.ar/catalogo.json`

Los productos mostrados y el total estimado salen del campo `precio_final` de ese catálogo.

## Cómo usar

1. Abrí `index.html` en tu navegador (idealmente con servidor local).
2. Completá presupuesto, objetivo y programas.
3. Hacé click en **Generar recomendación**.

La recomendación es orientativa y usa solo productos de Lagu Store.
