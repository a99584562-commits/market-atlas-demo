import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import {
  Plus,
  Minus,
  Maximize,
  Minimize,
  RotateCcw,
  ChevronDown,
  Building2,
  HardHat,
  Package,
  ArrowUpRight,
  MapPin,
  CalendarDays,
  ChartNoAxesColumn,
} from "lucide-react";
import { shapes, mln, plural } from "./model";
import { center, initialView, levels, pan, step } from "./mapView";
const colors = [1, 2, 3, 4, 5].map((level) => `var(--map-${level})`);
const layers = {
  volume: ["Сдано жилья", [1, 2, 3, 4], (n) => mln(n)],
  count: ["Компании", [32, 35, 38, 42], (n) => n + " комп."],
  coverage: ["Известен ЛПР", [84, 85, 86, 87], (n) => n + "%"],
};
export function Select({ value, options, onChange, icon: Icon, label }) {
  return (
    <label className="select">
      {Icon && <Icon size={17} />}
      <span>{options[value]}</span>
      <ChevronDown size={15} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {Object.entries(options).map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Year({ year, setYear }) {
  return (
    <Select
      icon={CalendarDays}
      value={year}
      options={{ area: "2026 год", prev: "2025 год" }}
      label="Период"
      onChange={setYear}
    />
  );
}
export function AtlasMap({ regions, current, choose }) {
  const [small, resize] = useState(innerWidth < 680);
  useEffect(() => {
    const onSize = () => resize(innerWidth < 680);
    window.addEventListener("resize", onSize);
    return () => window.removeEventListener("resize", onSize);
  }, []);
  const [metric, setMetric] = useState("volume");
  const [hover, setHover] = useState(null);
  const [view, setView] = useState(initialView);
  const { level, x, y } = view;
  const zoom = levels[level];
  const [expanded, setExpanded] = useState(false);
  const screen = useRef(null);
  const toggleButton = useRef(null);
  const restoreFocus = useRef(false);
  const moved = useRef(false);
  const [panning, setPanning] = useState(false);
  const drag = useRef(null);
  useEffect(() => {
    setHover(null);
    setView(initialView);
  }, [current.id]);
  const [, limits, print] = layers[metric];
  const fill = (r) =>
    colors[
      limits.filter((n) => r[metric] >= n * (metric === "volume" ? 1e6 : 1))
        .length
    ];
  useLayoutEffect(() => {
    if (expanded) {
      const dialog = screen.current;
      dialog.showModal();
      toggleButton.current.focus({ preventScroll: true });
      restoreFocus.current = true;
      return () => dialog.close();
    }
    if (restoreFocus.current)
      toggleButton.current.focus({ preventScroll: true });
  }, [expanded]);

  function finishDrag(e) {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setPanning(false);
  }
  function changeZoom(delta) {
    setHover(null);
    setView((currentView) => step(currentView, delta));
  }
  function toggleScreen() {
    drag.current = null;
    setPanning(false);
    setHover(null);
    setExpanded((v) => !v);
  }
  const screenLabel = expanded
    ? "Свернуть карту"
    : "Развернуть карту на весь экран";
  const ScreenIcon = expanded ? Minimize : Maximize;
  const focus = hover || current;
  const fx = (focus.x - center.x) * zoom + center.x + x,
    fy = (focus.y - center.y) * zoom + center.y + y;
  const text = focus.id === "TA" ? "Татарстан" : focus.name;
  const width = Math.max(150, text.length * 11.7 + 40);
  const scaleTip = small ? 1.62 : 1;
  const below = fy < 82 * scaleTip;
  const ty = below ? fy + 22 : fy - 22 - 62 * scaleTip;
  const tx = Math.max(
    35,
    Math.min(955 - width * scaleTip, fx - (width * scaleTip) / 2),
  );
  const map = (
    <section
      className="card map"
      data-zoomed={level > 0 || undefined}
      aria-label="Интерактивная карта"
    >
      <div className="mapfilter">
        <Select
          value={metric}
          onChange={setMetric}
          options={Object.fromEntries(
            Object.entries(layers).map(([k, v]) => [k, v[0]]),
          )}
          label="Показатель карты"
          icon={ChartNoAxesColumn}
        />
      </div>
      <svg
        className={panning ? "geo panning" : "geo"}
        viewBox="15 -16 960 528"
        aria-label="Регионы России"
        style={{
          touchAction: zoom > 1 ? "none" : "pan-y",
          cursor: panning ? "grabbing" : zoom > 1 ? "grab" : "auto",
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          moved.current = false;
          if (!level) return;
          drag.current = {
            id: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            x,
            y,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId || !e.buttons) return;
          const dx = e.clientX - d.startX,
            dy = e.clientY - d.startY;
          if (!moved.current) {
            if (Math.hypot(dx, dy) < 5) return;
            moved.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            setPanning(true);
            setHover(null);
          }
          const unit = 1 / e.currentTarget.getScreenCTM().a;
          setView(pan(level, d.x + dx * unit, d.y + dy * unit));
        }}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onLostPointerCapture={(e) => {
          // A touch transfers implicit capture from the path to the SVG on first drag.
          if (e.target === e.currentTarget) finishDrag(e);
        }}
        onPointerLeave={() => setHover(null)}
      >
        <g
          transform={`translate(${center.x + x} ${center.y + y}) scale(${zoom}) translate(${-center.x} ${-center.y})`}
        >
          {shapes.map((s) => {
            const r = regions.find((t) => t.id === s.id);
            return (
              <path
                key={s.id}
                data-region={s.id}
                d={s.d}
                className={r ? "land" : ""}
                fill={
                  current.id === s.id
                    ? "#ff8b45"
                    : r
                      ? fill(r)
                      : "var(--map-empty)"
                }
                stroke="var(--map-border)"
                strokeWidth={1.45 / Math.sqrt(zoom)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setHover(r || s);
                }}
                onPointerLeave={() => setHover(null)}
                onClick={() => {
                  if (r && !moved.current) choose(r.id);
                }}
              />
            );
          })}
        </g>
        {fx > 15 && fx < 975 && fy > 0 && fy < 505 && (
          <g pointerEvents="none">
            <circle cx={fx} cy={fy} r="18" fill="#ff8546" opacity=".27" />
            <circle
              cx={fx}
              cy={fy}
              r="9"
              stroke="#fff"
              strokeWidth="3.5"
              fill="#ff7b32"
            />
            <g
              transform={`translate(${tx} ${ty}) scale(${scaleTip})`}
              className="maptag"
            >
              <rect width={width} height="62" rx="13" fill="var(--map-label)" />
              <path
                fill="var(--map-label)"
                d={`M${(fx - tx) / scaleTip - 8} ${below ? 1 : 61} l8 ${below ? -9 : 9} l8 ${below ? 9 : -9}`}
              />
              <text
                textAnchor="middle"
                x={width / 2}
                y="25"
                fill="white"
                fontSize="18"
                fontWeight="750"
              >
                {text}
              </text>
              <text
                textAnchor="middle"
                x={width / 2}
                y="47"
                fill="#ddf3f5"
                fontSize="16"
              >
                {focus.count ? print(focus[metric]) : "Нет данных"}
              </text>
            </g>
          </g>
        )}
      </svg>
      <div className="zoom" role="group" aria-label="Управление картой">
        {level > 0 && (
          <button
            key="reset"
            title="Показать всю карту"
            aria-label="Показать всю карту"
            onClick={() => setView(initialView)}
          >
            <RotateCcw size={17} />
          </button>
        )}
        <button
          key="plus"
          title="Приблизить"
          aria-label="Приблизить"
          disabled={level === levels.length - 1}
          onClick={() => changeZoom(1)}
        >
          <Plus size={18} />
        </button>
        <button
          key="minus"
          title="Отдалить"
          aria-label="Отдалить"
          disabled={level === 0}
          onClick={() => changeZoom(-1)}
        >
          <Minus size={18} />
        </button>
        <button
          key="expand"
          ref={toggleButton}
          title={screenLabel}
          aria-label={screenLabel}
          onClick={toggleScreen}
        >
          <ScreenIcon size={18} />
        </button>
      </div>
      <div className="legend">
        <span>
          до {limits[0]}
          {metric === "volume" ? " млн м²" : metric === "coverage" ? "%" : ""}
        </span>
        <div>
          {colors.map((c) => (
            <i style={{ background: c }} key={c} />
          ))}
        </div>
        <span>
          от {limits.at(-1)}
          {metric === "volume" ? " млн м²" : metric === "coverage" ? "%" : ""}
        </span>
        <span className="nodata">
          <i />
          Нет данных
        </span>
      </div>
    </section>
  );
  return expanded ? (
    <dialog
      className="mapScreen"
      ref={screen}
      aria-label="Карта регионов"
      onCancel={(e) => {
        e.preventDefault();
        toggleScreen();
      }}
    >
      {map}
    </dialog>
  ) : (
    map
  );
}

export const roleIcons = [Building2, HardHat, Package];
export function City() {
  return (
    <svg
      viewBox="0 0 360 128"
      preserveAspectRatio="xMaxYMax slice"
      className="sky"
      aria-hidden="true"
    >
      <defs>
        <pattern id="win" width="8" height="9" patternUnits="userSpaceOnUse">
          <rect
            x="1"
            y="2"
            width="4.3"
            height="5.6"
            fill="var(--window, #edfdf9)"
            opacity=".69"
          />
        </pattern>
        <pattern
          id="stripes"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <path d="M1 0v6" stroke="var(--stripe, #defaf5)" strokeWidth="2" />
        </pattern>
      </defs>
      <circle className="sunDisc" cx="301" cy="61" r="36" fill="#ffcf93" />
      <g className="nightSky" fill="#ffefc7">
        <path d="M296 17a19 19 0 1 0 23 25 21 21 0 0 1-23-25Z" />
        {[
          [189, 18],
          [267, 27],
          [335, 24],
          [346, 12],
          [327, 46],
          [253, 9],
          [213, 7],
          [306, 9],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={x % 2 ? 1.1 : 0.7} />
        ))}
      </g>
      <path
        d="M0 94H92V81h17V69h20v19h15V71h14V54h17v24h15V42h19v50h9V66h51v-9h56V45h26v29h9v54H0"
        fill="var(--skyline, #b9e8e2)"
      />
      <g stroke="#479c97" strokeWidth="1.25" fill="none">
        <path d="M227 110V29h5v82m-5-81 4-16 4 16m-51 0h75v4h-75zM184 30l47-16 27 16m-56 4v17m-2 0q1 6 4 0M247 34v6h10v-6" />
        {Array.from({ length: 11 }, (_, i) => (
          <path key={i} d={`M227 ${34 + i * 6}l5 6m-5 0 5-6`} />
        ))}
      </g>
      {[
        [115, 94, 34, "#a4dcd6"],
        [165, 81, 29, "#7acac2"],
        [206, 88, 36, "#68b7af"],
        [249, 48, 35, "#56b2ab"],
        [287, 76, 28, "#389e97"],
        [314, 61, 34, "#6bc6bc"],
        [271, 97, 32, "#74cbc1"],
        [198, 107, 34, "#85cec5"],
        [342, 88, 25, "#4eafa7"],
      ].map(([x, y, w, c], i) => (
        <g key={i}>
          <path
            d={`M${x} 128V${y}h${w}V128`}
            fill={`var(--tower-${i % 3}, ${c})`}
          />
          <rect
            x={x + 3}
            y={y + 4}
            width={w - 6}
            height={124 - y}
            fill={i % 3 ? "url(#win)" : "url(#stripes)"}
          />
          <path d={`M${x + w} ${y}l9 5V128h-9`} fill="var(--side, #408f92)" />
        </g>
      ))}
      <path
        d="M168 43q4-3 8 2 4-6 8-5m-34 14q3-3 7 1 4-6 8-4m115-38q4-3 8 1 3-5 7-4"
        fill="none"
        stroke="#498e8e"
        strokeWidth="1.4"
      />
      <path
        d="M0 128v-9q14-18 25-2 8-23 23-5 15-12 25 7 16-28 33-5 12-10 21 3 12-18 22 0 16-11 24 11m136 0q3-19 18-14 3-15 17-11 7-11 16-7v32"
        fill="var(--trees, #4aad98)"
      />
    </svg>
  );
}
export function Summary({ current: r, rows, open, go }) {
  return (
    <aside className="card detail">
      <div className={r.name.length > 21 ? "scenery longname" : "scenery"}>
        <City />
        <div className="district">
          <MapPin size={14} />
          {r.district}
        </div>
        <h2>{r.name}</h2>
      </div>
      <div className="inside">
        <div className="area">
          <b>{mln(r.volume)}</b>
          <span>Сдано жилья · топ-15</span>
        </div>
        {plural.map((t, i) => {
          const I = roleIcons[i];
          return (
            <button key={i} className={"stat role" + i} onClick={() => go(i)}>
              <i>
                <I size={17} />
              </i>
              {t}
              <b>{rows.filter((x) => x.role === i).length}</b>
            </button>
          );
        })}
        <button className="primary full" onClick={open}>
          Выбрать застройщика
          <ArrowUpRight size={18} />
        </button>
      </div>
    </aside>
  );
}
