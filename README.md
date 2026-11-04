# CountryDrive local development

The local development setup runs PostgreSQL, Redis, MinIO, Mailpit, and the Fastify API with Docker Compose. The User, Admin, and Vendor frontends run as local development servers with hot reload.

## Requirements

- Windows PowerShell
- Docker Desktop with the Linux container engine running
- Node.js 20 or newer and npm
- Backend configuration at `..\Backend\.env`
- Dependencies installed in `Admin`, `User`, and `Vendor`

Configure `Backend\.env` using `Backend\.env.example`. Set the database, Redis, MinIO, and JWT values there. Keep real credentials in ignored `.env` files; do not put passwords in `VITE_*` variables, frontend source, or `public` directories.

Admin login still authenticates against the backend database. The Admin frontend `.env` does not create an Admin account; use a phone number and password for an existing Admin account.

## Start the full development stack

From PowerShell:

```powershell
cd D:\Downloads\CountryDrive\Frontend
.\start-all.ps1
```

The launcher starts the Docker dependencies, builds the API image, applies the Prisma schema to the local development database with `prisma db push` (without data-loss flags), starts the API, and launches the three frontend development servers in separate terminals. It does not install dependencies or delete database volumes.

If a frontend port is already in use, the launcher leaves that process alone. Close its existing terminal or free the port, then run the launcher again.

## Local URLs

| Service | URL |
| --- | --- |
| User | <http://localhost:5173> |
| Admin | <http://localhost:5174> |
| Vendor | <http://localhost:3000> |
| Backend health | <http://localhost:4000/api/v1/health> |
| MinIO console | <http://localhost:9001> |
| Mailpit | <http://localhost:8025> |

The frontend dev servers proxy API requests to the backend on port `4000`. Docker Compose publishes PostgreSQL on `5435` by default, Redis on `6379`, and MinIO on `9000`/`9001`. Set `POSTGRES_DOCKER_PORT` or `REDIS_DOCKER_PORT` in `Backend\.env` if those host ports are occupied.

## Stop services

Close the frontend terminal windows, then run:

```powershell
.\stop-all.ps1
```

This stops containers without removing them or their named data volumes. Do not use `docker compose down -v` unless you intentionally want to delete local database, Redis, and MinIO data.

## Run a frontend individually

```powershell
cd Admin   # or User / Vendor
npm run dev
```

Start the backend Docker services first with `Backend\docker-compose.yml`, or use the full-stack launcher.
