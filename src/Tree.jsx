import React, { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Unlink,
  UserRound,
  UserRoundPlus,
  ChevronRight,
  ChevronDown,
  Check,
  Search,
  X,
  Network,
  Building2,
  HardHat,
  Package,
  Undo2,
} from "lucide-react";
import { roles, methods, format } from "./model";
import { norm, names, eligible, directory, withContact } from "./relations";

const icons = [Building2, HardHat, Package];
function FieldSearch({ placeholder, value, set }) {
  return (
    <label className="search">
      <Search size={16} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      {value && (
        <button type="button" onClick={() => set("")} aria-label="Очистить">
          <X size={15} />
        </button>
      )}
    </label>
  );
}
export function Tree({
  rows,
  links,
  year,
  root,
  choose,
  open,
  assign,
  add,
  remove,
  info,
}) {
  const devs = rows.filter((x) => !x.role).sort((a, b) => b[year] - a[year]);
  const developer = devs.find((x) => x.id === root);
  const [q, setQ] = useState(""),
    [expanded, toggle] = useState(false),
    [folded, fold] = useState([]);
  useEffect(() => {
    fold([]);
    toggle(false);
    setQ("");
  }, [root]);
  useEffect(() => {
    const list = document.querySelector(".developers");
    const picked = list?.querySelector("[aria-pressed=true]");
    if (picked && list.clientHeight) {
      const dy =
        picked.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (dy < 0 || dy + picked.offsetHeight > list.clientHeight)
        list.scrollTop += dy - list.clientHeight / 2;
    }
  }, [root, expanded, year, q]);
  const selected = links.filter((l) => l.root === root);
  const list = devs.filter((r) =>
    norm([r.name, r.city, r.lpr].join(" ")).includes(norm(q)),
  );
  function node(item, parent) {
    const children = selected
      .filter((l) => l.from === item.id)
      .map((l) => rows.find((x) => x.id === l.to))
      .sort((a, b) => a.role - b.role);
    const Icon = icons[item.role],
      closed = folded.includes(item.id);
    return (
      <li key={item.id} className={"twig role" + item.role}>
        <div className="node">
          <div className="nodeBody">
            <button
              className="companyName"
              onClick={() => open(item)}
              title="Открыть карточку"
            >
              <i>
                <Icon size={20} />
              </i>
              <span>
                <small>
                  {roles[item.role]}
                  {!item.role && item[year] > 0
                    ? " · " + format(item[year]) + " м²"
                    : ""}
                  {item.role === 2 && parent === root ? " · напрямую" : ""}
                </small>
                <strong>
                  {item.name}
                  <ChevronRight size={14} />
                </strong>
              </span>
            </button>
            <button
              className={"contactBtn" + (item.lpr ? "" : " missing")}
              onClick={() => assign(item)}
              title="Выбрать или создать ЛПР"
            >
              {item.lpr ? <UserRound size={17} /> : <UserRoundPlus size={18} />}
              <span>
                <small>
                  ЛПР{item.post && item.lpr ? " · " + item.post : ""}
                </small>
                <b>{item.lpr || "Назначить ЛПР"}</b>
              </span>
              <ChevronDown size={15} />
            </button>
            <button
              className="detach"
              aria-label={"Отвязать " + item.name}
              title={parent ? "Убрать из ветки" : "Отвязать от региона"}
              onClick={() => remove(item, parent)}
            >
              <Unlink size={16} />
            </button>
          </div>
          {item.role !== 2 && (
            <div className="nodeActions">
              {!!children.length && (
                <button
                  className="collapse"
                  aria-expanded={!closed}
                  onClick={() =>
                    fold(
                      closed
                        ? folded.filter((k) => k !== item.id)
                        : [...folded, item.id],
                    )
                  }
                >
                  {closed ? (
                    <ChevronRight size={15} />
                  ) : (
                    <ChevronDown size={15} />
                  )}
                  {closed ? "Раскрыть" : "Свернуть"} · {children.length}
                </button>
              )}
              {(!item.role ? [1, 2] : [2]).map((role) => (
                <button
                  key={role}
                  className="link"
                  aria-label={"Добавить " + names[role] + " для " + item.name}
                  onClick={() => {
                    fold(folded.filter((k) => k !== item.id));
                    add(role, item.id);
                  }}
                >
                  <Plus size={15} />
                  {roles[role]}
                </button>
              ))}
            </div>
          )}
        </div>
        {!closed && children.length > 0 && (
          <ul>{children.map((x) => node(x, item.id))}</ul>
        )}
      </li>
    );
  }
  return (
    <div className="workspace">
      <aside className={"card devList" + (expanded ? " expanded" : "")}>
        <div className="devTitle">
          <b>
            Застройщики <small>{devs.length}</small>
          </b>
          <button className="link" onClick={() => add(0)}>
            <Plus size={16} />
            Добавить
          </button>
        </div>
        <button
          className="mobileDev"
          onClick={() => toggle(!expanded)}
          aria-expanded={expanded}
        >
          {developer?.name || "Выбрать застройщика"}
          <ChevronDown size={17} />
        </button>
        <div className="selection">
          <FieldSearch value={q} set={setQ} placeholder="Поиск застройщика" />
          <div className="developers">
            {list.map((r) => (
              <button
                key={r.id}
                aria-pressed={root === r.id}
                onClick={() => {
                  choose(r.id);
                  toggle(false);
                  setQ("");
                }}
              >
                <small>{devs.indexOf(r) + 1}</small>
                <span>
                  {r.name}
                  <small>
                    {r[year] ? format(r[year]) + " м² · " : ""}
                    {r.city}
                  </small>
                </span>
                <ChevronRight size={15} />
              </button>
            ))}
            {!list.length && <p>Застройщиков не найдено</p>}
          </div>
        </div>
      </aside>
      <section className="card tree">
        <div className="treeHead">
          <h3>
            <Network size={19} />
            Дерево связей
          </h3>
          <button className="link" onClick={info}>
            О регионе
            <ChevronRight size={15} />
          </button>
        </div>
        {developer ? (
          <ul className="trunk">{node(developer, null)}</ul>
        ) : (
          <div className="blank">
            <p>Выберите компанию из справочника или создайте новую.</p>
            <button className="primary" onClick={() => add(0)}>
              <Plus size={16} />
              Добавить застройщика
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function Contacts({ contacts, active, change }) {
  const [mode, setMode] = useState(active?.name || "");
  function select(name) {
    setMode(name);
    change(contacts.find((c) => c.name === name) || null);
  }
  return (
    <div className="contacts">
      <h3>Лицо, принимающее решение</h3>
      {contacts.length > 3 ? (
        <label>
          Контакты компании
          <select
            value={mode === "new" ? "" : mode}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">Выбрать контакт</option>
            {contacts.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          {active?.post && mode !== "new" && <small>{active.post}</small>}
        </label>
      ) : (
        contacts.map((c) => (
          <button
            className={"contactOption" + (mode === c.name ? " picked" : "")}
            key={c.name}
            type="button"
            onClick={() => select(c.name)}
          >
            <UserRound size={17} />
            <span>
              {c.name}
              <small>{c.post}</small>
            </span>
            {mode === c.name && <Check size={18} />}
          </button>
        ))
      )}
      <button
        type="button"
        className={"contactOption" + (mode === "new" ? " picked" : "")}
        onClick={() => {
          setMode("new");
          change({ name: "", post: "", creating: true });
        }}
      >
        <UserRoundPlus size={17} />
        Создать контакт{mode === "new" && <Check size={18} />}
      </button>
      {mode === "new" && (
        <div className="contactFields">
          <label>
            ФИО ЛПР
            <input
              autoFocus
              required
              maxLength={100}
              name="lpr"
              placeholder="Имя и фамилия"
              onChange={(e) => change({ ...active, name: e.target.value })}
            />
          </label>
          <label>
            Должность
            <input
              name="post"
              maxLength={100}
              placeholder="Например, главный инженер"
              onChange={(e) => change({ ...active, post: e.target.value })}
            />
          </label>
          {contacts.some((c) => norm(c.name) === norm(active?.name || "")) && (
            <p className="error">Контакт уже есть. Выберите его из списка.</p>
          )}
        </div>
      )}
      <button
        type="button"
        className={"contactOption" + (!mode ? " picked" : "")}
        onClick={() => select("")}
      >
        <span>Без ЛПР</span>
        {!mode && <Check size={18} />}
      </button>
    </div>
  );
}
function contactInvalid(person, contacts) {
  return (
    person &&
    (!norm(person.name) ||
      contacts.some(
        (c) => person.creating && norm(c.name) === norm(person.name),
      ))
  );
}
const clean = (c) =>
  c ? { name: c.name.trim(), post: c.post?.trim() || "" } : null;
export function Assign({ row, contacts, save }) {
  const [person, set] = useState(
    contacts.find((c) => c.name === row.lpr) || null,
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(withContact(row, clean(person)));
      }}
    >
      <h2>{row.name}</h2>
      <p className="hint">
        Выбор ЛПР действует во всех ветках компании в этом регионе.
      </p>
      <Contacts contacts={contacts} active={person} change={set} />
      <button
        className="primary full"
        disabled={contactInvalid(person, contacts)}
      >
        Сохранить
      </button>
    </form>
  );
}

export function AddCompany({ data, region, root, parent, role, save }) {
  const [q, query] = useState(""),
    [chosen, pick] = useState(null),
    [create, creating] = useState(false),
    [name, rename] = useState("");
  const [person, set] = useState(null);
  const [limit, more] = useState(40);
  const market = data[region.id];
  const source = market.rows.find((r) => r.id === parent);
  const catalogue = useMemo(
    () => directory(data, region.id, role),
    [data, region, role],
  );
  const options = catalogue.filter(
    (x) =>
      eligible(market, root, parent, x.id) &&
      norm([x.name, x.city, x.origin, x.lpr].join(" ")).includes(norm(q)),
  );
  const duplicate =
    create && catalogue.find((r) => norm(r.name) === norm(name));
  const contacts = chosen?.contacts || [];
  function select(entry) {
    pick(entry);
    creating(false);
    set(
      entry?.contacts.find((c) => c.name === entry.lpr) ||
        entry?.contacts[0] ||
        null,
    );
  }
  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const known =
      chosen?.local &&
      [...market.rows, ...market.archived].find((x) => x.id === chosen.id);
    const row = known || {
      id: chosen?.id || crypto.randomUUID(),
      role,
      name: chosen?.name || name.trim(),
      city: String(form.get("city")).trim(),
      method: form.get("method") || methods[0],
      area: Number(form.get("area")),
      prev: Number(form.get("prev")),
      equipment: form.get("equipment")?.trim() || chosen?.equipment || "",
      trade: chosen?.trade || "",
      brand: chosen?.brand || "",
      retail: chosen?.retail || "",
      contacts,
    };
    save(withContact(row, clean(person)));
  }
  return (
    <>
      <small>
        {region.name}
        {source ? " · " + source.name : ""}
      </small>
      <h2>Добавить {names[role]}</h2>
      {!chosen && !create ? (
        <div className="chooseCompany">
          <FieldSearch
            value={q}
            set={query}
            placeholder="Найти компанию или город"
          />
          <button
            className="secondary full"
            onClick={() => {
              creating(true);
              rename(q);
              set(null);
            }}
          >
            <Plus size={16} />
            Создать компанию
          </button>
          {["В регионе", "Другие регионы"].map((title, i) => {
            const entries = options.filter((x) => x.local === !i);
            return entries.length ? (
              <React.Fragment key={title}>
                <h3>{title}</h3>
                {entries.slice(0, limit).map((x) => (
                  <button
                    className="partner"
                    key={x.id}
                    onClick={() => select(x)}
                  >
                    <span>
                      {x.name}
                      <small>
                        {x.local ? x.city : x.origin} ·{" "}
                        {x.lpr || "ЛПР не указан"}
                      </small>
                    </span>
                    <ChevronRight size={15} />
                  </button>
                ))}
                {entries.length > limit && (
                  <button
                    className="secondary full"
                    onClick={() => more(limit + 40)}
                  >
                    Показать ещё · {entries.length - limit}
                  </button>
                )}
              </React.Fragment>
            ) : null;
          })}
          {!options.length && (
            <p>
              Свободных компаний по запросу нет. Проверьте уже добавленные связи
              или создайте компанию.
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={submit}>
          <button className="link" type="button" onClick={() => select(null)}>
            <Undo2 size={16} />К выбору компании
          </button>
          {create ? (
            <label>
              Название компании
              <input
                autoFocus
                required
                maxLength={90}
                name="name"
                value={name}
                onChange={(e) => rename(e.target.value)}
              />
            </label>
          ) : (
            <h3>{chosen.name}</h3>
          )}
          {duplicate && (
            <p className="error">
              Такая компания уже есть в справочнике.{" "}
              {eligible(market, root, parent, duplicate.id) ? (
                <button
                  type="button"
                  className="link"
                  onClick={() => select(duplicate)}
                >
                  Выбрать компанию
                </button>
              ) : (
                "Она уже добавлена."
              )}
            </p>
          )}
          {!chosen?.local && (
            <>
              <label>
                Город
                <input
                  name="city"
                  required
                  pattern={".*\\S.*"}
                  maxLength={100}
                  defaultValue={region.cities[0]}
                />
              </label>
              {role === 0 ? (
                <>
                  <label>
                    Способ закупки
                    <select name="method">
                      {methods.map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                  </label>
                  {["area", "prev"].map((key, i) => (
                    <label key={key}>
                      Сдано в {2026 - i} году, м²
                      <input
                        type="number"
                        min={0}
                        max={100000000}
                        name={key}
                        placeholder="0"
                      />
                    </label>
                  ))}
                </>
              ) : (
                <label>
                  {role === 1 ? "Оборудование" : "Ассортимент"}
                  <input
                    name="equipment"
                    maxLength={100}
                    defaultValue={chosen?.equipment}
                  />
                </label>
              )}
            </>
          )}
          {chosen?.local && <small>{chosen.city}</small>}
          {chosen?.local && market.links.some((l) => l.to === chosen.id) && (
            <p className="hint">
              ЛПР компании общий для всех её веток в этом регионе.
            </p>
          )}
          <Contacts
            key={chosen?.id || "new"}
            contacts={contacts}
            active={person}
            change={set}
          />
          <button
            className="primary full"
            disabled={
              !!duplicate ||
              (create && !norm(name)) ||
              contactInvalid(person, contacts)
            }
          >
            {create ? "Создать и добавить" : "Добавить в дерево"}
          </button>
        </form>
      )}
    </>
  );
}
