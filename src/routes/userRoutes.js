const { Router } = require("express");
const {
  getUsers,
  getUser,
  createUserHandler,
  updateUserHandler,
  deleteUserHandler,
} = require("../controllers/userController");

const {
  validate,
  listUsersRules,
  userIdRules,
  createUserRules,
  updateUserRules,
} = require("../middleware/validators");

const router = Router();

router.get("/",    listUsersRules, validate, getUsers);
router.get("/:id", userIdRules,   validate, getUser);
router.post("/",   createUserRules, validate, createUserHandler);
router.put("/:id", updateUserRules, validate, updateUserHandler);
router.delete("/:id", userIdRules, validate, deleteUserHandler);

module.exports = router;
