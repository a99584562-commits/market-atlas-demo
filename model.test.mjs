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
import {
  seed,
  toTree,
  attach,
  detach,
  directory,
  eligible,
  withContact,
} from "./src/relations.js";
test("Переход со старых данных сохраняет подрядчика и разделяет поставщиков по застройщикам", () => {
  const original = defaults.TA;
  const scoped = toTree(original);
  assert.equal(toTree(scoped), scoped);
  const contractor = original.rows.find((x) => x.role === 1);
  const roots = original.links
    .filter((l) => l.to === contractor.id)
    .map((l) => l.from);
  assert.ok(roots.length > 1);
  const supplier = original.links.find((l) => l.from === contractor.id).to;
  const updated = detach(scoped, roots[0], contractor.id, supplier);
  assert.ok(eligible(updated, roots[0], contractor.id, supplier));
  assert.ok(!eligible(updated, roots[1], contractor.id, supplier));
  assert.ok(!eligible(updated, roots[0], roots[0], contractor.id));
  const unbound = detach(scoped, roots[0], roots[0], contractor.id);
  assert.ok(
    !unbound.links.some((l) => l.root === roots[0] && l.from === contractor.id),
  );
  assert.ok(!eligible(unbound, roots[1], contractor.id, supplier));
  assert.equal(scoped.rows.length, unbound.rows.length);
  const restored = attach(unbound, roots[0], roots[0], contractor);
  assert.ok(!eligible(restored, roots[0], roots[0], contractor.id));
  assert.equal(attach(restored, roots[0], roots[0], contractor), restored);
});
test("ЛПР сохраняется в контактах компании после снятия назначения, удаления ветки и добавления в другой регион", () => {
  const developer = seed.TA.rows[0];
  const created = withContact(developer, {
    name: "Демо Контакт",
    post: "Директор",
  });
  const cleared = withContact(created, null);
  assert.equal(cleared.lpr, "");
  assert.ok(cleared.contacts.some((c) => c.name === developer.lpr));
  const state = { ...seed.TA, rows: [cleared, ...seed.TA.rows.slice(1)] };
  const result = detach(state, developer.id, null, developer.id);
  assert.ok(!result.links.some((l) => l.root === developer.id));
  const data = { ...seed, TA: result };
  for (const code of ["TA", "SVE"]) {
    const found = directory(data, code, 0).find((x) => x.id === developer.id);
    assert.ok(found.contacts.some((c) => c.name === "Демо Контакт"));
    assert.equal(
      new Set(found.contacts.map((c) => c.name)).size,
      found.contacts.length,
    );
  }
  const restored = attach(result, null, null, cleared);
  assert.equal(restored.archived.length, 0);
  assert.equal(restored.rows.length, seed.TA.rows.length);
});
test("Добавление компании вне топ-15 не увеличивает объём рейтинга", () => {
  const extra = { ...seed.TA.rows[0], area: 3, id: "extra" };
  const data = { ...seed, TA: attach(seed.TA, null, null, extra) };
  assert.equal(
    summary(data, "area")[0].volume,
    summary(seed, "area")[0].volume,
  );
});

import { initialView, levels, step, pan } from "./src/mapView.js";
test("После сдвига масштабируется центр текущего вида, выбор региона его не меняет", () => {
  const view = pan(2, 145, -70);
  const zoomed = step(view, 1);
  for (const axis of ["x", "y"]) {
    const offset = (v) => v[axis] / levels[v.level];
    assert.ok(Math.abs(offset(zoomed) - offset(view)) < 1e-10);
    assert.ok(Math.abs(step(zoomed, -1)[axis] - view[axis]) < 1e-10);
  }
});
test("Шаги масштаба обратимы, за пределы карты уйти нельзя", () => {
  let v = initialView;
  assert.equal(step(v, -1), v);
  for (let i = 1; i < levels.length; i++) v = step(v, 1);
  assert.equal(step(v, 1), v);
  v = pan(v.level, -1e6, 1e6);
  assert.ok(Math.abs(v.x) < 480 * levels.at(-1) && v.y < 264 * levels.at(-1));
  for (let i = 1; i < levels.length; i++) v = step(v, -1);
  assert.deepEqual(v, initialView);
});
