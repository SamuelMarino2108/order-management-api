# Order Management API

Sistema de gestión de pedidos mensuales y catálogos de productos para varias empresas. Los administradores gestionan empresas, usuarios y productos; los usuarios crean y editan los pedidos de las empresas a las que pertenecen.

Incluye una API REST en ASP.NET Core y un frontend en React.

## Funcionalidades

- **Autenticación con JWT** y dos roles: `admin` y `normal`.
- **Multiempresa:** cada usuario solo ve los pedidos de sus empresas asignadas.
- **Ventana de edición de 5 días:** un pedido se puede editar durante 5 días desde su creación; después queda cerrado. El estado se calcula en tiempo de ejecución, sin columna de estado en la base de datos.
- **Soft-delete de productos:** un producto eliminado se desactiva y deja de aparecer en el catálogo, pero se conserva en los pedidos anteriores.
- **Historial de cambios** de pedidos y productos.
- **Exportación a Excel** de un pedido o de un listado filtrado (ClosedXML).
- **Panel de administración** con estadísticas globales y resumen por empresa.
- **Swagger** con soporte para token Bearer.

## Tecnologías

| Capa | Tecnologías |
| --- | --- |
| Backend | C#, .NET 10, ASP.NET Core Web API, Entity Framework Core |
| Base de datos | PostgreSQL (Npgsql) |
| Seguridad | JWT Bearer, autorización por roles, hash de contraseñas |
| Frontend | React 19, TypeScript, Vite, React Router, Axios, Recharts |
| Despliegue | Docker (Render) para la API, Vercel para el frontend |

## Estructura

```
├── Controllers/   Endpoints de la API (Auth, Admin, Company, Order, Product, User)
├── Data/          ApplicationDbContext y configuración de EF Core
├── Dtos/          Objetos de entrada y salida de la API
├── Migrations/    Migraciones de EF Core (esquema de la base de datos)
├── Models/        Entidades (Company, User, Product, Order, OrderItem, historiales)
├── Services/      Lógica de negocio y exportación a Excel
├── frontend/      Aplicación React + TypeScript
├── Dockerfile
└── Program.cs     Configuración de servicios, JWT, CORS y Swagger
```

## Endpoints principales

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Público | Inicia sesión y devuelve el token JWT |
| GET | `/api/order` | Autenticado | Lista pedidos (filtros por empresa, abiertos/cerrados e id) |
| POST | `/api/order` | Autenticado | Crea pedidos |
| PUT | `/api/order/{id}` | Autenticado | Edita un pedido dentro de la ventana de 5 días |
| GET | `/api/order/{id}/history` | Autenticado | Historial de cambios del pedido |
| GET | `/api/order/export` | Autenticado | Exporta pedidos a Excel |
| GET | `/api/product` | Autenticado | Catálogo de productos activos |
| POST/PUT/DELETE | `/api/product` | Admin | Gestión de productos |
| GET/POST/PUT/DELETE | `/api/company` | Admin* | Gestión de empresas (*lectura para autenticados) |
| GET/POST/PUT/DELETE | `/api/user` | Admin | Gestión de usuarios |
| GET | `/api/admin/stats` | Admin | Estadísticas globales |
| GET | `/api/admin/summary/{companyId}` | Admin | Resumen de una empresa |

La lista completa está en Swagger.

## Ejecutar en local

**Requisitos:** .NET 10 SDK, PostgreSQL y Node.js 20 o superior.

1. Clona el repositorio:

   ```bash
   git clone https://github.com/SamuelMarino2108/order-management-api.git
   cd order-management-api
   ```

2. Configura la conexión y el secreto JWT con user-secrets (`appsettings.json` solo contiene valores de ejemplo; no subas secretos al repositorio):

   ```bash
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=order_management;Username=postgres;Password=TU_PASSWORD"
   dotnet user-secrets set "JwtSettings:Secret" "UNA_CLAVE_LARGA_Y_ALEATORIA_DE_AL_MENOS_32_CARACTERES"
   ```

   Puedes generar un secreto con `openssl rand -base64 48`. La API no arranca si el secreto falta o tiene menos de 32 caracteres.

3. Crea la base de datos con las migraciones de EF Core (crea las tablas y el tipo enum `user_role`):

   ```bash
   dotnet tool install --global dotnet-ef   # solo la primera vez
   dotnet ef database update
   ```

   La API también aplica las migraciones pendientes al arrancar. Si cambias los modelos, crea una migración nueva con `dotnet ef migrations add <Nombre>`.

4. Ejecuta la API:

   ```bash
   dotnet run
   ```

   Swagger queda disponible en `/swagger` (la raíz `/` redirige ahí), también en producción. Si la tabla de usuarios está vacía, se crea un administrador inicial (ver `Program.cs`); cambia su contraseña después del primer inicio de sesión.

5. Ejecuta el frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Para apuntar a otra API, define `VITE_API_URL` (por ejemplo `http://localhost:5259/api`).

## Despliegue en Render

La API se despliega en Render con el `Dockerfile` y la base de datos en Neon. Configura estas variables de entorno en el servicio:

| Variable | Descripción |
| --- | --- |
| `ConnectionStrings__DefaultConnection` | Cadena de conexión de Neon en formato Npgsql, p. ej. `Host=<host>.neon.tech;Database=<db>;Username=<user>;Password=<password>;SSL Mode=Require` |
| `JwtSettings__Secret` | Secreto aleatorio para firmar los JWT (mínimo 32 caracteres) |

Las migraciones se aplican automáticamente al iniciar el contenedor.

## Autor

**Samuel Mariño** · [Portafolio](https://samuelmarino2108.github.io/portafolio/) · [LinkedIn](https://www.linkedin.com/in/samuel-edgardo-marino-medina) · [GitHub](https://github.com/SamuelMarino2108)
