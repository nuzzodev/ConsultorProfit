# Consultor de Precios

Aplicación web de consulta y gestión de precios e inventario, pensada para equipos que necesitan ver y actualizar información comercial en tiempo real desde una red local.

Integra datos maestros de un ERP alojado en SQL Server (esquema Profit) con una base PostgreSQL propia donde se guardan precios locales, costos, imágenes, usuarios, sesiones y auditoría.

![Nuxt](https://img.shields.io/badge/Nuxt-4-00DC82?logo=nuxt&logoColor=white)
![Vue](https://img.shields.io/badge/Vue-3-4FC08D?logo=vue.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue.svg)

## Características

- **Buscador de artículos** con filtros combinables por línea, sublínea, color, categoría y almacén, paginación y ordenamiento.
- **Detalle de artículo** con precio detal, precio mayor, costo, stock por almacén, stock en tránsito e imágenes.
- **Visibilidad por permisos**: cada rol decide si puede ver precio detal, precio mayor, costo y si puede editarlos.
- **Edición de precios, costos e imágenes** de artículos con registro de auditoría.
- **Actualización masiva** mediante plantilla Excel: descarga, carga y validación de artículos.
- **Exportación a PDF** del listado de artículos y de reportes de consistencia.
- **Análisis de ventas y stock**: subida de un PDF de ventas, cruce con stock actual y en tránsito, y descarga del análisis en PDF o Excel.
- **Verificación de consistencia** entre los artículos locales y el ERP, con detección de huérfanos y ejecución nocturna programable.
- **Gestión de usuarios, roles y permisos** con activación/desactivación de cuentas.
- **Auditoría** de solicitudes y acciones relevantes.
- **Sesiones seguras** con token opaco, hash en base de datos y cookie `httpOnly`.
- **Recuperación de contraseña** mediante código administrado por el administrador.
- **Tema claro/oscuro**, tamaño de fuente configurable y diseño responsive.

## Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Framework | Nuxt 4 (SSR), Vue 3, TypeScript |
| Servidor | Nitro / H3 |
| UI | Bootstrap 5, Bootstrap Icons, SweetAlert2, Animate.css |
| Base local | PostgreSQL + Drizzle ORM |
| ERP de origen | SQL Server (`mssql`, solo lectura recomendada) |
| Documentos | PDFKit, pdf-parse / pdfjs-dist, ExcelJS |
| Autenticación | Sesiones propias con bcrypt |
| Utilidades | dotenv, tsx |

## Arquitectura

```text
Navegador (Vue 3 / Bootstrap)
        │  SSR + API
        ▼
Nuxt 4 / Nitro (server/api, middleware, services)
        │                                  │
        ▼                                  ▼
PostgreSQL local                    SQL Server ERP
usuarios, roles, sesiones,          artículos, catálogos,
auditoría, precios locales,         stock (consultas de lectura)
imágenes y consistencia
```

- `app/`: páginas, layouts, componentes, composables, middleware de rutas y estilos.
- `server/`: endpoints de API, middleware de autenticación y auditoría, servicios, repositorios, acceso a datos y generación de PDF/Excel.
- `shared/`: tipos, roles y matriz de permisos compartida entre cliente y servidor.
- `drizzle/`: migraciones SQL y metadatos de Drizzle.
- `server/database/seed.ts`: seeder idempotente de roles y usuario administrador inicial.

## Requisitos

- Node.js `^22.22.3 || ^24.15.0 || >=26.0.0` (recomendado Node 24 LTS actualizado)
- npm 10+
- PostgreSQL 14+
- Acceso a una base SQL Server con el esquema del ERP que se quiera consultar
- Opcional: SQL Server puede estar en otra máquina de la red local; se recomienda un usuario de solo lectura

## Instalación

```bash
git clone https://github.com/nuzzodev/consultor-de-precios.git
cd consultor-de-precios
npm install
```

### 1. Variables de entorno

Copiá el archivo de ejemplo y completá los valores:

```bash
cp .env.example .env
# Windows PowerShell:
# Copy-Item .env.example .env
```

Variables principales:

| Variable | Descripción |
| --- | --- |
| `PROFIT_DB_USER` | Usuario de SQL Server para el ERP de origen |
| `PROFIT_DB_PASSWORD` | Contraseña del usuario anterior |
| `PROFIT_DB_SERVER` | IP o host del servidor SQL Server |
| `PROFIT_DB_NAME` | Nombre de la base del ERP |
| `DATABASE_URL` | Cadena de conexión PostgreSQL local, por ejemplo `postgresql://usuario:pass@localhost:5432/consultor_precios` |
| `USER_RECOVER_CODE` | Código global de recuperación de contraseñas, conocido solo por el administrador |
| `AUTH_COOKIE_SECURE` | `true`/`false` para forzar el flag `Secure` de la cookie; si se omite se detecta por protocolo |
| `HOST` / `PORT` | Host y puerto del servidor (por defecto `0.0.0.0:5000`) |
| `CONSISTENCY_CRON_ENABLED` | Habilita la verificación nocturna de consistencia |
| `CONSISTENCY_CRON_SCHEDULE` | Expresión de horario (por defecto `0 18 * * *`) |
| `CONSISTENCY_CRON_MAX_RETRIES` | Reintentos ante caída del ERP |
| `CONSISTENCY_CRON_RETRY_INTERVAL` | Intervalo entre reintentos en milisegundos |
| `CONSISTENCY_BATCH_SIZE` | Cantidad de artículos consultados por lote |

Variables opcionales del seeder:

| Variable | Descripción |
| --- | --- |
| `SEED_ADMIN_ID_CARD` | Cédula del administrador inicial (por defecto `V-00000001`) |
| `SEED_ADMIN_PASSWORD` | Contraseña del administrador; si se omite y el usuario es nuevo, se genera una aleatoria |
| `SEED_ADMIN_NAME` | Nombre del administrador (por defecto `Administrador`) |
| `SEED_ADMIN_LAST_NAME` | Apellido del administrador (por defecto `Sistema`) |

> `.env` está ignorado por Git. No subas credenciales reales al repositorio.

### 2. Base de datos PostgreSQL

Creá una base vacía en PostgreSQL y aplicá las migraciones:

```bash
npx drizzle-kit migrate
```

### 3. Datos iniciales (seed)

```bash
npm run db:seed
```

El seeder es idempotente y:

1. Crea los roles del sistema (`admin`, `vendedor`, `consultor`, `gestor`, `auditor`, `cajero`) si faltan.
2. Crea el usuario administrador inicial activo.
3. Si el usuario nuevo no tiene contraseña definida por `SEED_ADMIN_PASSWORD`, genera una aleatoria y la muestra una sola vez en consola.

Si el usuario ya existe, no lo duplica: se asegura de que tenga rol `admin`, esté activo y, si se pasó `SEED_ADMIN_PASSWORD`, actualiza su contraseña.

## Ejecución

```bash
# Desarrollo
npm run dev
```

La aplicación queda disponible en `http://localhost:5000`.

```bash
# Build de producción
npm run build

# Iniciar build
node .output/server/index.mjs
```

## Roles y permisos

La fuente de verdad está en `shared/utils/permissions.ts`.

| Rol | Permisos principales |
| --- | --- |
| `admin` | Todos: usuarios, auditoría, gestión, reportes, consistencia, artículos, precios, costos y exportaciones |
| `gestor` | Panel de gestión, reporte de ventas, artículos, precio detal/mayor, edición, costos y exportaciones |
| `vendedor` | Ver artículos, precio detal y exportar artículos |
| `auditor` | Ver artículos, precio detal/mayor, costos y exportar artículos |
| `cajero` | Ver artículos, precio detal/mayor y exportar artículos |
| `consultor` | Ver artículos |

## Seguridad y alcance

- Las contraseñas se almacenan con `bcrypt`.
- Las sesiones usan tokens aleatorios de 48 bytes; en PostgreSQL solo se guarda su hash SHA-256, con cookie `httpOnly`, `SameSite=Lax` y expiración de 12 horas.
- Cada request protegida valida la sesión, el estado activo del usuario y los permisos del rol.
- La recuperación de contraseña usa un código global (`USER_RECOVER_CODE`) pensado para ser administrado por el administrador del sistema.
- La aplicación está pensada para **uso en red local**. No incluye rate limiting en el login; si se expone a Internet, se recomienda colocar un proxy inverso con HTTPS y limitación de intentos.
- Se recomienda usar un usuario de solo lectura del ERP para las consultas de origen.

## Capturas

> Agregá capturas reales en `docs/screenshots/` y descomentá los ejemplos.

<!--
![Buscador de artículos](docs/screenshots/buscador.png)
![Detalle de artículo](docs/screenshots/detalle.png)
![Análisis de ventas](docs/screenshots/ventas.png)
-->

## Estructura del proyecto

```text
.
├── app/
│   ├── assets/css/         # Tokens de diseño y estilos globales
│   ├── components/         # Componentes de UI, layout, artículos, usuarios
│   ├── composables/        # Auth, permisos, tema, catálogos, reportes
│   ├── layouts/            # Layouts de app, auth y error
│   ├── middleware/         # Protección de rutas (auth, guest, role)
│   └── pages/              # Buscador, precios, usuarios, auditoría, reportes
├── server/
│   ├── api/                # Endpoints (auth, articles, users, reportes, ERP)
│   ├── database/           # Schema Drizzle y seeder
│   ├── middleware/         # Autenticación y auditoría de requests
│   ├── pdf/                # Tema y helpers de PDF
│   ├── repositories/       # Acceso a PostgreSQL local y ERP
│   ├── services/           # Lógica de negocio
│   └── utils/              # DB, guards, errores, validación, archivos
├── shared/
│   ├── types/              # Tipos compartidos y roles
│   └── utils/              # Matriz de permisos y helpers
├── drizzle/                # Migraciones SQL
└── public/                 # Favicon y assets estáticos
```

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Compila la aplicación para producción |
| `npm run preview` | Previsualiza el build |
| `npm run generate` | Genera sitio estático (no aplica para el servidor API) |
| `npm run db:seed` | Ejecuta el seeder de roles y administrador |
| `npx drizzle-kit migrate` | Aplica las migraciones pendientes |
| `npx drizzle-kit generate` | Genera una nueva migración a partir del schema |

## Próximas mejoras

- Tests automatizados de permisos, autenticación y cálculos.
- Configuración de ESLint/Prettier y pipeline de CI.
- Modo demo con datos sintéticos para probar la interfaz sin un ERP disponible.
- Empaquetado con Docker Compose para levantar PostgreSQL y la app en un comando.

## Contribuciones

Las contribuciones son bienvenidas. Para cambios importantes, abrí primero un issue describiendo la propuesta. Mantené el estilo existente, no incluyas credenciales ni datos reales de empresas y verificá que `npm run build` siga pasando.

## Licencia

Distribuido bajo licencia [MIT](LICENSE).

## Descargo de responsabilidad

Consultor de Precios es un proyecto independiente. No está afiliado, asociado ni respaldado por los fabricantes o titulares de las marcas de los sistemas ERP con los que se integra. Los nombres de productos y marcas mencionados pertenecen a sus respectivos propietarios.
