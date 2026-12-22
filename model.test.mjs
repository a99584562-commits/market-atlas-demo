import test from "node:test";
import assert from "node:assert/strict";
import { defaults, regions, summary } from "./src/model.js";
test("Геометрия, роли, контакты и бизнес-связи", () => {
  assert.equal(regions.length, 40);
  assert.equal(new Set(regions.map((r) => r.id)).size, regions.length);
  for (const { id, d } of regions) {
    assert.ok(d);
    const { rows, links } = defaults[id];
    const byId = new Map(rows.map((r) => [r.id, r]));
    assert.equal(byId.size, rows.length);
    assert.equal(rows.filter((r) => r.role === 0).length, 15);
    assert.ok(
      rows.every(
        (r) =>
          r.name &&
          !r.name.includes("undefined") &&
          r.city &&
          links.some((l) => [l.from, l.to].includes(r.id)),
      ),
    );
    assert.equal(
      new Set(links.map((l) => l.from + "|" + l.to)).size,
      links.length,
    );
    for (const l of links)
      assert.ok(byId.get(l.from).role < byId.get(l.to).role);
  }
});
test("Суммы по каждому году учитывают только застройщиков", () => {
  for (const year of ["area", "prev"])
    for (const r of summary(defaults, year)) {
      assert.equal(
        r.volume,
        defaults[r.id].rows
          .filter((x) => x.role === 0)
          .reduce((s, x) => s + x[year], 0),
      );
      assert.ok(r.coverage > 0 && r.coverage <= 100);
    }
});
