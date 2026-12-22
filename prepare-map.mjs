// Natural Earth 1:50m, Public Domain. Convert administrative boundaries to compact SVG paths.
import { geoConicEqualArea, geoPath, geoArea } from "d3-geo";
import { readFileSync, writeFileSync } from "node:fs";
const geo = JSON.parse(readFileSync(process.argv[2]));
const features = geo.features.filter((f) =>
  f.properties.iso_3166_2?.startsWith("RU-"),
);
for (const f of features) {
  const g = f.geometry;
  if (g.type === "MultiPolygon")
    g.coordinates = g.coordinates.filter((poly) => {
      const a = geoArea({ type: "Polygon", coordinates: poly });
      return a > 0.000002 && poly[0][0][1] < 79;
    });
}
const projection = geoConicEqualArea()
  .rotate([-102, 0])
  .parallels([50, 70])
  .fitSize([990, 480], { type: "FeatureCollection", features });
const path = geoPath(projection).digits(1);
const map = features.map((f) => {
  const p = f.properties,
    code = p.iso_3166_2.slice(3);
  const id = { MOS: "MOW", MOW: "MOS" }[code] || code;
  const name =
    {
      TA: "Республика Татарстан",
      ALT: "Алтайский край",
      UD: "Удмуртская Республика",
      SA: "Республика Саха (Якутия)",
      KHM: "ХМАО — Югра",
    }[id] || p.name_ru;
  const [x, y] = projection([p.longitude, p.latitude]).map(Math.round);
  return { id, name, x, y, d: path(f) };
});
console.log(
  map.length,
  map
    .filter(
      (f) =>
        !f.d ||
        ["TA", "SVE", "KDA", "SA", "CHU", "MOW", "PRI", "KYA"].includes(f.id),
    )
    .map((f) => [f.id, f.x, f.y, !!f.d]),
  path.bounds({ type: "FeatureCollection", features }),
);
writeFileSync("src/regions.json", JSON.stringify(map));
