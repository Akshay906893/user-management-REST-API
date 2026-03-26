const { body, query, param, validationResult } = require("express-validator");

// ── Helper ────────────────────────────────────────────────────────────────────

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

// ── Rules ─────────────────────────────────────────────────────────────────────

const VALID_ROLES = ["user", "admin", "moderator"];

const listUsersRules = [
  query("search").optional().isString().trim(),
  query("sort")
    .optional()
    .isIn(["name", "email", "role", "age", "created_at", "updated_at"])
    .withMessage("sort must be one of: name, email, role, age, created_at, updated_at"),
  query("order")
    .optional()
    .isIn(["asc", "desc"])
    .withMessage("order must be 'asc' or 'desc'"),
  query("page").optional().isInt({ min: 1 }).withMessage("page must be a positive integer").toInt(),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("limit must be between 1 and 100")
    .toInt(),
];

const userIdRules = [
  param("id").isUUID().withMessage("id must be a valid UUID"),
];

const createUserRules = [
  body("name")
    .trim()
    .notEmpty().withMessage("name is required")
    .isLength({ min: 2, max: 100 }).withMessage("name must be 2-100 characters"),
  body("email")
    .trim()
    .notEmpty().withMessage("email is required")
    .isEmail().withMessage("email must be a valid email address")
    .normalizeEmail(),
  body("role")
    .optional()
    .isIn(VALID_ROLES)
    .withMessage(`role must be one of: ${VALID_ROLES.join(", ")}`),
  body("age")
    .optional({ nullable: true })
    .isInt({ min: 0, max: 150 })
    .withMessage("age must be an integer between 0 and 150")
    .toInt(),
];

const updateUserRules = [
  ...userIdRules,
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage("name must be 2-100 characters"),
  body("email")
    .optional()
    .trim()
    .isEmail().withMessage("email must be a valid email address")
    .normalizeEmail(),
  body("role")
    .optional()
    .isIn(VALID_ROLES)
    .withMessage(`role must be one of: ${VALID_ROLES.join(", ")}`),
  body("age")
    .optional({ nullable: true })
    .isInt({ min: 0, max: 150 })
    .withMessage("age must be an integer between 0 and 150")
    .toInt(),
];

module.exports = {
  validate,
  listUsersRules,
  userIdRules,
  createUserRules,
  updateUserRules,
};
