# Order Management API

API REST para la gestión de órdenes, productos, usuarios y empresas.
Construida con .NET 10 (ASP.NET Core Web API), EF Core y PostgreSQL (Npgsql).

## Ejecutar en local

### Requisitos

- [.NET SDK 10](https://dotnet.microsoft.com/download)
- PostgreSQL 14 o superior (local, Docker o Neon)
- Herramienta de EF Core: `dotnet tool install --global dotnet-ef`

### 1. Configurar secretos

`appsettings.json` solo contiene valores de ejemplo. La cadena de conexión y el secreto JWT
se leen de **user-secrets** (en desarrollo) o de **variables de entorno**.

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=order_management;Username=postgres;Password=<tu_password>"
dotnet user-secrets set "JwtSettings:Secret" "<secreto_aleatorio_de_al_menos_32_caracteres>"
```

Para generar un secreto aleatorio: `openssl rand -base64 48`.

### 2. Crear la base de datos (migraciones)

El esquema se gestiona con migraciones de EF Core (carpeta `Migrations/`). La migración
inicial crea todas las tablas y el tipo enum de PostgreSQL `user_role` (`admin`, `normal`).

```bash
dotnet ef database update
```

> La aplicación también aplica las migraciones pendientes automáticamente al arrancar
> (`context.Database.Migrate()`) y crea el usuario administrador inicial si la tabla
> `users` está vacía.

Para crear una nueva migración tras cambiar los modelos:

```bash
dotnet ef migrations add <NombreDeLaMigracion>
dotnet ef database update
```

### 3. Ejecutar la API

```bash
dotnet run
```

Swagger UI está disponible en `http://localhost:5259/swagger` (la raíz `/` redirige a `/swagger`).

Usuario administrador inicial:

- Email: `admin@ordermanagement.com`
- Contraseña: `AdminPassword123!` (cámbiala tras el primer inicio de sesión)

## Despliegue en Render

El servicio se despliega con el `Dockerfile` y la base de datos se aloja en Neon.
Configura estas variables de entorno en Render:

| Variable | Descripción |
| --- | --- |
| `ConnectionStrings__DefaultConnection` | Cadena de conexión de Neon, p. ej. `Host=<host>.neon.tech;Database=<db>;Username=<user>;Password=<password>;Ssl Mode=Require` |
| `JwtSettings__Secret` | Secreto para firmar los JWT (mínimo 32 caracteres, aleatorio) |

Las migraciones se aplican automáticamente al iniciar el contenedor. Swagger queda
disponible en `https://<tu-servicio>.onrender.com/swagger`.
