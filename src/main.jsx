import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import "./style.css";
import {
  Map,
  Building2,
  Network,
  Search,
  ChevronRight,
  ChevronDown,
  X,
  MapPin,
  Rows3,
  ArrowLeft,
  Check,
  Plus,
  RefreshCw,
  Pencil,
  Info,
  CalendarCheck2,
  Moon,
  Sun,
} from "lucide-react";
import { regions, methods, roles, plural, summary, mln, format } from "./model";
import { AtlasMap, Year, Summary, roleIcons } from "./Map";
import { Tree, AddCompany, Assign } from "./Tree";
import { seed, toTree, directory, attach, detach } from "./relations";
import "./tree.css";
import "./theme.css";

function ThemeToggle() {
  const [dark, setDark] = useState(
    document.documentElement.dataset.theme === "dark",
  );
  const label = dark ? "Включить светлую тему" : "Включить тёмную тему";
  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setDark(!dark);
    try {
      localStorage.setItem("market-atlas.theme", next);
    } catch {
      // The switch still works when browser storage is disabled.
    }
  }
  return (
    <button
      type="button"
      className="themeToggle"
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      {dark ? <Sun size={19} /> : <Moon size={18} />}
    </button>
  );
}

const storage = "market-atlas.v1";
const initial = () => {
  try {
    const overrides = JSON.parse(localStorage.getItem(storage)) || {};
    return {
      ...seed,
      ...Object.fromEntries(
        Object.entries(overrides).map(([k, v]) => [k, toTree(v)]),
      ),
    };
  } catch {
    return seed;
  }
};
const lower = (t) => t.toLowerCase().replaceAll("ё", "е");
const match = (v, q) => lower(v).includes(lower(q.trim()));
const date = (v) => v.split("-").reverse().join(".");
const today = () => new Date().toLocaleDateString("sv-SE");
const initials = (x) =>
  x
    .trim()
    .split(/\s+/)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
const tabs = [
  ["Регионы", Map],
  ["Компании", Building2],
  ["Дерево связей", Network],
];
function SearchBox({ value, set, placeholder }) {
  return (
    <label className="search">
      <Search size={17} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      {value && (
        <button aria-label="Очистить" onClick={() => set("")}>
          <X size={15} />
        </button>
      )}
    </label>
  );
}
function Picker({ regions, current, choose }) {
  const [show, set] = useState(false),
    [q, query] = useState("");
  const ref = useRef();
  useEffect(() => {
    const close = (e) => {
      if (!ref.current?.contains(e.target)) set(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  const list = regions
    .filter((r) => match([r.name, r.district, ...r.cities].join(" "), q))
    .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  function pick(id) {
    choose(id);
    set(false);
    query("");
  }
  return (
    <div
      className="picker"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === "Escape") set(false);
        if (e.key === "Enter" && e.target.tagName === "INPUT" && list[0])
          pick(list[0].id);
      }}
    >
      <button
        className="select"
        onClick={() => {
          query("");
          set(!show);
        }}
        aria-expanded={show}
      >
        <MapPin size={17} />
        <span className="long">{current.name}</span>
        <span className="short">
          {current.name
            .replace("Республика ", "")
            .replace("область", "обл.")
            .replace(" автономный округ", " АО")}
        </span>
        <ChevronDown size={16} />
      </button>
      {show && (
        <div className="dropdown">
          <label className="search">
            <Search size={17} />
            <input
              autoFocus
              value={q}
              placeholder="Регион или город"
              onChange={(e) => query(e.target.value)}
            />
          </label>
          <div>
            {list.map((r) => (
              <button key={r.id} onClick={() => pick(r.id)}>
                {r.name}
                {r.id === current.id && <Check size={17} />}
              </button>
            ))}
            {!list.length && <p>Нет регионов с данными</p>}
          </div>
        </div>
      )}
    </div>
  );
}
function Tag({ row }) {
  const Icon = roleIcons[row.role];
  return (
    <span className={"tag role" + row.role}>
      <i>
        <Icon size={17} />
      </i>
      {row.name}
    </span>
  );
}
function Companies({ rows, year, role, setRole, open, add }) {
  const [q, set] = useState("");
  useEffect(() => set(""), [role]);
  const filtered = rows
    .filter((a) => a.role === role)
    .sort((a, b) =>
      role ? a.name.localeCompare(b.name, "ru") : b[year] - a[year],
    );
  const list = filtered.filter((r) =>
    match([r.name, r.city, r.lpr].join(" "), q),
  );
  return (
    <section className="card table">
      <div className="tabbar">
        <div className="tabs">
          {plural.map((t, i) => (
            <button
              className={role === i ? "on" : ""}
              key={i}
              onClick={() => {
                setRole(i);
                set("");
              }}
            >
              {i === 0 && filtered.length === 15 && !role
                ? "Топ-15 застройщиков"
                : t}
              {i !== 0 && (
                <small>{rows.filter((x) => x.role === i).length}</small>
              )}
            </button>
          ))}
        </div>
        <div className="tableTools">
          <SearchBox
            value={q}
            set={set}
            placeholder="Компания, город или ЛПР"
          />
          {!role && (
            <button className="primary" onClick={add}>
              <Plus size={16} />
              Застройщик
            </button>
          )}
        </div>
      </div>
      <div className="grid head">
        <span>№</span>
        <span>Компания</span>
        <span>Города</span>
        <span>{["Сдано жилья ↓", "Оборудование", "Ассортимент"][role]}</span>
        <span>{["Способ закупки", "Профиль", "Торговые точки"][role]}</span>
        <span>ЛПР</span>
      </div>
      {list.map((r) => (
        <button key={r.id} className="grid record" onClick={() => open(r)}>
          <span>{filtered.indexOf(r) + 1}</span>
          <Tag row={r} />
          <span>{r.city}</span>
          {role === 0 ? (
            <span className="value">
              {format(r[year])} м²
              <i>
                <em
                  style={{
                    width: (100 * r[year]) / (filtered[0][year] || 1) + "%",
                  }}
                />
              </i>
            </span>
          ) : (
            <span>{r.equipment}</span>
          )}
          <span>
            {role === 0 ? (
              <em className={"method m" + methods.indexOf(r.method)}>
                {r.method}
              </em>
            ) : role === 1 ? (
              "Монтаж систем"
            ) : (
              r.trade
            )}
          </span>
          <span>
            {r.lpr
              ? r.lpr.split(/\s+/).slice(-1)[0] +
                " " +
                r.lpr
                  .split(/\s+/)
                  .slice(0, -1)
                  .map((s) => s[0] + ".")
                  .join(" ")
              : "Не указан"}
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
      {!list.length && (
        <p className="empty">
          По этому запросу компаний нет. Попробуйте другое название или город.
        </p>
      )}
    </section>
  );
}
function Drawer({ title, back, close, children }) {
  const dialog = useRef();
  useEffect(() => {
    const d = dialog.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <article>
        <header>
          {back && (
            <button aria-label="Назад" onClick={back}>
              <ArrowLeft size={20} />
            </button>
          )}
          <b>{title}</b>
          <button aria-label="Закрыть" onClick={close}>
            <X size={21} />
          </button>
        </header>
        {children}
      </article>
    </dialog>
  );
}
function Facts({ values }) {
  return (
    <dl>
      {values.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v || "Не указано"}</dd>
        </div>
      ))}
    </dl>
  );
}
function Profile({
  r,
  row,
  rows,
  links,
  open,
  edit,
  tree,
  assign,
  data,
  change,
  year,
  verify,
}) {
  const partners = links
    .filter((l) => l.from === row.id || l.to === row.id)
    .filter(
      (l, i, a) => a.findIndex((k) => l.from === k.from && l.to === k.to) === i,
    );
  const roots = [
    ...new Set(
      links.filter((l) => l.to === row.id && l.root).map((l) => l.root),
    ),
  ];
  const others = regions.filter(
    (x) => x.id !== r.id && data[x.id].rows.some((a) => a.id === row.id),
  );
  return (
    <>
      <small>
        {roles[row.role]} · {r.name}
      </small>
      <h2>{row.name}</h2>
      <button className="secondary" onClick={edit}>
        <Pencil size={15} />
        Изменить данные
      </button>
      <Facts
        values={[
          ["Города", row.city],
          ...(row.role === 0
            ? [
                [
                  year === "area" ? "Сдано за 2026 год" : "Сдано за 2025 год",
                  format(row[year]) + " м²",
                ],
                ["Способ закупки", row.method],
              ]
            : row.role === 1
              ? [["Оборудование", row.equipment]]
              : [
                  ["Ассортимент", row.equipment],
                  ["Монтажники", row.retail],
                  ["Торговые точки", row.trade],
                  ["Собственный бренд", row.brand],
                ]),
        ]}
      />
      <div className="sub">
        <h3>ЛПР компании</h3>
        <button className="link" onClick={assign}>
          {row.lpr ? "Изменить" : "Назначить"}
        </button>
      </div>
      <div className="person">
        <i>{initials(row.lpr) || "?"}</i>
        <div>
          <b>{row.lpr || "ЛПР не указан"}</b>
          <small>{row.lpr && row.post}</small>
        </div>
      </div>
      <div className="sub">
        <h3>Связи · {partners.length}</h3>
        {(!row.role || roots.length > 0) && (
          <button
            className="link"
            onClick={() => tree(!row.role ? row.id : roots[0])}
          >
            <Network size={16} />В дерево
          </button>
        )}
      </div>
      {partners.map((l) => {
        const p = rows.find(
          (x) => x.id === (l.from === row.id ? l.to : l.from),
        );
        return (
          <button key={p.id} className="partner" onClick={() => open(p)}>
            <span>
              <Tag row={p} />
              <small>
                {roles[p.role]} · {l.kind}
              </small>
            </span>
            <ChevronRight size={16} />
          </button>
        );
      })}
      <div className="verify">
        <small>Проверено {date(row.checked)}</small>
        <button className="link" onClick={verify}>
          <CalendarCheck2 size={16} />
          Подтвердить актуальность
        </button>
      </div>
      {!!others.length && (
        <>
          <h3>Другие регионы компании</h3>
          <select
            aria-label="Другие регионы компании"
            value=""
            onChange={(e) => change(e.target.value)}
          >
            <option disabled value="">
              Перейти в другой регион
            </option>
            {others.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </>
      )}
    </>
  );
}
function Edit({ row, save, cancel }) {
  const fields = {
    city: "Города присутствия",

    ...(row.role === 0
      ? {
          method: "Способ закупки",
          area: "Сдано в 2026 году, м²",
          prev: "Сдано в 2025 году, м²",
        }
      : row.role === 1
        ? { equipment: "Применяемое оборудование" }
        : {
            equipment: "Ассортимент поставок",
            retail: "Работа с монтажниками",
            trade: "Торговые точки",
            brand: "Собственный бренд",
          }),
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const p = Object.fromEntries(new FormData(e.target));
        for (const k in p)
          p[k] = ["area", "prev"].includes(k) ? Number(p[k]) : p[k].trim();
        save({ ...row, ...p });
      }}
    >
      <h2>{row.name}</h2>
      {Object.entries(fields).map(([k, t]) => (
        <label key={k}>
          {t}
          {k === "method" ? (
            <select name={k} defaultValue={row[k]}>
              {methods.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          ) : (
            <input
              name={k}
              type={["prev", "area"].includes(k) ? "number" : "text"}
              min="0"
              max={100000000}
              required={k === "city"}
              maxLength={100}
              defaultValue={row[k]}
            />
          )}
        </label>
      ))}
      <button className="primary full">Сохранить</button>
      <button type="button" className="secondary full" onClick={cancel}>
        Отмена
      </button>
    </form>
  );
}
function RegionList({ regions, choose }) {
  const [q, set] = useState("");
  const list = regions
    .filter((r) => match([r.name, r.district, ...r.cities].join(" "), q))
    .sort((a, b) => b.volume - a.volume);
  return (
    <section className="card table">
      <div className="tabbar">
        <SearchBox value={q} set={set} placeholder="Регион, округ или город" />
      </div>
      <div className="regionrow head">
        <span>Регион</span>
        <span>Округ</span>
        <span>Сдано жилья ↓</span>
        <span>Компании</span>
        <span>Известен ЛПР</span>
      </div>
      {list.map((r) => (
        <button
          className="regionrow record"
          key={r.id}
          onClick={() => choose(r.id)}
        >
          <b>{r.name}</b>
          <span>{r.district}</span>
          <span>{mln(r.volume)}</span>
          <span>{r.count}</span>
          <span>{r.coverage}%</span>
          <ChevronRight size={16} />
        </button>
      ))}
      {!list.length && <p className="empty">Регион не найден</p>}
    </section>
  );
}
const restored = history.state?.regionView || {};
function App() {
  const [data, setData] = useState(initial);
  const [region, select] = useState(restored.region || "TA"),
    [year, setYear] = useState(restored.year || "area"),
    [page, setPage] = useState(restored.page || 0),
    [list, setList] = useState(false),
    [role, setRole] = useState(0);
  const [stack, setStack] = useState([]),
    [toast, setToast] = useState("");
  const stats = summary(data, year);
  const current = stats.find((x) => x.id === region);
  const { rows, links, owner } = data[region];
  const { view, id, parent, targetRole } = stack.at(-1) || {};
  const [picked, setPicked] = useState(restored.root || null);
  const devs = rows
    .filter((x) => x.role === 0)
    .sort((a, b) => b[year] - a[year]);
  const root = devs.find((x) => x.id === picked)?.id || devs[0]?.id;
  useEffect(() => {
    history.replaceState({ regionView: { page, region, year, root } }, "");
    if (page === 2 && root !== picked) setPicked(root);
  }, [page, region, year, root, picked]);
  useEffect(() => {
    function restore(event) {
      const v = event.state?.regionView;
      if (!v) return;
      setStack([]);
      setPage(v.page);
      select(v.region);
      setYear(v.year);
      setPicked(v.root);
      setList(false);
      setRole(0);
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const add = (targetRole, parent = null) => {
    setToast("");
    setStack((s) => [...s, { view: "add", targetRole, parent }]);
  };
  const remove = (item, parent) => {
    setToast("");
    setStack((s) => [...s, { view: "remove", id: item.id, parent }]);
  };
  const assign = (r) => push("assign", r.id);
  function showTree(id) {
    navigate(2);
    setPicked(id);
  }
  function enter(r) {
    choose(r);
    showTree(null);
  }
  function addItem(company) {
    const result = attach(data[region], root, parent, {
      ...company,
      checked: today(),
    });
    update(result, "Компания добавлена");
    if (!parent) showTree(company.id);
    else back();
  }
  function drop() {
    update(
      detach(data[region], root, parent, id),
      "Связь убрана. Компания сохранена в справочнике",
    );
    if (!parent) setPicked(null);
    back();
  }
  const row = rows.find((x) => x.id === id);
  const table = useRef(),
    timer = useRef();
  const push = (view, id) => {
    setToast("");
    setStack((s) => [...s, { view, id }]);
  };
  const close = () => setStack([]);
  const back = () => setStack(stack.slice(0, -1));
  const open = (r) => push("company", r.id);
  function notify(t) {
    clearTimeout(timer.current);
    setToast(t);
    timer.current = setTimeout(() => setToast(""), 3200);
  }
  function update(delta, message) {
    const next = { ...data, [region]: { ...data[region], ...delta } };
    setData(next);
    try {
      localStorage.setItem(
        storage,
        JSON.stringify(
          Object.fromEntries(
            Object.entries(next).filter(([k, v]) => v !== seed[k]),
          ),
        ),
      );
      notify(message);
    } catch {
      notify("Изменения доступны только до перезагрузки");
    }
  }
  function save(r) {
    update(
      {
        rows: rows.map((x) => (x.id === r.id ? { ...r, checked: today() } : x)),
      },
      "Данные подтверждены и сохранены",
    );
  }
  function navigate(p) {
    close();
    if (p === 2 && page !== 2) history.pushState(null, "");
    setPage(p);
    setList(false);
    setRole(0);
    window.scrollTo(0, 0);
  }
  function choose(r) {
    select(r);
    setPicked(null);
    setRole(0);
    if (list) window.scrollTo(0, 0);
    setList(false);
  }
  function go(i) {
    close();
    setRole(i);
    if (page === 2) setPage(1);
    requestAnimationFrame(() =>
      table.current.scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      }),
    );
  }
  const overview = page === 0 && !list;
  return (
    <>
      <header className="top">
        <div className="wrap">
          <nav>
            {tabs.map(([t, I], i) => (
              <button
                key={i}
                className={page === i ? "on" : ""}
                onClick={() => navigate(i)}
              >
                <I size={18} />
                {t}
              </button>
            ))}
          </nav>
          <button
            aria-label="Деморежим"
            className="demo"
            onClick={() => push("info")}
          >
            <Info size={15} />
            Деморежим
          </button>
          <ThemeToggle />
        </div>
      </header>
      <main className="wrap">
        <div className="title">
          <h1>
            {page === 2 ? (
              <>
                <button
                  className="toMap"
                  title="К карте"
                  aria-label="К карте"
                  onClick={() => navigate(0)}
                >
                  <ArrowLeft size={20} />
                </button>
                {current.name}
              </>
            ) : (
              ["Карта регионов", "Компании региона"][page]
            )}
            {!page && <sup>{stats.length}</sup>}
          </h1>
          <div className="tools">
            {!list && (
              <Picker
                current={current}
                regions={stats}
                choose={page === 1 ? choose : enter}
              />
            )}
            <Year year={year} setYear={setYear} />
            {!page && (
              <div className="switch">
                {[
                  [Map, "Карта"],
                  [Rows3, "Список"],
                ].map(([I, t], i) => (
                  <button
                    key={i}
                    className={list === !!i ? "active" : ""}
                    onClick={() => setList(!!i)}
                    aria-label={t}
                    title={t}
                  >
                    <I size={18} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        {overview && (
          <div className="hero">
            <AtlasMap
              current={current}
              regions={stats}
              choose={page === 1 ? choose : enter}
            />
            <Summary
              current={current}
              rows={rows}
              open={() => showTree(null)}
              go={(i) => (i ? go(i) : showTree(null))}
            />
          </div>
        )}
        {list ? (
          <RegionList regions={stats} choose={page === 1 ? choose : enter} />
        ) : page === 2 ? (
          <Tree
            key={region}
            {...{ rows, links, year, root, open, assign, add, remove }}
            choose={(id) => {
              setPicked(id);
              window.scrollTo(0, 0);
            }}
            info={() => push("region")}
          />
        ) : (
          <div className="tableanchor" ref={table}>
            <Companies
              key={region + "-" + page}
              rows={rows}
              year={year}
              role={role}
              setRole={setRole}
              open={(r) => (r.role === 0 ? showTree(r.id) : open(r))}
              add={() => add(0)}
            />
          </div>
        )}
        <footer>Демонстрационные данные · Битрикс24 не подключён</footer>
      </main>
      {view && (
        <Drawer
          key={stack.length + region}
          close={close}
          back={stack.length > 1 ? back : null}
          title={
            {
              company: "Карточка компании",
              edit: "Редактирование",
              add: "Компании",
              assign: "Выбор ЛПР",
              remove: "Отвязать компанию",
              region: "Карточка региона",
              info: "О демо",
              reset: "Сброс изменений",
            }[view]
          }
        >
          {view === "region" && (
            <>
              <small>{current.district}</small>
              <h2>{current.name}</h2>
              <Facts
                values={[
                  ["Ответственный", owner],
                  [
                    "Города",
                    [
                      ...new Set(
                        rows.flatMap((r) =>
                          r.city.split(",").map((s) => s.trim()),
                        ),
                      ),
                    ].join(", "),
                  ],
                  [
                    "Сдано за " + (year === "area" ? 2026 : 2025) + " год",
                    mln(current.volume),
                  ],
                  [
                    "Известен ЛПР",
                    rows.filter((a) => a.lpr).length + " из " + rows.length,
                  ],
                  ["Связей", links.length],
                  [
                    "Последняя проверка",
                    date(
                      rows
                        .map((x) => x.checked)
                        .sort()
                        .at(-1),
                    ),
                  ],
                ]}
              />
              <h3>Участники рынка</h3>
              {plural.map((t, i) => (
                <button key={i} className="partner" onClick={() => go(i)}>
                  {t} · {rows.filter((x) => x.role === i).length}
                  <ChevronRight size={17} />
                </button>
              ))}
              <button className="primary full" onClick={() => navigate(2)}>
                <Network size={17} />
                Показать связи
              </button>
              <h3>Нужно уточнить ЛПР</h3>
              {rows.every((r) => r.lpr) && <p>Все контакты заполнены</p>}
              {rows
                .filter((r) => !r.lpr)
                .map((r) => (
                  <button
                    className="partner"
                    key={r.id}
                    onClick={() => open(r)}
                  >
                    <Tag row={r} />
                    <ChevronRight size={17} />
                  </button>
                ))}
            </>
          )}
          {view === "company" && (
            <Profile
              {...{ row, rows, links, open, year, data }}
              r={current}
              edit={() => push("edit", id)}
              assign={() => assign(row)}
              tree={showTree}
              verify={() => save(row)}
              change={(r) => {
                choose(r);
                setStack([{ view: "company", id }]);
              }}
            />
          )}
          {view === "edit" && (
            <Edit
              row={row}
              cancel={back}
              save={(r) => {
                save(r);
                back();
              }}
            />
          )}
          {view === "add" && (
            <AddCompany
              data={data}
              region={current}
              root={root}
              parent={parent}
              role={targetRole}
              save={addItem}
            />
          )}
          {view === "assign" && (
            <Assign
              row={row}
              contacts={
                directory(data, region, row.role).find((x) => x.id === id)
                  .contacts
              }
              save={(r) => {
                save(r);
                back();
              }}
            />
          )}
          {view === "remove" && (
            <>
              <h2>{row.name}</h2>
              <p>
                {parent
                  ? "Убрать связь с компанией «" +
                    rows.find((x) => x.id === parent).name +
                    "» в дереве «" +
                    devs.find((x) => x.id === root).name +
                    "»?"
                  : "Убрать застройщика вместе с его ветками из региона «" +
                    current.name +
                    "»?"}
              </p>
              <p>
                Карточки компаний и контакты сохранятся. Остальные деревья
                останутся без изменений.
              </p>
              <button className="primary full danger" onClick={drop}>
                Отвязать
              </button>
              <button className="secondary full" onClick={back}>
                Отмена
              </button>
            </>
          )}
          {view === "info" && (
            <>
              <h2>Карта регионов</h2>
              <p>
                Демонстрация приложения для Битрикс24. Все организации,
                контакты, показатели и связи вымышлены. Карта показывает данные
                по {stats.length} регионам. Объём жилья рассчитан по 15
                крупнейшим застройщикам каждого региона.
              </p>
              <p>
                Нажмите на регион и выберите застройщика. В каждой ветке можно
                добавлять компании и назначать ЛПР. Для общих компаний можно
                переключать регионы прямо в карточке.
              </p>
              <p>
                Изменения остаются в этом браузере. Рабочая CRM не подключена.
                Не вводите реальные персональные данные.
              </p>
              <button className="secondary" onClick={() => push("reset")}>
                <RefreshCw size={16} />
                Вернуть исходные данные
              </button>
            </>
          )}
          {view === "reset" && (
            <>
              <p>Удалить внесённые в демо изменения на этом устройстве?</p>
              <button
                className="primary full"
                onClick={() => {
                  try {
                    localStorage.removeItem(storage);
                  } catch {}
                  setData(seed);
                  setPicked(null);
                  close();
                  notify("Исходные данные восстановлены");
                }}
              >
                Сбросить изменения
              </button>
              <button className="secondary full" onClick={back}>
                Отмена
              </button>
            </>
          )}
          {toast && (
            <div className="toast" role="status">
              {toast}
            </div>
          )}
        </Drawer>
      )}
      {!view && toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
