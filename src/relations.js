import { defaults, regions } from "./model.js";

export const norm = (s) =>
  s.trim().replace(/\s+/g, " ").toLowerCase().replaceAll("ё", "е");
export const names = ["застройщика", "подрядчика", "комплектатора"];
export function contactsFor(rows) {
  const contacts = [];
  for (const row of rows) {
    const entries = row.lpr
      ? [{ name: row.lpr, post: row.post }, ...(row.contacts || [])]
      : row.contacts || [];
    for (const c of entries)
      if (c.name && !contacts.some((a) => norm(a.name) === norm(c.name)))
        contacts.push(c);
  }
  return contacts;
}
export function withContact(row, person) {
  return {
    ...row,
    lpr: person?.name || "",
    post: person?.post || "",
    contacts: contactsFor([
      row,
      ...(person ? [{ lpr: person.name, post: person.post }] : []),
    ]),
  };
}
// A contractor can use different suppliers for each developer. Expand the old
// region-wide edges once, retaining unassigned contractors' own supplier list.
export function toTree(region) {
  if (region.treeVersion === 2) return region;
  const links = region.links.flatMap((l) => {
    const from = region.rows.find((x) => x.id === l.from);
    if (!from.role) return [{ ...l, root: l.from }];
    const parents = region.links.filter((p) => p.to === l.from);
    return parents.length
      ? parents.map((p) => ({ ...l, root: p.from }))
      : [{ ...l, root: null }];
  });
  return { ...region, treeVersion: 2, links, archived: [] };
}
export const seed = Object.fromEntries(
  Object.entries(defaults).map(([k, r]) => [k, toTree(r)]),
);
export function directory(data, region, role) {
  const entries = new Map();
  for (const { id, name } of [...regions].sort(
    (a, b) => Number(b.id === region) - Number(a.id === region),
  )) {
    for (const row of [...data[id].rows, ...(data[id].archived || [])]) {
      if (role !== undefined && row.role !== role) continue;
      if (!entries.has(row.id))
        entries.set(row.id, {
          ...row,
          origin: name,
          local: id === region,
          records: [],
        });
      entries.get(row.id).records.push(row);
    }
  }
  return [...entries.values()].map(({ records, ...entry }) => ({
    ...entry,
    contacts: contactsFor(records),
  }));
}
export function eligible(region, root, parent, id) {
  if (!parent) return !region.rows.some((x) => x.id === id);
  return !region.links.some(
    (l) => l.root === root && l.from === parent && l.to === id,
  );
}
export function attach(region, root, parent, company) {
  if (!eligible(region, root, parent, company.id)) return region;
  const rows = region.rows.filter((r) => r.id !== company.id).concat(company);
  const archived = region.archived.filter((r) => r.id !== company.id);
  if (!parent) return { ...region, rows, archived };
  const from = rows.find((x) => x.id === parent);
  if (
    !from ||
    from.role >= company.role ||
    !rows.some((x) => x.id === root && x.role === 0)
  )
    return region;
  if (
    from.id !== root &&
    !region.links.some(
      (l) => l.root === root && l.from === root && l.to === parent,
    )
  )
    return region;
  const kind = ["", "Подряд", "Прямая поставка", "Комплектация"][
    from.role + company.role
  ];
  const links = [{ root, from: parent, to: company.id, kind }, ...region.links];
  return { ...region, rows, links, archived };
}
export function detach(region, root, parent, id) {
  if (!parent) {
    const row = region.rows.find(
      (x) => x.id === id && x.id === root && x.role === 0,
    );
    if (!row) return region;
    return {
      ...region,
      rows: region.rows.filter((x) => x.id !== id),
      archived: [...region.archived, row],
      links: region.links.filter((l) => l.root !== root),
    };
  }
  return {
    ...region,
    links: region.links.filter(
      (l) =>
        l.root !== root ||
        !((l.from === parent && l.to === id) || l.from === id),
    ),
  };
}
