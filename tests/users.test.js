const request = require("supertest");
const createApp = require("../src/app");

// Force in-memory DB for tests
process.env.NODE_ENV = "test";

const { resetDb } = require("../src/db/database");

let app;

beforeAll(() => {
  app = createApp();
});

beforeEach(() => {
  resetDb();
});

// ── Helpers ───────────────────────────────────────────────────────────────────

async function createTestUser(overrides = {}) {
  const payload = {
    name: "Alice Smith",
    email: "alice@example.com",
    role: "user",
    age: 30,
    ...overrides,
  };
  const res = await request(app).post("/users").send(payload);
  return res;
}

// ── Health ────────────────────────────────────────────────────────────────────

describe("GET /health", () => {
  it("returns 200 with status ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});

// ── POST /users ───────────────────────────────────────────────────────────────

describe("POST /users", () => {
  it("creates a user with valid data", async () => {
    const res = await createTestUser();
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      name: "Alice Smith",
      email: "alice@example.com",
      role: "user",
      age: 30,
    });
    expect(res.body.data.id).toBeDefined();
  });

  it("returns 400 when name is missing", async () => {
    const res = await request(app).post("/users").send({ email: "bob@example.com" });
    expect(res.status).toBe(400);
    expect(res.body.errors.some((e) => e.field === "name")).toBe(true);
  });

  it("returns 400 for invalid email", async () => {
    const res = await request(app).post("/users").send({ name: "Bob", email: "not-an-email" });
    expect(res.status).toBe(400);
    expect(res.body.errors.some((e) => e.field === "email")).toBe(true);
  });

  it("returns 409 on duplicate email", async () => {
    await createTestUser();
    const res = await createTestUser();
    expect(res.status).toBe(409);
  });

  it("returns 400 for invalid role", async () => {
    const res = await request(app)
      .post("/users")
      .send({ name: "Bob", email: "bob@example.com", role: "superuser" });
    expect(res.status).toBe(400);
  });
});

// ── GET /users ─────────────────────────────────────────────────────────────────

describe("GET /users", () => {
  beforeEach(async () => {
    await createTestUser({ name: "Alice Smith",   email: "alice@example.com" });
    await createTestUser({ name: "Bob Jones",     email: "bob@example.com" });
    await createTestUser({ name: "Charlie Brown", email: "charlie@example.com", role: "admin" });
  });

  it("lists all users", async () => {
    const res = await request(app).get("/users");
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(3);
    expect(res.body.pagination.total).toBe(3);
  });

  it("filters users by search (name)", async () => {
    const res = await request(app).get("/users?search=alice");
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].name).toBe("Alice Smith");
  });

  it("filters users by search (email)", async () => {
    const res = await request(app).get("/users?search=bob@");
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
  });

  it("sorts users by name asc", async () => {
    const res = await request(app).get("/users?sort=name&order=asc");
    expect(res.status).toBe(200);
    const names = res.body.data.map((u) => u.name);
    expect(names).toEqual([...names].sort());
  });

  it("sorts users by name desc", async () => {
    const res = await request(app).get("/users?sort=name&order=desc");
    const names = res.body.data.map((u) => u.name);
    expect(names).toEqual([...names].sort().reverse());
  });

  it("paginates results", async () => {
    const res = await request(app).get("/users?page=1&limit=2");
    expect(res.body.data.length).toBe(2);
    expect(res.body.pagination.totalPages).toBe(2);
  });

  it("returns 400 for invalid sort column", async () => {
    const res = await request(app).get("/users?sort=password");
    expect(res.status).toBe(400);
  });
});

// ── GET /users/:id ─────────────────────────────────────────────────────────────

describe("GET /users/:id", () => {
  it("returns a user by id", async () => {
    const created = await createTestUser();
    const { id } = created.body.data;

    const res = await request(app).get(`/users/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(id);
  });

  it("returns 404 for unknown id", async () => {
    const res = await request(app).get("/users/00000000-0000-0000-0000-000000000000");
    expect(res.status).toBe(404);
  });

  it("returns 400 for non-UUID id", async () => {
    const res = await request(app).get("/users/not-a-uuid");
    expect(res.status).toBe(400);
  });
});

// ── PUT /users/:id ─────────────────────────────────────────────────────────────

describe("PUT /users/:id", () => {
  it("updates a user", async () => {
    const created = await createTestUser();
    const { id } = created.body.data;

    const res = await request(app).put(`/users/${id}`).send({ name: "Alice Updated", age: 31 });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Alice Updated");
    expect(res.body.data.age).toBe(31);
  });

  it("allows partial update (only email)", async () => {
    const created = await createTestUser();
    const { id } = created.body.data;

    const res = await request(app).put(`/users/${id}`).send({ email: "new@example.com" });
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe("new@example.com");
    expect(res.body.data.name).toBe("Alice Smith"); // unchanged
  });

  it("returns 404 for unknown id", async () => {
    const res = await request(app)
      .put("/users/00000000-0000-0000-0000-000000000000")
      .send({ name: "Ghost" });
    expect(res.status).toBe(404);
  });

  it("returns 409 when email is already taken", async () => {
    const a = await createTestUser({ email: "alice@example.com" });
    const b = await createTestUser({ name: "Bob", email: "bob@example.com" });

    const res = await request(app)
      .put(`/users/${b.body.data.id}`)
      .send({ email: "alice@example.com" });
    expect(res.status).toBe(409);
  });
});

// ── DELETE /users/:id ──────────────────────────────────────────────────────────

describe("DELETE /users/:id", () => {
  it("deletes a user", async () => {
    const created = await createTestUser();
    const { id } = created.body.data;

    const del = await request(app).delete(`/users/${id}`);
    expect(del.status).toBe(200);
    expect(del.body.success).toBe(true);

    const get = await request(app).get(`/users/${id}`);
    expect(get.status).toBe(404);
  });

  it("returns 404 for unknown id", async () => {
    const res = await request(app).delete("/users/00000000-0000-0000-0000-000000000000");
    expect(res.status).toBe(404);
  });
});
