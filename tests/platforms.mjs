// Runs against a real FastAPI instance and the Next.js /api rewrite. Creates a disposable user.
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { client } from "../packages/shared-types/index.ts";
const webBase = process.env.TEST_WEB_URL || "http://localhost:3000",
  apiBase = process.env.TEST_API_URL || "http://127.0.0.1:8000/api";
test("web signup → native token login → entry → web invoice report → shared profile", async () => {
  const user = {
    email: `integration-${randomUUID()}@example.org`,
    name: "Entegrasyon",
    password: randomUUID(),
  };
  const registered = await fetch(webBase + "/api/auth/web/register", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: webBase },
    body: JSON.stringify(user),
  });
  assert.equal(registered.status, 201);
  assert.equal((await registered.json()).data.token, undefined);
  const session = registered.headers
    .getSetCookie()
    .find((v) => v.startsWith("energy_session="));
  assert.match(session, /HttpOnly/i);
  const cookie = session.split(";")[0];
  async function browser(path, method = "GET", body) {
    const r = await fetch(webBase + "/api" + path, {
      method,
      headers: {
        Cookie: cookie,
        Origin: webBase,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    assert.ok(r.ok, `${method} ${path}: ${r.status}`);
    return (await r.json()).data;
  }
  const house = await browser("/homes", "POST", {
    name: "Ortak ev",
    city: "İzmir",
    occupants: 3,
  });
  let token = null;
  const native = client(apiBase, "mobile", async () => token);
  token = (await native.auth("login", user)).token;
  try {
    assert.equal((await native.homes())[0].id, house.id);
    const r = await native.saveEntry(house.id, {
      kind: "electricity",
      period: "2025-01-01",
      quantity: 42.5,
      bill: null,
    });
    const p = "/homes/" + house.id;
    assert.equal((await browser(p + "/readings"))[0].bill, null);
    await browser(p + "/readings/" + r.id, "PUT", { ...r, bill: 84.1 });
    assert.equal((await native.bills(house.id))[0].total, 84.1);
    assert.equal((await native.analysis(house.id)).estimated_total, null);
    await native.profile("Ada", false);
    assert.equal((await browser("/me")).name, "Ada");
    await native.logout();
    await assert.rejects(native.me(), (e) => e.status === 401);
  } finally {
    await browser("/homes/" + house.id, "DELETE");
    await browser("/auth/logout", "POST");
  }
});
