import assert from "node:assert/strict";
import test from "node:test";
import { ADMIN_ROUTES } from "../constants/routes/admin";

function getVisibleHrefs(role: "ADMIN" | "STAFF") {
  return ADMIN_ROUTES.filter(
    (route) => !route.roles || route.roles.includes(role),
  ).map((route) => route.href);
}

test("ADMIN sees all admin routes", () => {
  const hrefs = getVisibleHrefs("ADMIN");
  assert.equal(hrefs.includes("/admin/equipe"), true);
  assert.equal(hrefs.includes("/admin/configuracoes"), true);
  assert.equal(hrefs.includes("/admin/financeiro/caixa"), true);
  assert.equal(hrefs.includes("/admin/financeiro/faturamento"), true);
  assert.equal(hrefs.includes("/admin/servicos"), true);
});

test("STAFF only sees allowed routes and is blocked from restricted pages", () => {
  const hrefs = getVisibleHrefs("STAFF");
  assert.equal(hrefs.includes("/admin/agenda"), true);
  assert.equal(hrefs.includes("/admin/clientes"), true);
  assert.equal(hrefs.includes("/admin/horarios"), true);
  assert.equal(hrefs.includes("/admin/usuario"), true);

  assert.equal(hrefs.includes("/admin/equipe"), false);
  assert.equal(hrefs.includes("/admin/configuracoes"), false);
  assert.equal(hrefs.includes("/admin/financeiro/caixa"), false);
  assert.equal(hrefs.includes("/admin/financeiro/faturamento"), false);
  assert.equal(hrefs.includes("/admin/servicos"), false);
});
