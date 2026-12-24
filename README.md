# TaskFlow – Daily Task Management CRM (MERN)

A full-stack starter CRM for assigning daily tasks, tracking progress, recording work logs and monitoring team performance.

## Stack
- Frontend: React 18, Vite, React Router, Axios, Lucide icons
- Backend: Node.js, Express, MongoDB, Mongoose
- Authentication: JWT + bcrypt password hashing
- Authorization: Admin / Manager / Employee roles

## Features
- Login and authenticated session; protected frontend routes and API endpoints
- Admin can create accounts and manage team roles
- Managers can view their team and assign work to direct reports
- Employees can view their own tasks, update task status and submit daily work logs
- Task priority, category, work date, due date, progress, status and remarks
- Dashboard counts, overdue tasks, daily logs and performance summary
- Task audit log for create/update/delete actions
- Responsive interface for desktop and mobile

## Requirements
- Node.js 18+
- MongoDB 6+ (local or Atlas)

## Run locally

### 1. Backend
```bash
cd server
cp .env.example .env
# Set MONGO_URI and a strong JWT_SECRET in .env
npm install
npm run seed:admin # see the package script note below
npm run dev
```

The seed command can also be run directly:
```bash
node src/seedAdmin.js admin@taskcrm.com 'ChangeThisPassword123!' 'System Admin'
```
API runs at `http://localhost:5000`; health check: `GET /api/health`.

### 2. Frontend
In a second terminal:
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

## Environment variables
Backend (`server/.env`):
- `PORT`: API port (default 5000)
- `MONGO_URI`: MongoDB connection string
- `JWT_SECRET`: long random secret; do not use the example value in production
- `JWT_EXPIRES_IN`: token lifetime (default 7d)
- `CLIENT_URL`: allowed frontend origin(s), comma-separated

Frontend (`client/.env`):
- `VITE_API_URL`: API base URL, e.g. `https://api.example.com/api`

## Role permissions
| Capability | Admin | Manager | Employee |
|---|---:|---:|---:|
| Create users | Yes | No | No |
| View all users | Yes | Team | Self |
| Assign tasks | Any user | Direct reports / self | No |
| Update own assigned task | Yes | Yes | Yes |
| View team performance | All | Direct reports | No |
| Delete task | Yes | No | No |
| Submit work log | Yes | Yes | Yes |

## API overview
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/users` (admin)
- `GET /api/users`
- `PATCH /api/users/:id` (admin)
- `GET /api/tasks` (role-scoped)
- `POST /api/tasks` (admin/manager)
- `PATCH /api/tasks/:id`
- `DELETE /api/tasks/:id` (admin)
- `POST /api/tasks/:id/logs`
- `GET /api/tasks/:id/logs`
- `GET /api/reports/dashboard`
- `GET /api/reports/performance` (admin/manager)
- `GET /api/reports/daily`

All endpoints except login and health require `Authorization: Bearer <token>` where applicable.

## Important production notes
This is a functional starter application, not a security-audited enterprise deployment. Before production: use HTTPS, a strong secret manager, secure token storage (prefer httpOnly cookies), rate limiting, request validation, backup/restore, structured audit retention, file-upload storage with malware scanning, email/notification delivery, pagination, and automated tests. Add department-level policies if managers should access multiple reporting levels. Password reset and invitation flows are not included.
