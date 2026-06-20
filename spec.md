# Slashcode Attendance API - Project Specification

## Overview
Slashcode Attendance API is a Node.js + Express backend designed to support a facial recognition attendance application. It provides an admin panel for managing the system and a set of endpoints for connected tablet devices to register attendance events.

The application uses **MongoDB** (via Mongoose) as its primary database, despite some legacy references to SQLite in the `README.md` and `schema.sql`.

## Architecture
- **Backend Framework**: Node.js with Express.js
- **Database**: MongoDB (Mongoose ODM)
- **Authentication**: JSON Web Tokens (JWT)
  - `DeviceAuth`: Long-lived tokens for paired devices (tablets).
  - `AdminAuth`: Short-lived tokens (e.g., 24h) for admin panel users.
- **Frontend**: The project is set up to serve a Single Page Application (SPA) from the `public/` directory (serving `index.html` as a fallback for client-side routing).

## Data Models
The MongoDB database uses the following collections:
- **Admin**: Administrators who have access to the admin dashboard.
- **Company**: Organizations that use the attendance system.
- **Location**: Physical locations where devices are deployed.
- **User**: Employees who scan their faces to log attendance. Contains name, employee_id, status, etc.
- **Device**: Paired tablet devices used for scanning.
- **PairingCode**: Temporary codes used to link a new tablet device to a location/company securely.
- **AttendanceLog**: Records of check-in/check-out events (`IN`/`OUT`), including confidence scores and GPS coordinates.

## API Structure
The API is divided into two main namespaces:

### 1. Device API (`/api/v1/`)
Used by the facial recognition tablets.
- **Health**: `GET /api/v1/health` - System health check.
- **Devices**: `POST /api/v1/devices/pair` - Pair a new device.
- **Users**: 
  - `GET /api/v1/users` - Retrieve users for the device's company to sync face models.
  - `POST /api/v1/users/register` - Register a new user from the device.
- **Attendance**: `POST /api/v1/attendance/events` - Submit face scan events (IN/OUT).

### 2. Admin API (`/api/admin/`)
Used by the web-based admin dashboard.
- **Auth**: `POST /api/admin/auth/login`, `GET /api/admin/auth/me`
- **Dashboard**: `GET /api/admin/dashboard` - High-level system statistics.
- **Entities**: Full CRUD operations for managing:
  - **Companies**: `/api/admin/companies`
  - **Locations**: `/api/admin/locations`
  - **Users**: `/api/admin/users`
  - **Devices**: `/api/admin/devices`
- **Pairing Codes**: `GET /api/admin/pairing-codes`, `POST /api/admin/pairing-codes`, `DELETE /api/admin/pairing-codes/:id`
- **Attendance**: 
  - `GET /api/admin/attendance` - View paginated logs.
  - `GET /api/admin/attendance/summary` - Generate daily summaries.

## Identified Discrepancies
- The `README.md` mentions SQLite and `better-sqlite3`, but the codebase actually uses **MongoDB/Mongoose**. There is also an unused `schema.sql` file in the DB directory. The README and SQL file are legacy artifacts that should be cleaned up.
