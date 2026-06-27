# ATLAS · BBL — Dashboard ejecutivo

App web (React + PWA) para que la directiva vea el estado del negocio en `atlas.bbl.cl`.
Lee un único snapshot diario pre-calculado en Supabase, servido vía webhook n8n.
El navegador nunca toca Supabase ni la service_role_key.

## Arquitectura
```
Directiva → atlas.bbl.cl (React/Nginx, este repo)
          → webhook n8n  (workflow atlas_api: login + lee snapshot)
          → Supabase     (tabla atlas_contexto_diario)

Cron 7AM Santiago → workflow atlas_snapshot_diario → RPC atlas_generar_snapshot() → puebla la tabla
```

## Pasos de despliegue

### 1. Supabase (ya hecho)
- Tabla `atlas_contexto_diario` creada.
- Función `atlas_generar_snapshot()` creada y probada.

### 2. n8n
- Importar `atlas_snapshot_diario.json` → activar (cron 7AM).
- Importar `atlas_api.json` → **editar el nodo "Validar Login"**: cambiar las claves
  de los 3 usuarios y el TOKEN_SECRET. Activar.
- Copiar la URL de producción del webhook (algo como
  `https://n8n.hyperfunnel.cl/webhook/atlas-api`).

### 3. Coolify
- Nuevo recurso → desde este repositorio (o subir como tarball).
- Build pack: **Dockerfile**.
- Variable de build: `VITE_ATLAS_API` = la URL del webhook del paso 2.
- Dominio: `atlas.bbl.cl` (Coolify gestiona SSL automático).
- Deploy.

### 4. Listo
La directiva entra a `https://atlas.bbl.cl`, inicia sesión, y puede
"Agregar a pantalla de inicio" para usarla como app instalada (PWA).

## Desarrollo local
```bash
cp .env.example .env   # editar VITE_ATLAS_API
npm install
npm run dev
```
