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
  ArrowRight,
  CalendarCheck2,
} from "lucide-react";
import {
  regions,
  defaults,
  methods,
  roles,
  plural,
  summary,
  mln,
  format,
} from "./model";
import { AtlasMap, Year, Summary, roleIcons, Select } from "./Map";
import logo from "../atlas.svg";
const storage = "market-atlas.v1";
const initial = () => {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(storage)) };
  } catch {
    return defaults;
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
  ["Связи", Network],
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
function Companies({ rows, year, role, setRole, open }) {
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
              {i === 0 ? "Топ-15 застройщиков" : t}
              {i !== 0 && (
                <small>{rows.filter((x) => x.role === i).length}</small>
              )}
            </button>
          ))}
        </div>
        <SearchBox value={q} set={set} placeholder="Компания, город или ЛПР" />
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
function SupplyChain({ rows, links, open }) {
  const devs = rows.filter((x) => x.role === 0);
  const [id, choose] = useState(devs[0].id);
  const get = (id) => rows.find((x) => x.id === id);
  const destinations = (id) =>
    links.filter((l) => l.from === id).map((l) => get(l.to));
  const first = destinations(id);
  const branches = first.flatMap((a) =>
    a.role === 2 ? [[null, a]] : destinations(a.id).map((b) => [a, b]),
  );
  const node = (r) => (
    <button onClick={() => open(r)}>
      <small>{roles[r.role]}</small>
      <Tag row={r} />
    </button>
  );
  return (
    <section className="card flow">
      <div className="tabbar">
        <h3>Схема закупок</h3>
        <Select
          value={id}
          onChange={choose}
          options={Object.fromEntries(devs.map((r) => [r.id, r.name]))}
          label="Застройщик"
        />
      </div>
      <div className="chain">
        {node(get(id))}
        <div className="branches">
          {branches.map(([a, b]) => (
            <div key={(a?.id || "direct") + b.id} className="branch">
              {a ? node(a) : <span>Прямая поставка</span>}
              {node(b)}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
function Connections({ rows, links, open, add }) {
  const [q, set] = useState("");
  const get = (id) => rows.find((x) => x.id === id);
  const list = links.filter((l) =>
    match(get(l.from).name + " " + get(l.to).name + " " + l.kind, q),
  );
  return (
    <>
      <SupplyChain {...{ rows, links, open }} />
      <section className="card table">
        <div className="tabbar">
          <SearchBox value={q} set={set} placeholder="Поиск по связям" />
          <button className="primary" onClick={() => add()}>
            <Plus size={17} />
            Добавить связь
          </button>
        </div>
        {list.map((l) => (
          <div className="connection" key={l.from + l.to}>
            <button onClick={() => open(get(l.from))}>
              <Tag row={get(l.from)} />
              <small>{roles[get(l.from).role]}</small>
            </button>
            <div>
              <span>{l.kind}</span>
              <ArrowRight size={18} />
            </div>
            <button onClick={() => open(get(l.to))}>
              <Tag row={get(l.to)} />
              <small>{roles[get(l.to).role]}</small>
            </button>
          </div>
        ))}
        {!list.length && <p className="empty">Связей по запросу нет</p>}
      </section>
    </>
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
  add,
  change,
  year,
  verify,
}) {
  const partners = links.filter((l) => l.from === row.id || l.to === row.id);
  const others = regions.filter(
    (x) => x.id !== r.id && defaults[x.id].rows.some((a) => a.id === row.id),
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
      <h3>Лицо, принимающее решение</h3>
      <div className="person">
        <i>{initials(row.lpr) || "?"}</i>
        <div>
          <b>{row.lpr || "ЛПР не указан"}</b>
          <small>{row.post}</small>
        </div>
      </div>
      <div className="sub">
        <h3>Связи · {partners.length}</h3>
        <button className="link" onClick={add}>
          <Plus size={15} />
          Добавить
        </button>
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
    lpr: "ФИО ЛПР",
    post: "Должность",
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
              required={k !== "lpr"}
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
function NewLink({ rows, links, row, save }) {
  const [a, setA] = useState(row?.id || rows[0].id);
  const from = rows.find((x) => x.id === a);
  const available = rows.filter(
    (x) =>
      x.role !== from.role &&
      !links.some(
        (l) => [l.from, l.to].includes(x.id) && [l.from, l.to].includes(a),
      ),
  );
  const [target, setTarget] = useState("");
  const to = available.find((x) => x.id === target) || available[0];
  const pair = [from, to].filter(Boolean).sort((x, y) => x.role - y.role);
  const kind =
    to &&
    ["", "Подряд", "Прямая поставка", "Комплектация"][from.role + to.role];
  const options = (arr) =>
    arr.map((x) => (
      <option key={x.id} value={x.id}>
        {x.name} · {roles[x.role]}
      </option>
    ));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save({ from: pair[0].id, to: pair[1].id, kind });
      }}
    >
      <label>
        Компания
        <select
          disabled={!!row}
          value={a}
          onChange={(e) => setA(e.target.value)}
        >
          {options(rows)}
        </select>
      </label>
      <label>
        С кем сотрудничает
        <select
          value={to?.id || ""}
          onChange={(e) => setTarget(e.target.value)}
        >
          {options(available)}
        </select>
      </label>
      {to ? (
        <>
          <Facts values={[[kind, pair.map((x) => x.name).join(" → ")]]} />
          <button className="primary full">Сохранить связь</button>
        </>
      ) : (
        <p>Все доступные партнёры уже связаны.</p>
      )}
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
function App() {
  const [data, setData] = useState(initial);
  const [region, select] = useState("TA"),
    [year, setYear] = useState("area"),
    [page, setPage] = useState(0),
    [list, setList] = useState(false),
    [role, setRole] = useState(0);
  const [stack, setStack] = useState([]),
    [toast, setToast] = useState("");
  const stats = summary(data, year);
  const current = stats.find((x) => x.id === region);
  const { rows, links, owner } = data[region];
  const { view, id } = stack.at(-1) || {};
  const row = rows.find((x) => x.id === id);
  const table = useRef(),
    timer = useRef();
  const push = (view, id) => setStack((s) => [...s, { view, id }]);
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
            Object.entries(next).filter(([k, v]) => v !== defaults[k]),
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
    setPage(p);
    setList(false);
    setRole(0);
    window.scrollTo(0, 0);
  }
  function choose(r) {
    select(r);
    setRole(0);
    if (list) window.scrollTo(0, 0);
    setList(false);
  }
  function go(i) {
    close();
    setRole(i);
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
          <button className="logo" onClick={() => navigate(0)}>
            <img src={logo} alt="" />
            Атлас
          </button>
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
          <button className="demo" onClick={() => push("info")}>
            <Info size={15} />
            Деморежим
          </button>
          <div className="avatar" title="Анна Смирнова">
            АС
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="title">
          <h1>
            {["Карта регионов", "Компании региона", "Связи компаний"][page]}
            {!page && <sup>{stats.length}</sup>}
          </h1>
          <div className="tools">
            {!list && (
              <Picker current={current} regions={stats} choose={choose} />
            )}
            {page !== 2 && <Year year={year} setYear={setYear} />}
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
            <AtlasMap current={current} regions={stats} choose={choose} />
            <Summary
              current={current}
              rows={rows}
              open={() => push("region")}
              go={go}
            />
          </div>
        )}
        {list ? (
          <RegionList regions={stats} choose={choose} />
        ) : page === 2 ? (
          <Connections
            key={region}
            links={links}
            rows={rows}
            open={open}
            add={() => push("link")}
          />
        ) : (
          <div className="tableanchor" ref={table}>
            <Companies
              key={region + "-" + page}
              rows={rows}
              year={year}
              role={role}
              setRole={setRole}
              open={open}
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
              link: "Новая связь",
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
              {...{ row, rows, links, open, year }}
              r={current}
              edit={() => push("edit", id)}
              add={() => push("link", id)}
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
          {view === "link" && (
            <NewLink
              {...{ row, rows, links }}
              save={(l) => {
                update({ links: [l, ...links] }, "Связь добавлена");
                back();
              }}
            />
          )}
          {view === "info" && (
            <>
              <h2>Атлас регионов</h2>
              <p>
                Демонстрация приложения для Битрикс24. Все организации,
                контакты, показатели и связи вымышлены. Карта показывает данные
                по {stats.length} регионам. Объём жилья рассчитан по 15
                застройщикам каждого региона.
              </p>
              <p>
                Откройте регион, выберите компанию и добавьте связь с партнёром.
                Для общих компаний можно переключать регионы прямо в карточке.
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
                  setData(defaults);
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
