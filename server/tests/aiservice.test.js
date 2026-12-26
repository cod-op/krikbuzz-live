const test = require("node:test");
const assert = require("node:assert/strict");
const { moderateMessage } = require("../services/aiservice");

test("chat moderation falls back to the local filter when no AI key is configured", async () => {
  const previousLLMKey = process.env.LLM_API_KEY;
  const previousOpenRouterKey = process.env.OPENROUTER_API_KEY;
  delete process.env.LLM_API_KEY;
  delete process.env.OPENROUTER_API_KEY;

  try {
    assert.deepEqual(await moderateMessage("Great shot!"), {
      allowed: true,
      reason: "",
      moderatedByAI: false,
    });
    assert.equal((await moderateMessage("you bastard")).allowed, false);
  } finally {
    if (previousLLMKey === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = previousLLMKey;
    if (previousOpenRouterKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = previousOpenRouterKey;
  }
});
