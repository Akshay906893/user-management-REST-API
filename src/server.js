const createApp = require("./app");

const PORT = process.env.PORT || 3000;
const app  = createApp();

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════╗
║   BuyerForeSight — User Management API       ║
║   Listening on http://localhost:${PORT}         ║
╚══════════════════════════════════════════════╝

  GET    /health
  GET    /users
  GET    /users/:id
  POST   /users
  PUT    /users/:id
  DELETE /users/:id
`);
});

module.exports = app;
