const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/authmiddleware");
const { adminOnly } = require("../middleware/adminmiddleware");

test("simulation authorization trusts the database role, not a JWT role claim", async () => {
  const originalFindById = User.findById;
  const originalSecret = process.env.JWT_SECRET;
  const secret = "test-only-jwt-secret-long-enough";
  process.env.JWT_SECRET = secret;

  async function authorize(databaseRole, tokenRole) {
    User.findById = () => ({
      select: async () => ({
        _id: { toString: () => "test-user-id" },
        name: "Test user",
        email: "test@example.com",
        role: databaseRole,
        isActive: true,
      }),
    });

    const req = {
      headers: {
        authorization: `Bearer ${jwt.sign({ id: "test-user-id", role: tokenRole }, secret)}`,
      },
    };
    const res = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      json(body) { this.body = body; return this; },
    };
    let authorized = false;

    await protect(req, res, (error) => {
      if (error) throw error;
      adminOnly(req, res, () => { authorized = true; });
    });

    return { authorized, statusCode: res.statusCode };
  }

  try {
    assert.deepEqual(await authorize("admin", "fan"), { authorized: true, statusCode: 200 });
    assert.deepEqual(await authorize("fan", "admin"), { authorized: false, statusCode: 403 });
  } finally {
    User.findById = originalFindById;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});
