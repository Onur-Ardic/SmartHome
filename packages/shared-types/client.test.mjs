import test from "node:test";
import assert from "node:assert/strict";
import { client, ApiError } from "./index.ts";
test("web cookie and mobile bearer transports honor the shared JSON contract", async (t) => {
  const seen = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    seen.push({ url, ...options });
    return url.endsWith("/me")
      ? Response.json({ error: { message: "Süre doldu" } }, { status: 401 })
      : Response.json({ data: [] });
  });
  const web = client("/api/", "web"),
    mobile = client(
      "https://energy.invalid/api",
      "mobile",
      async () => "mobile-secret",
    );
  await web.auth("login", { email: "a@example.org", password: "testing-123" });
  assert.deepEqual(await mobile.homes(), []);
  assert.equal(seen[0].url, "/api/auth/web/login");
  assert.equal(seen[0].headers.Authorization, undefined);
  assert.equal(seen[0].credentials, "same-origin");
  assert.equal(seen[1].headers.Authorization, "Bearer mobile-secret");
  assert.equal(seen[1].credentials, "omit");
  await assert.rejects(
    mobile.me(),
    (e) =>
      e instanceof ApiError && e.status === 401 && e.message === "Süre doldu",
  );
});
