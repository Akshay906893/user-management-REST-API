const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../db/database");

const ALLOWED_SORT_COLUMNS = ["name", "email", "role", "age", "created_at", "updated_at"];
const ALLOWED_ORDERS = ["asc", "desc"];

/**
 * List users with optional search, sort and pagination.
 *
 * @param {object} opts
 * @param {string}  [opts.search]   - substring match on name or email
 * @param {string}  [opts.sort]     - column to sort by  (default: created_at)
 * @param {string}  [opts.order]    - 'asc' | 'desc'    (default: desc)
 * @param {number}  [opts.page]     - 1-based page index (default: 1)
 * @param {number}  [opts.limit]    - rows per page      (default: 20, max: 100)
 */
function listUsers({ search = "", sort = "created_at", order = "desc", page = 1, limit = 20 } = {}) {
  const db = getDb();

  // Sanitise sort/order to prevent SQL injection (whitelist approach)
  const sortCol = ALLOWED_SORT_COLUMNS.includes(sort) ? sort : "created_at";
  const sortDir = ALLOWED_ORDERS.includes(order.toLowerCase()) ? order.toUpperCase() : "DESC";

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const offset = (pageNum - 1) * pageSize;

  const like = `%${search}%`;

  const total = db
    .prepare("SELECT COUNT(*) AS cnt FROM users WHERE name LIKE ? OR email LIKE ?")
    .get(like, like).cnt;

  const rows = db
    .prepare(
      `SELECT * FROM users
       WHERE name LIKE ? OR email LIKE ?
       ORDER BY ${sortCol} ${sortDir}
       LIMIT ? OFFSET ?`
    )
    .all(like, like, pageSize, offset);

  return {
    data: rows,
    pagination: {
      total,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}

/**
 * Get a single user by id.
 * @returns {object|null}
 */
function getUserById(id) {
  return getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) ?? null;
}

/**
 * Get a single user by email.
 * @returns {object|null}
 */
function getUserByEmail(email) {
  return getDb().prepare("SELECT * FROM users WHERE email = ?").get(email) ?? null;
}

/**
 * Create a new user.
 * @param {{ name, email, role?, age? }} data
 * @returns {object} created user
 */
function createUser({ name, email, role = "user", age = null }) {
  const db = getDb();
  const id = uuidv4();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO users (id, name, email, role, age, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, name.trim(), email.trim().toLowerCase(), role, age, now, now);

  return getUserById(id);
}

/**
 * Update an existing user (partial update supported).
 * @param {string} id
 * @param {{ name?, email?, role?, age? }} data
 * @returns {object|null} updated user or null if not found
 */
function updateUser(id, data) {
  const db = getDb();
  const user = getUserById(id);
  if (!user) return null;

  const fields = [];
  const values = [];

  if (data.name !== undefined)  { fields.push("name = ?");  values.push(data.name.trim()); }
  if (data.email !== undefined) { fields.push("email = ?"); values.push(data.email.trim().toLowerCase()); }
  if (data.role !== undefined)  { fields.push("role = ?");  values.push(data.role); }
  if (data.age !== undefined)   { fields.push("age = ?");   values.push(data.age); }

  if (fields.length === 0) return user; // nothing to update

  fields.push("updated_at = ?");
  values.push(new Date().toISOString());
  values.push(id);

  db.prepare(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`).run(...values);

  return getUserById(id);
}

/**
 * Delete a user.
 * @returns {boolean} true if deleted, false if not found
 */
function deleteUser(id) {
  const info = getDb().prepare("DELETE FROM users WHERE id = ?").run(id);
  return info.changes > 0;
}

module.exports = { listUsers, getUserById, getUserByEmail, createUser, updateUser, deleteUser };
