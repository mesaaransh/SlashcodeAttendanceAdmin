# Slashcode Attendance API

A production-ready Node.js + Express REST API for managing employee attendance via paired tablet devices with face-recognition scanning. Built with SQLite (via better-sqlite3) for zero-configuration deployment.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Copy and edit environment variables
cp .env.example .env

# 3. Seed the database with sample data
npm run seed

# 4. Start the dev server (with auto-reload)
npm run dev

# — or start without auto-reload —
npm start
```

The server starts at **http://localhost:3000** by default.

## Default Credentials

| Role  | Username | Password         |
|-------|----------|------------------|
| Admin | `admin`  | `slashcode2024`  |

## API Endpoints

### Device API (`/api/v1`)

| Method | Endpoint                   | Auth   | Description                          |
|--------|----------------------------|--------|--------------------------------------|
| GET    | `/api/v1/health`           | —      | Health check                         |
| POST   | `/api/v1/devices/pair`     | —      | Pair a device using a pairing code   |
| POST   | `/api/v1/attendance/events`| Device | Submit attendance scan events        |
| GET    | `/api/v1/users`            | Device | List users for the device's company  |

### Admin API (`/api/admin`)

| Method | Endpoint                        | Auth  | Description                        |
|--------|---------------------------------|-------|------------------------------------|
| POST   | `/api/admin/auth/login`         | —     | Admin login                        |
| GET    | `/api/admin/auth/me`            | Admin | Get current admin profile          |
| GET    | `/api/admin/dashboard`          | Admin | Dashboard statistics               |
| GET    | `/api/admin/companies`          | Admin | List companies                     |
| POST   | `/api/admin/companies`          | Admin | Create company                     |
| GET    | `/api/admin/companies/:id`      | Admin | Get company                        |
| PUT    | `/api/admin/companies/:id`      | Admin | Update company                     |
| DELETE | `/api/admin/companies/:id`      | Admin | Delete company                     |
| GET    | `/api/admin/locations`          | Admin | List locations                     |
| POST   | `/api/admin/locations`          | Admin | Create location                    |
| GET    | `/api/admin/locations/:id`      | Admin | Get location                       |
| PUT    | `/api/admin/locations/:id`      | Admin | Update location                    |
| DELETE | `/api/admin/locations/:id`      | Admin | Delete location                    |
| GET    | `/api/admin/users`              | Admin | List users                         |
| POST   | `/api/admin/users`              | Admin | Create user                        |
| GET    | `/api/admin/users/:id`          | Admin | Get user                           |
| PUT    | `/api/admin/users/:id`          | Admin | Update user                        |
| DELETE | `/api/admin/users/:id`          | Admin | Delete user                        |
| GET    | `/api/admin/pairing-codes`      | Admin | List pairing codes                 |
| POST   | `/api/admin/pairing-codes`      | Admin | Generate new pairing code          |
| DELETE | `/api/admin/pairing-codes/:id`  | Admin | Revoke pairing code                |
| GET    | `/api/admin/devices`            | Admin | List devices                       |
| GET    | `/api/admin/devices/:id`        | Admin | Get device                         |
| PUT    | `/api/admin/devices/:id`        | Admin | Update / deactivate device         |
| DELETE | `/api/admin/devices/:id`        | Admin | Delete device                      |
| GET    | `/api/admin/attendance`         | Admin | List attendance logs (paginated)   |
| GET    | `/api/admin/attendance/summary` | Admin | Attendance summary by date         |

## Environment Variables

| Variable            | Default                              | Description                     |
|---------------------|--------------------------------------|---------------------------------|
| `PORT`              | `3000`                               | Server port                     |
| `JWT_SECRET`        | `slashcode-dev-secret-change-me`     | Secret for signing JWTs         |
| `DB_PATH`           | `./data/slashcode.db`                | SQLite database file path       |
| `ADMIN_TOKEN_EXPIRY`| `24h`                                | Admin JWT expiry duration       |

## Project Structure

```
slashcode-attendance-api/
├── package.json
├── .env.example
├── .gitignore
├── README.md
├── public/                  # SPA frontend (served statically)
├── data/                    # SQLite database (auto-created)
│   └── slashcode.db
└── src/
    ├── index.js             # Express entry point
    ├── config.js            # Environment config
    ├── db/
    │   ├── schema.sql       # Table definitions
    │   ├── connection.js    # SQLite connection & init
    │   └── seed.js          # Sample data seeder
    ├── middleware/
    │   ├── adminAuth.js     # Admin JWT middleware
    │   └── deviceAuth.js    # Device JWT middleware
    ├── utils/
    │   ├── token.js         # JWT generation & verification
    │   └── crypto.js        # Hashing & pairing code generation
    └── routes/
        ├── device/
        │   ├── health.js    # GET /api/v1/health
        │   ├── devices.js   # POST /api/v1/devices/pair
        │   ├── attendance.js# POST /api/v1/attendance/events
        │   └── users.js     # GET /api/v1/users
        └── admin/
            ├── auth.js      # Admin login & profile
            ├── dashboard.js # Aggregated statistics
            ├── companies.js # Company CRUD
            ├── locations.js # Location CRUD
            ├── users.js     # User CRUD
            ├── pairingCodes.js # Pairing code management
            ├── devices.js   # Device management
            └── attendance.js# Attendance log queries
```

## Authentication

### Device Authentication
Devices authenticate via a long-lived JWT obtained during the pairing flow. Include the token in the `Authorization` header:
```
Authorization: Bearer <device-token>
```

### Admin Authentication
Admins log in via `POST /api/admin/auth/login` with `{ username, password }` to receive a JWT that expires after the configured `ADMIN_TOKEN_EXPIRY` (default 24 hours). Include it in the `Authorization` header:
```
Authorization: Bearer <admin-token>
```

## License

MIT
