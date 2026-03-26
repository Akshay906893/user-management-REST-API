# BuyerForeSight — User Management REST API

A production-ready Node.js / Express REST API backed by **SQLite** (`better-sqlite3`).

---

## Tech Stack

| Layer       | Choice                  |
|-------------|-------------------------|
| Runtime     | Node.js 18+             |
| Framework   | Express 4               |
| Database    | SQLite via better-sqlite3 |
| Validation  | express-validator       |
| Security    | helmet, cors            |
| Tests       | Jest + Supertest        |

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the server (port 3000)
npm start

# 3. (optional) Development with auto-reload
npm run dev

# 4. Run the test suite
npm test
```

The server creates `data/users.db` automatically on first run.

---

## Environment Variables

| Variable | Default | Description          |
|----------|---------|----------------------|
| `PORT`   | `3000`  | HTTP port to listen on |

---

## API Reference

### Health Check

```
GET /health
```

**Response 200**
```json
{ "success": true, "status": "ok", "timestamp": "2024-01-01T00:00:00.000Z" }
```

---

### List Users

```
GET /users
```

**Query Parameters**

| Param    | Type    | Default      | Description                                      |
|----------|---------|--------------|--------------------------------------------------|
| `search` | string  | `""`         | Substring match on `name` **or** `email`        |
| `sort`   | string  | `created_at` | Column: `name`, `email`, `role`, `age`, `created_at`, `updated_at` |
| `order`  | string  | `desc`       | `asc` or `desc`                                  |
| `page`   | integer | `1`          | 1-based page number                              |
| `limit`  | integer | `20`         | Rows per page (max 100)                          |

**Response 200**
```json
{
  "success": true,
  "data": [ { "id": "...", "name": "Alice", "email": "alice@example.com", "role": "user", "age": 30, "created_at": "...", "updated_at": "..." } ],
  "pagination": { "total": 42, "page": 1, "limit": 20, "totalPages": 3 }
}
```

---

### Get User by ID

```
GET /users/:id
```

**Response 200**
```json
{ "success": true, "data": { "id": "...", "name": "Alice", ... } }
```

**Response 404**
```json
{ "success": false, "message": "User not found." }
```

---

### Create User

```
POST /users
Content-Type: application/json
```

**Request Body**

| Field   | Type    | Required | Constraints                              |
|---------|---------|----------|------------------------------------------|
| `name`  | string  | ✅       | 2–100 characters                         |
| `email` | string  | ✅       | Valid email, unique                      |
| `role`  | string  | ❌       | `user` (default) \| `admin` \| `moderator` |
| `age`   | integer | ❌       | 0–150                                    |

**Response 201**
```json
{ "success": true, "data": { "id": "uuid", "name": "Alice", "email": "alice@example.com", "role": "user", "age": 30, "created_at": "...", "updated_at": "..." } }
```

**Response 409** — duplicate email

---

### Update User

```
PUT /users/:id
Content-Type: application/json
```

All body fields are **optional** (partial update supported).

**Response 200**
```json
{ "success": true, "data": { ...updatedUser } }
```

**Response 404** — user not found  
**Response 409** — email taken by another user

---

### Delete User

```
DELETE /users/:id
```

**Response 200**
```json
{ "success": true, "message": "User deleted successfully." }
```

**Response 404** — user not found

---

## Error Format

All errors follow this shape:

```json
{
  "success": false,
  "message": "Human-readable summary",
  "errors": [
    { "field": "email", "message": "email must be a valid email address" }
  ]
}
```

(`errors` array is only present for 400 validation failures.)

---

## Project Structure

```
user-management-api/
├── src/
│   ├── app.js                  # Express app factory
│   ├── server.js               # Entry point / listen
│   ├── db/
│   │   └── database.js         # SQLite connection & schema
│   ├── models/
│   │   └── userModel.js        # Data-access layer (CRUD)
│   ├── controllers/
│   │   └── userController.js   # Request / response handlers
│   ├── routes/
│   │   └── userRoutes.js       # Route definitions
│   └── middleware/
│       ├── validators.js       # express-validator rules
│       └── errorHandler.js     # Central error & 404 handler
├── tests/
│   └── users.test.js           # Full Jest + Supertest suite
├── data/                       # SQLite file (auto-created, git-ignored)
├── package.json
├── jest.config.json
└── README.md
```
