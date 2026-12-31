# QuincenaFlow · PWA de Finanzas Personales

PWA instalable (móvil y escritorio) para controlar tu dinero por **quincena (15 y 30 de cada mes)** en **USD ($)**, con apartados fijos (alquiler, suscripciones), gastos variables por categoría, metas de ahorro (ej. armar tu PC), exportación **CSV**, sincronización en la nube con **Supabase** (correo y contraseña) y **FinBot**, un botsito animado que reacciona a cada movimiento.

## Características del MVP

- **Disponible de la quincena primero:** Al abrir la app ves cuánto te queda libre en esta quincena, tus días restantes y tu **colchón mínimo** para no quedarte en cero.
- **FinBot animado:** Personaje SVG/CSS ligero que reacciona cuando cobras, gastas, apartas dinero, ahorras para una meta o te acercas al colchón mínimo.
- **Apartados fijos (sobres):** Divide automáticamente tus gastos mensuales (por ejemplo, tu parte del alquiler `$100/mes` → `$50` por quincena) y suscripciones.
- **Gastos variables:** Registro rápido (`+ Gasto`) por categoría (Comida, Salidas, Regalos, Transporte, Suscripciones, Vivienda, Salud, Otros) con gráfica de desglose.
- **Metas de ahorro:** Seguimiento visual de metas como *Armar mi PC* con abonos seguros sin tocar el colchón.
- **Cierre de quincena:** Elige cada quincena si **acumular lo que sobró** para la siguiente o **enviarlo a una meta** respetando tu colchón mínimo.
- **Exportación CSV:** Descarga tus movimientos (UTF-8 BOM, compatible con Excel y Google Sheets).
- **Diseño Liquid Glass:** Aplicado exclusivamente en la capa de navegación, controles flotantes, barra inferior móvil y modales, con superficies de datos nítidas y soporte para `prefers-reduced-transparency` y `prefers-reduced-motion`.
- **Nube + Modo local:** Funciona de inmediato en modo local y se conecta a **Supabase** (Auth correo/contraseña + PostgreSQL con RLS) al agregar tus variables de entorno.

## Cómo ejecutarla en local

```bash
npm install
npm run dev
```

Abre `http://localhost:3000`.

## Conectar Supabase (opcional para sincronizar en la nube)

1. Crea un proyecto gratis en [Supabase](https://supabase.com).
2. En el **SQL Editor**, ejecuta el archivo [`supabase/schema.sql`](./supabase/schema.sql).
3. Copia `.env.example` a `.env.local` y coloca tu `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Reinicia `npm run dev` y usa el botón **Local / Iniciar sesión** dentro de la app.
