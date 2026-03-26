const {
  listUsers,
  getUserById,
  getUserByEmail,
  createUser,
  updateUser,
  deleteUser,
} = require("../models/userModel");

// ── GET /users ─────────────────────────────────────────────────────────────────

async function getUsers(req, res, next) {
  try {
    const { search, sort, order, page, limit } = req.query;
    const result = listUsers({ search, sort, order, page, limit });

    res.json({
      success: true,
      ...result,
    });
  } catch (err) {
    next(err);
  }
}

// ── GET /users/:id ─────────────────────────────────────────────────────────────

async function getUser(req, res, next) {
  try {
    const user = getUserById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

// ── POST /users ────────────────────────────────────────────────────────────────

async function createUserHandler(req, res, next) {
  try {
    const { name, email, role, age } = req.body;

    // Email uniqueness check with a friendly error
    const existing = getUserByEmail(email);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "A user with that email already exists.",
      });
    }

    const user = createUser({ name, email, role, age });
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

// ── PUT /users/:id ─────────────────────────────────────────────────────────────

async function updateUserHandler(req, res, next) {
  try {
    const { name, email, role, age } = req.body;

    // If email is being changed, check it is not taken by another user
    if (email) {
      const existing = getUserByEmail(email);
      if (existing && existing.id !== req.params.id) {
        return res.status(409).json({
          success: false,
          message: "A user with that email already exists.",
        });
      }
    }

    const user = updateUser(req.params.id, { name, email, role, age });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

// ── DELETE /users/:id ──────────────────────────────────────────────────────────

async function deleteUserHandler(req, res, next) {
  try {
    const deleted = deleteUser(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    res.json({ success: true, message: "User deleted successfully." });
  } catch (err) {
    next(err);
  }
}

module.exports = { getUsers, getUser, createUserHandler, updateUserHandler, deleteUserHandler };
