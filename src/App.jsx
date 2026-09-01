import { useState, useRef, useEffect } from "react";

const CARDS_KEY = "lmp-cards";
const FMT_KEY = "lmp-military";

const roundToQuarters = (totalMin) => {
  const hours = Math.floor(totalMin / 60);
  const rem = totalMin % 60;
  const quarters = Math.floor(rem / 15);
  const leftover = rem % 15;
  const roundedQuarters = leftover > 7 ? quarters + 1 : quarters;
  const roundedMin = roundedQuarters * 15;
  const finalHours = hours + Math.floor(roundedMin / 60);
  const finalMin = roundedMin % 60;
  return { hours: finalHours, minutes: finalMin, decimal: finalHours + finalMin / 60 };
};

const to24 = (h, m, ampm) => {
  let hour = h;
  if (ampm === "PM" && h < 12) hour = h + 12;
  if (ampm === "AM" && h === 12) hour = 0;
  return hour * 60 + m;
};

// hour-only conversions, for the 24-hour display mode
const hourTo24 = (h, ampm) => (h == null ? null : Math.floor(to24(h, 0, ampm) / 60));
const hourFrom24 = (n) => ({ h: n % 12 === 0 ? 12 : n % 12, ap: n < 12 ? "AM" : "PM" });

const calcMinutes = (entry) => {
  if (!entry.inH || !entry.outH) return 0;
  const s = to24(entry.inH, entry.inM, entry.inAP);
  const e = to24(entry.outH, entry.outM, entry.outAP);
  let diff = e - s;
  if (diff < 0) diff += 24 * 60;
  return diff;
};

const fmtTime = (h, m, ap, military) => {
  if (h == null) return "—";
  if (military) return `${String(hourTo24(h, ap)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  return `${h}:${String(m).padStart(2, "0")} ${ap}`;
};

const toISO = (d) => d.toISOString().slice(0, 10);
const dayName = (iso) => {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short" });
};
const prettyDate = (iso) => {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};
const dateRange = (rows) => {
  const dates = rows.map((r) => r.date).filter(Boolean).sort();
  if (!dates.length) return "";
  const first = dates[0];
  const last = dates[dates.length - 1];
  return first === last ? prettyDate(first) : `${prettyDate(first)} – ${prettyDate(last)}`;
};
const getWeekday = (offset) => {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((day + 6) % 7) + offset);
  return toISO(monday);
};

const newId = () => Date.now() + Math.random();

const emptyRow = (date) => ({
  id: newId(),
  date: date || toISO(new Date()),
  inH: null, inM: 0, inAP: "AM",
  outH: null, outM: 0, outAP: "PM",
});

const freshRows = () => Array.from({ length: 5 }, (_, i) => emptyRow(getWeekday(i)));

const readStore = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
};
const writeStore = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    /* storage blocked (private mode) — cards stay in memory for this session */
  }
};

const useMediaQuery = (query) => {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e) => setMatches(e.matches);
    setMatches(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
};

const NAVY = "#17435f";
const LAKE_BLUE = "#3d8ec6";

// Stepped conifer silhouette: apex, tiers flaring down the left, mirrored back up.
const conifer = (x, base, h, w, tiers = 4) => {
  const top = base - h;
  const pts = [[x, top]];
  for (let i = 1; i <= tiers; i++) {
    const y = top + (h * i) / tiers;
    const half = w * Math.pow(i / tiers, 0.85);
    pts.push([x - half, y]);
    if (i < tiers) pts.push([x - half * 0.55, y]);
  }
  pts.push([x - w * 0.16, base], [x + w * 0.16, base]);
  for (let i = tiers; i >= 1; i--) {
    const y = top + (h * i) / tiers;
    const half = w * Math.pow(i / tiers, 0.85);
    if (i < tiers) pts.push([x + half * 0.55, y]);
    pts.push([x + half, y]);
  }
  return pts.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");
};

// [centre x, height, half-width] — tallest just left of centre, as in the logo
const CONIFERS = [
  [108, 30, 9], [122, 45, 11], [137, 58, 13], [152, 40, 10],
  [150, 52, 12], [166, 46, 11], [180, 33, 9], [193, 26, 8],
];

function LogoMark({ width }) {
  return (
    <svg
      viewBox="0 0 300 150"
      style={{ width: "100%", maxWidth: width }}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="The Lake Motel"
    >
      <ellipse cx="150" cy="66" rx="58" ry="5" fill={NAVY} />
      {CONIFERS.map(([x, h, w], i) => (
        <polygon key={i} points={conifer(x, 66, h, w)} fill={NAVY} />
      ))}
      <rect x="14" y="76" width="272" height="2" fill={NAVY} />
      {/* x nudged left of centre: SVG letter-spacing adds a trailing gap */}
      <text x="147" y="97" textAnchor="middle" fontFamily="Georgia, serif" fontSize="14" fontWeight="bold" letterSpacing="7" fill={NAVY}>THE</text>
      <text x="149" y="132" textAnchor="middle" fontFamily="Georgia, serif" fontSize="37" fontWeight="bold" letterSpacing="1" fill={LAKE_BLUE}>LAKE MOTEL</text>
      <rect x="14" y="142" width="272" height="2" fill={NAVY} />
    </svg>
  );
}

function TimeInput({ h, m, ap, onChangeH, onChangeM, onChangeAP, label, military, desktop }) {
  const [hText, setHText] = useState("");
  const [mText, setMText] = useState(m > 0 ? String(m).padStart(2, "0") : "");
  const [hFocused, setHFocused] = useState(false);
  const [mFocused, setMFocused] = useState(false);
  const mRef = useRef();

  const shownH = military ? hourTo24(h, ap) : h;
  const maxH = military ? 23 : 12;
  const minH = military ? 0 : 1;

  const setHour = (n) => {
    if (n == null) { onChangeH(null); return; }
    if (military) {
      const conv = hourFrom24(n);
      onChangeH(conv.h);
      onChangeAP(conv.ap);
    } else {
      onChangeH(n);
    }
  };

  const handleH = (e) => {
    let v = e.target.value.replace(/\D/g, "").slice(0, 2);
    setHText(v);
    if (v === "") { setHour(null); return; }
    let n = parseInt(v, 10);
    if (n > maxH) { n = maxH; v = String(maxH); setHText(v); }
    if (n < minH && v.length > 1) { n = minH; setHText(String(minH)); }
    setHour(n);
    const advance = military ? n > 2 || v.length >= 2 : n > 1 || v.length >= 2;
    if (advance) { mRef.current?.focus(); mRef.current?.select(); }
  };

  const handleM = (e) => {
    let v = e.target.value.replace(/\D/g, "").slice(0, 2);
    setMText(v);
    if (v === "") { onChangeM(0); return; }
    let n = parseInt(v, 10);
    if (n > 59) { n = 59; v = "59"; setMText("59"); }
    onChangeM(n);
  };

  const hStr = shownH == null ? "" : military ? String(shownH).padStart(2, "0") : String(shownH);
  const hDisplay = hFocused ? hText : hStr;
  const mDisplay = mFocused ? mText : (h != null || m > 0 ? String(m).padStart(2, "0") : "");

  return (
    <div style={desktop ? S.timeBoxDesktop : S.timeBox}>
      <span style={S.timeLabel}>{label}</span>
      <div style={S.timeRow}>
        <input
          type="text"
          inputMode="numeric"
          placeholder={military ? "HH" : "H"}
          value={hDisplay}
          onChange={handleH}
          onFocus={(e) => { setHFocused(true); setHText(shownH != null ? String(shownH) : ""); e.target.select(); }}
          onBlur={() => setHFocused(false)}
          style={S.numInput}
        />
        <span style={S.colon}>:</span>
        <input
          ref={mRef}
          type="text"
          inputMode="numeric"
          placeholder="00"
          value={mDisplay}
          onChange={handleM}
          onFocus={(e) => { setMFocused(true); setMText(m > 0 ? String(m) : ""); e.target.select(); }}
          onBlur={() => { setMFocused(false); }}
          style={S.numInput}
        />
        {!military && (
          <button
            onClick={() => onChangeAP(ap === "AM" ? "PM" : "AM")}
            style={{
              ...S.apBtn,
              background: ap === "AM" ? "#dbeafe" : "#fce7f3",
              color: ap === "AM" ? "#1d4ed8" : "#be185d",
            }}
          >
            {ap}
          </button>
        )}
      </div>
    </div>
  );
}

function NotesPanel({ value, onChange, side }) {
  return (
    <section style={side ? S.notesSide : S.notesBelow}>
      <div style={S.notesLabel}>Notes</div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Shifts covered, overtime, time off, anything payroll should know\u2026"
        style={side ? S.notesAreaSide : S.notesArea}
      />
    </section>
  );
}

function PrintCard({ name, rows, military, notes }) {
  const totalRaw = rows.reduce((s, r) => s + calcMinutes(r), 0);
  const rounded = roundToQuarters(totalRaw);
  return (
    <section className="print-card">
      <div className="pc-head">
        <div>
          <LogoMark width={132} />
          <div className="pc-title">Employee Timecard</div>
        </div>
        <div className="pc-meta">
          <div className="pc-name">{name || "Unnamed"}</div>
          <div className="pc-range">{dateRange(rows)}</div>
        </div>
      </div>

      <table className="pc-table">
        <thead>
          <tr>
            <th>Day</th>
            <th>Date</th>
            <th>In</th>
            <th>Out</th>
            <th className="pc-right">Hours</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const rd = roundToQuarters(calcMinutes(r));
            const filled = r.inH != null && r.outH != null;
            return (
              <tr key={r.id}>
                <td>{dayName(r.date)}</td>
                <td>{prettyDate(r.date)}</td>
                <td>{fmtTime(r.inH, r.inM, r.inAP, military)}</td>
                <td>{fmtTime(r.outH, r.outM, r.outAP, military)}</td>
                <td className="pc-right">{filled ? rd.decimal.toFixed(2) : "—"}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={4}>
              Total — {rounded.hours}h {String(rounded.minutes).padStart(2, "0")}m rounded ·{" "}
              {Math.floor(totalRaw / 60)}h {totalRaw % 60}m exact
            </td>
            <td className="pc-right">{rounded.decimal.toFixed(2)} hrs</td>
          </tr>
        </tfoot>
      </table>

      <div className="pc-note">Over 7 min remainder rounds up to the next quarter hour.</div>
      {notes && notes.trim() && (
        <div className="pc-memo">
          <div className="pc-memo-h">Notes</div>
          <div className="pc-memo-b">{notes.trim()}</div>
        </div>
      )}
      <div className="pc-sign">
        <div><span className="pc-line" />Employee signature</div>
        <div><span className="pc-line" />Manager signature</div>
      </div>
    </section>
  );
}

function Sidebar({
  desktop, open, onClose, military, setMilitary, name, setName, cards,
  activeId, flash, onSave, onSaveNew, onLoad, onDelete, onDeleteAll, onNew,
  onPrintCurrent, onPrintCards,
}) {
  const groups = cards.reduce((acc, c) => {
    (acc[c.name] = acc[c.name] || []).push(c);
    return acc;
  }, {});
  const names = Object.keys(groups).sort((a, b) => a.localeCompare(b));
  const editing = cards.some((c) => c.id === activeId);

  return (
    <>
      {!desktop && (
        <div
          style={{ ...S.scrim, opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none" }}
          onClick={onClose}
        />
      )}
      <aside
        style={
          desktop
            ? S.panel
            : { ...S.drawer, transform: open ? "translateX(0)" : "translateX(-100%)" }
        }
      >
        <div style={S.drawerHead}>
          <span style={S.drawerTitle}>Timecards</span>
          {!desktop && <button onClick={onClose} style={S.xBtn}>✕</button>}
        </div>

        <div style={S.section}>
          <div style={S.sectionLabel}>Time format</div>
          <div style={S.toggleRow}>
            <button
              onClick={() => setMilitary(false)}
              style={{ ...S.toggleBtn, ...(military ? {} : S.toggleBtnOn) }}
            >
              AM / PM
            </button>
            <button
              onClick={() => setMilitary(true)}
              style={{ ...S.toggleBtn, ...(military ? S.toggleBtnOn : {}) }}
            >
              24-hour
            </button>
          </div>
        </div>

        <div style={S.section}>
          <div style={S.sectionLabel}>{editing ? "Editing saved card" : "This timecard"}</div>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Employee name"
            style={S.textInput}
          />
          <button onClick={onSave} style={S.primaryBtn}>
            {editing ? "Update saved card" : "Save timecard"}
          </button>
          {editing && (
            <button onClick={onSaveNew} style={S.secondaryBtn}>Save as a new week</button>
          )}
          {flash && <div style={S.flash}>{flash}</div>}
          <div style={S.miniRow}>
            <button onClick={onPrintCurrent} style={S.miniBtn}>Print / PDF</button>
            <button onClick={onNew} style={S.miniBtn}>New blank week</button>
          </div>
        </div>

        <div style={S.savedSection}>
          <div style={S.sectionLabel}>Saved ({cards.length})</div>
          {!cards.length && (
            <div style={S.empty}>Nothing saved yet. Put a name above and hit Save timecard.</div>
          )}

          {names.map((n) => (
            <div key={n} style={S.group}>
              <div style={S.groupHead}>
                <span style={S.groupName}>{n}</span>
                <button onClick={() => onPrintCards(groups[n])} style={S.groupPrint}>
                  Print all ({groups[n].length})
                </button>
              </div>
              {groups[n].map((c) => (
                <div key={c.id} style={S.cardRow}>
                  <button
                    onClick={() => onLoad(c)}
                    style={c.id === activeId ? { ...S.cardLoad, ...S.cardLoadActive } : S.cardLoad}
                  >
                    <span style={S.cardRange}>{c.range || "No dates"}</span>
                    <span style={S.cardHours}>{c.hours.toFixed(2)}</span>
                  </button>
                  <button onClick={() => onPrintCards([c])} style={S.cardIcon} title="Print this card">🖶</button>
                  <button onClick={() => onDelete(c.id)} style={S.cardIcon} title="Delete this card">✕</button>
                </div>
              ))}
            </div>
          ))}

          {cards.length > 1 && (
            <button onClick={() => onPrintCards(cards)} style={S.printAllBtn}>
              Print every timecard
            </button>
          )}

          {cards.length > 0 && (
            <button onClick={onDeleteAll} style={S.dangerBtn}>
              Delete all saved cards
            </button>
          )}

          <p style={S.storageWarn}>
            <strong style={S.storageWarnHead}>Saved on this device only.</strong>
            These cards live in this browser's storage. Clearing site data or history,
            private/incognito windows, and switching browser or device will lose them —
            and they are not backed up anywhere. Print a PDF of anything you need to keep.
          </p>
        </div>
      </aside>
    </>
  );
}

export default function App() {
  const [rows, setRows] = useState(freshRows);
  const [military, setMilitary] = useState(() => readStore(FMT_KEY, false));
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [cards, setCards] = useState(() => readStore(CARDS_KEY, []));
  const [open, setOpen] = useState(false);
  const [printJob, setPrintJob] = useState(null);
  // id of the saved card currently loaded in the editor — null means unsaved draft
  const [activeId, setActiveId] = useState(null);
  const [flash, setFlash] = useState("");
  const flashTimer = useRef();
  const isDesktop = useMediaQuery("(min-width: 900px)");
  // wide enough for a full day row AND the notes column side by side
  const isWide = useMediaQuery("(min-width: 1250px)");

  useEffect(() => writeStore(FMT_KEY, military), [military]);
  useEffect(() => writeStore(CARDS_KEY, cards), [cards]);
  useEffect(() => () => clearTimeout(flashTimer.current), []);

  const showFlash = (msg) => {
    setFlash(msg);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(""), 2200);
  };

  // print once the print-only markup has actually rendered
  useEffect(() => {
    if (!printJob) return;
    const id = requestAnimationFrame(() => {
      window.print();
      setPrintJob(null);
    });
    return () => cancelAnimationFrame(id);
  }, [printJob]);

  const update = (id, field, val) =>
    setRows((r) => r.map((x) => (x.id === id ? { ...x, [field]: val } : x)));

  const addRow = () => setRows((r) => [...r, emptyRow()]);
  const removeRow = (id) =>
    setRows((r) => (r.length === 1 ? r : r.filter((x) => x.id !== id)));
  const clearAll = () =>
    setRows((r) => r.map((x) => ({ ...x, inH: null, inM: 0, inAP: "AM", outH: null, outM: 0, outAP: "PM" })));

  const totalRaw = rows.reduce((s, r) => s + calcMinutes(r), 0);
  const rounded = roundToQuarters(totalRaw);

  // asNew forces a second entry even while a saved card is loaded
  const saveCard = (asNew) => {
    const trimmed = name.trim();
    if (!trimmed) {
      alert("Name this timecard first — that's what it gets filed under.");
      return;
    }
    const snapshot = (id) => ({
      id,
      name: trimmed,
      rows: rows.map((r) => ({ ...r })),
      notes,
      range: dateRange(rows),
      hours: rounded.decimal,
      savedAt: Date.now(),
    });

    if (!asNew && cards.some((c) => c.id === activeId)) {
      setCards((c) => c.map((x) => (x.id === activeId ? snapshot(activeId) : x)));
      showFlash("Updated " + trimmed);
      return;
    }
    const id = newId();
    setCards((c) => [...c, snapshot(id)]);
    setActiveId(id);
    showFlash("Saved " + trimmed);
  };

  const loadCard = (card) => {
    setRows(card.rows.map((r) => ({ ...r, id: newId() })));
    setName(card.name);
    setNotes(card.notes || "");
    setActiveId(card.id);
    setOpen(false);
  };

  const deleteCard = (id) => {
    setCards((c) => c.filter((x) => x.id !== id));
    if (id === activeId) setActiveId(null);
  };

  const deleteAllCards = () => {
    if (!cards.length) return;
    const plural = cards.length === 1 ? "" : "s";
    const ok = window.confirm(
      `Delete all ${cards.length} saved timecard${plural}? This cannot be undone.`
    );
    if (!ok) return;
    setCards([]);
    setActiveId(null);
    showFlash("Deleted all saved cards");
  };

  const newWeek = () => {
    setRows(freshRows());
    setName("");
    setNotes("");
    setActiveId(null);
    setOpen(false);
  };

  const printCurrent = () => {
    setOpen(false);
    setPrintJob([{ id: "current", name: name.trim(), rows, notes }]);
  };
  const printCards = (list) => {
    setOpen(false);
    setPrintJob(list);
  };

  return (
    <div className="app-root" style={S.root}>
      <style>{CSS}</style>

      <div className="screen-only" style={isDesktop ? S.shellDesktop : S.shellMobile}>
        <Sidebar
          desktop={isDesktop}
          open={open}
          onClose={() => setOpen(false)}
          military={military}
          setMilitary={setMilitary}
          name={name}
          setName={setName}
          cards={cards}
          activeId={activeId}
          flash={flash}
          onSave={() => saveCard(false)}
          onSaveNew={() => saveCard(true)}
          onLoad={loadCard}
          onDelete={deleteCard}
          onDeleteAll={deleteAllCards}
          onNew={newWeek}
          onPrintCurrent={printCurrent}
          onPrintCards={printCards}
        />

        <main style={isDesktop ? S.mainDesktop : S.mainMobile}>
          <div style={isDesktop ? S.logoBannerDesktop : S.logoBanner}>
            {!isDesktop && (
              <button onClick={() => setOpen(true)} style={S.menuBtn} aria-label="Open menu">
                <span style={S.bar} /><span style={S.bar} /><span style={S.bar} />
              </button>
            )}
            <LogoMark width={isDesktop ? 300 : 260} />
          </div>

          <div style={isDesktop ? S.totalBarDesktop : S.totalBar}>
            <div>
              <div style={S.totalHeading}>{name.trim() || "Weekly Total"}</div>
              <div style={S.totalHours}>
                {rounded.decimal > 0 ? rounded.decimal.toFixed(2) : "0.00"}
                <span style={S.totalUnit}> hrs</span>
              </div>
            </div>
            {totalRaw > 0 && (
              <div style={{ textAlign: "right" }}>
                <div style={S.totalDetail}>
                  {rounded.hours}h {String(rounded.minutes).padStart(2, "0")}m rounded
                </div>
                <div style={S.totalExact}>
                  {Math.floor(totalRaw / 60)}h {totalRaw % 60}m exact
                </div>
              </div>
            )}
          </div>

          <p style={S.rule}>Over 7 min remainder → rounds up to next quarter hour</p>

          <div style={isWide ? S.workArea : undefined}>
            <div style={isWide ? S.timeCol : undefined}>
              <div style={S.list}>
                {rows.map((r) => {
                  const raw = calcMinutes(r);
                  const rd = roundToQuarters(raw);
                  const filled = r.inH != null && r.outH != null;
                  return (
                    <div key={r.id} style={isDesktop ? S.rowDesktop : S.row}>
                      <div style={isDesktop ? S.rowTopDesktop : S.rowTop}>
                        <div style={S.dayBadge}>{dayName(r.date)}</div>
                        <input
                          type="date"
                          value={r.date}
                          onChange={(e) => update(r.id, "date", e.target.value)}
                        />
                      </div>
                      <div style={isDesktop ? S.inputsDesktop : S.inputs}>
                        <TimeInput
                          label="IN"
                          military={military}
                          desktop={isDesktop}
                          h={r.inH} m={r.inM} ap={r.inAP}
                          onChangeH={(v) => update(r.id, "inH", v)}
                          onChangeM={(v) => update(r.id, "inM", v)}
                          onChangeAP={(v) => update(r.id, "inAP", v)}
                        />
                        <div style={S.arrow}>→</div>
                        <TimeInput
                          label="OUT"
                          military={military}
                          desktop={isDesktop}
                          h={r.outH} m={r.outM} ap={r.outAP}
                          onChangeH={(v) => update(r.id, "outH", v)}
                          onChangeM={(v) => update(r.id, "outM", v)}
                          onChangeAP={(v) => update(r.id, "outAP", v)}
                        />
                        <div style={isDesktop ? S.hrsColDesktop : S.hrsCol}>
                          {filled ? (
                            <>
                              <span style={S.hrsValue}>{rd.decimal.toFixed(2)}</span>
                              <span style={S.hrsUnit}>hrs</span>
                            </>
                          ) : (
                            <span style={S.hrsDash}>—</span>
                          )}
                        </div>
                      </div>
                      {rows.length > 1 && (
                        <button
                          onClick={() => removeRow(r.id)}
                          style={isDesktop ? S.delBtnDesktop : S.delBtn}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>

            <div style={S.btnRow}>
              <button onClick={addRow} style={S.addBtn}>+ Add day</button>
              {totalRaw > 0 && (
                <button onClick={clearAll} style={S.clearBtn}>Clear all</button>
              )}
            </div>
            </div>

            <NotesPanel value={notes} onChange={setNotes} side={isWide} />
          </div>
        </main>
      </div>

      <div className="print-only">
        {(printJob || []).map((c) => (
          <PrintCard key={c.id} name={c.name} rows={c.rows} notes={c.notes} military={military} />
        ))}
      </div>
    </div>
  );
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap');
* { box-sizing: border-box; margin: 0; }
input[type="text"] { font-family: 'JetBrains Mono', monospace; }
input[type="text"]:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.12); }
input[type="date"] { font-family: 'Inter', sans-serif; font-size: 13px; font-weight: 500; padding: 6px 4px; border: none; background: transparent; color: #334155; width: 100%; cursor: pointer; }
input[type="date"]:focus { outline: none; }
textarea { font-family: 'Inter', system-ui, sans-serif; box-sizing: border-box; }
textarea:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.12); }
textarea::placeholder { color: #cbd5e1; }
button:active { transform: scale(0.96); }
@media (hover: hover) { button:hover { filter: brightness(0.96); } }

.print-only { display: none; }

@media print {
  @page { margin: 0.5in; }
  html, body { background: #fff; }
  .app-root { max-width: none !important; padding: 0 !important; }
  .screen-only { display: none !important; }
  .print-only { display: block; }

  .print-card { page-break-after: always; break-after: page; font-family: 'Inter', system-ui, sans-serif; color: #0f172a; }
  .print-card:last-child { page-break-after: auto; break-after: auto; }
  .pc-head { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 16px; }
  .pc-title { font-size: 18px; font-weight: 700; margin-top: 6px; }
  .pc-meta { text-align: right; }
  .pc-name { font-size: 16px; font-weight: 700; }
  .pc-range { font-size: 11px; color: #475569; }
  .pc-table { width: 100%; border-collapse: collapse; font-size: 12px; }
  .pc-table th { text-align: left; font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; color: #64748b; border-bottom: 1px solid #cbd5e1; padding: 4px 6px; }
  .pc-table td { padding: 7px 6px; border-bottom: 1px solid #e2e8f0; font-variant-numeric: tabular-nums; }
  .pc-table tfoot td { border-top: 2px solid #0f172a; border-bottom: none; font-weight: 700; padding-top: 8px; }
  .pc-right { text-align: right; }
  .pc-note { font-size: 9px; color: #64748b; margin-top: 6px; }
  .pc-memo { margin-top: 14px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; }
  .pc-memo-h { font-size: 9px; letter-spacing: 0.1em; text-transform: uppercase; color: #64748b; margin-bottom: 3px; }
  .pc-memo-b { font-size: 11px; line-height: 1.5; white-space: pre-wrap; }
  .pc-sign { display: flex; gap: 40px; margin-top: 38px; font-size: 9px; color: #64748b; }
  .pc-sign > div { flex: 1; }
  .pc-line { display: block; border-bottom: 1px solid #94a3b8; height: 26px; margin-bottom: 4px; }
}
`;

const S = {
  root: {
    fontFamily: "'Inter', system-ui, sans-serif",
    color: "#0f172a",
  },
  // phone: single centred column, sidebar slides over it
  shellMobile: { maxWidth: 480, margin: "0 auto", padding: "0 10px 60px" },
  mainMobile: {},
  // desktop: sidebar is a permanent left panel beside the content
  shellDesktop: { display: "flex", alignItems: "flex-start", minHeight: "100vh" },
  mainDesktop: { flex: 1, minWidth: 0, maxWidth: 1120, margin: "0 auto", padding: "0 24px 60px" },
  logoBanner: {
    background: "#fff",
    padding: "22px 20px 14px",
    display: "flex",
    justifyContent: "center",
    borderBottom: "1px solid #e2e8f0",
    position: "relative",
  },
  menuBtn: {
    position: "absolute",
    left: 6,
    top: 16,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    padding: "10px 9px",
    background: "none",
    border: "none",
    cursor: "pointer",
  },
  bar: { display: "block", width: 18, height: 2, borderRadius: 2, background: "#334155" },
  scrim: {
    position: "fixed",
    inset: 0,
    background: "rgba(15,23,42,0.45)",
    transition: "opacity 0.2s ease",
    zIndex: 40,
  },
  drawer: {
    position: "fixed",
    top: 0,
    left: 0,
    bottom: 0,
    width: 300,
    maxWidth: "85vw",
    background: "#fff",
    borderRight: "1px solid #e2e8f0",
    boxShadow: "0 0 40px rgba(15,23,42,0.18)",
    transition: "transform 0.24s ease",
    zIndex: 50,
    display: "flex",
    flexDirection: "column",
  },
  drawerHead: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "18px 14px 14px 18px",
    borderBottom: "1px solid #e2e8f0",
  },
  drawerTitle: { fontSize: 15, fontWeight: 800, letterSpacing: "-0.01em" },
  section: { padding: "14px 18px", borderBottom: "1px solid #f1f5f9" },
  savedSection: { padding: "14px 18px", flex: 1, overflowY: "auto" },
  sectionLabel: { fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#94a3b8", marginBottom: 8 },
  toggleRow: { display: "flex", gap: 4, background: "#f1f5f9", padding: 3, borderRadius: 10 },
  toggleBtn: {
    flex: 1,
    padding: "9px 6px",
    border: "none",
    borderRadius: 8,
    background: "transparent",
    color: "#64748b",
    fontSize: 12,
    fontWeight: 700,
    fontFamily: "inherit",
    cursor: "pointer",
  },
  toggleBtnOn: { background: "#fff", color: "#0f172a", boxShadow: "0 1px 3px rgba(15,23,42,0.14)" },
  textInput: {
    width: "100%",
    padding: "10px 12px",
    fontSize: 14,
    fontFamily: "inherit",
    border: "2px solid #e2e8f0",
    borderRadius: 10,
    marginBottom: 8,
    color: "#0f172a",
  },
  primaryBtn: {
    width: "100%",
    padding: "11px",
    background: "#0f172a",
    color: "#fff",
    border: "none",
    borderRadius: 10,
    fontSize: 13,
    fontWeight: 700,
    fontFamily: "inherit",
    cursor: "pointer",
  },
  secondaryBtn: {
    width: "100%",
    padding: "9px",
    marginTop: 6,
    background: "none",
    color: "#475569",
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    fontSize: 12,
    fontWeight: 600,
    fontFamily: "inherit",
    cursor: "pointer",
  },
  flash: { fontSize: 11, fontWeight: 600, color: "#15803d", marginTop: 7, textAlign: "center" },
  miniRow: { display: "flex", gap: 6, marginTop: 8 },
  miniBtn: {
    flex: 1,
    padding: "9px 6px",
    background: "#f1f5f9",
    border: "none",
    borderRadius: 9,
    fontSize: 12,
    fontWeight: 600,
    color: "#475569",
    fontFamily: "inherit",
    cursor: "pointer",
  },
  empty: { fontSize: 12, color: "#94a3b8", lineHeight: 1.5 },
  group: { marginBottom: 14 },
  groupHead: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 5 },
  groupName: { fontSize: 13, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  groupPrint: { background: "none", border: "none", fontSize: 11, fontWeight: 600, color: "#3b82f6", cursor: "pointer", fontFamily: "inherit", padding: 0, flexShrink: 0 },
  cardRow: { display: "flex", alignItems: "center", gap: 2, marginBottom: 4 },
  cardLoad: {
    flex: 1,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 6,
    padding: "9px 10px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: 9,
    cursor: "pointer",
    fontFamily: "inherit",
    textAlign: "left",
  },
  cardLoadActive: { background: "#eff6ff", borderColor: "#93c5fd" },
  cardRange: { fontSize: 11, color: "#475569" },
  cardHours: { fontSize: 12, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", flexShrink: 0 },
  cardIcon: { background: "none", border: "none", fontSize: 12, color: "#94a3b8", cursor: "pointer", padding: "6px 5px" },
  printAllBtn: {
    width: "100%",
    padding: "11px",
    background: "#f1f5f9",
    border: "none",
    borderRadius: 10,
    fontSize: 12,
    fontWeight: 700,
    color: "#475569",
    fontFamily: "inherit",
    cursor: "pointer",
    marginTop: 4,
  },
  workArea: { display: "flex", gap: 18, alignItems: "flex-start" },
  timeCol: { flex: 1, minWidth: 0 },
  notesBelow: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: "12px 14px 14px",
    marginTop: 12,
  },
  notesSide: {
    width: 240,
    flexShrink: 0,
    position: "sticky",
    top: 18,
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: "12px 14px 14px",
  },
  notesLabel: {
    fontSize: 9,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.12em",
    color: "#94a3b8",
    marginBottom: 7,
  },
  notesArea: {
    width: "100%",
    minHeight: 92,
    padding: "10px 12px",
    border: "2px solid #e2e8f0",
    borderRadius: 10,
    fontSize: 13,
    lineHeight: 1.5,
    color: "#0f172a",
    background: "#fff",
    resize: "vertical",
    display: "block",
  },
  notesAreaSide: {
    width: "100%",
    minHeight: 240,
    padding: "10px 12px",
    border: "2px solid #e2e8f0",
    borderRadius: 10,
    fontSize: 13,
    lineHeight: 1.5,
    color: "#0f172a",
    background: "#fff",
    resize: "vertical",
    display: "block",
  },
  dangerBtn: {
    width: "100%",
    padding: "10px",
    marginTop: 8,
    background: "none",
    border: "1px solid #fecaca",
    borderRadius: 10,
    fontSize: 12,
    fontWeight: 700,
    color: "#b91c1c",
    fontFamily: "inherit",
    cursor: "pointer",
  },
  storageWarn: {
    fontSize: 10,
    lineHeight: 1.55,
    color: "#94a3b8",
    marginTop: 16,
    paddingTop: 12,
    borderTop: "1px solid #f1f5f9",
  },
  storageWarnHead: { display: "block", color: "#64748b", marginBottom: 2 },
  totalBar: {
    background: "#0f172a",
    color: "#fff",
    borderRadius: 0,
    padding: "28px 20px 20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 8,
  },
  totalHeading: { fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", opacity: 0.45, marginBottom: 4 },
  totalHours: { fontSize: 38, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "-0.04em", lineHeight: 1 },
  totalUnit: { fontSize: 16, fontWeight: 500, opacity: 0.45 },
  totalDetail: { fontSize: 13, fontFamily: "'JetBrains Mono', monospace", fontWeight: 500, opacity: 0.75 },
  totalExact: { fontSize: 11, opacity: 0.35, marginTop: 2 },
  rule: { fontSize: 11, color: "#94a3b8", textAlign: "center", padding: "6px 0 14px" },
  list: { display: "flex", flexDirection: "column", gap: 8 },
  row: { background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: "10px 12px 14px", position: "relative" },
  rowTop: { display: "flex", alignItems: "center", gap: 4, marginBottom: 10, paddingRight: 26 },
  delBtn: { position: "absolute", top: 6, right: 6, background: "none", border: "none", fontSize: 13, color: "#cbd5e1", cursor: "pointer", padding: "6px 8px" },
  dayBadge: { fontSize: 12, fontWeight: 700, background: "#f1f5f9", color: "#334155", padding: "4px 10px", borderRadius: 7, flexShrink: 0 },
  xBtn: { background: "none", border: "none", fontSize: 13, color: "#cbd5e1", cursor: "pointer", padding: "4px 8px", marginLeft: "auto" },
  inputs: { display: "flex", alignItems: "flex-end", gap: 4 },
  arrow: { fontSize: 14, color: "#cbd5e1", paddingBottom: 8, flexShrink: 0 },
  timeBox: { flex: 1 },
  timeLabel: { fontSize: 9, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.12em", marginBottom: 4, display: "block", paddingLeft: 2 },
  timeRow: { display: "flex", alignItems: "center", gap: 2 },
  numInput: {
    width: 36,
    padding: "10px 2px",
    fontSize: 17,
    fontWeight: 500,
    border: "2px solid #e2e8f0",
    borderRadius: 8,
    textAlign: "center",
    background: "#fff",
    color: "#0f172a",
  },
  colon: { fontSize: 17, fontWeight: 700, color: "#94a3b8", fontFamily: "'JetBrains Mono', monospace" },
  apBtn: {
    border: "none",
    borderRadius: 8,
    padding: "10px 6px",
    fontSize: 11,
    fontWeight: 800,
    cursor: "pointer",
    letterSpacing: "0.04em",
    fontFamily: "inherit",
    flexShrink: 0,
  },
  hrsCol: { width: 50, textAlign: "center", paddingBottom: 2, flexShrink: 0 },
  hrsValue: { fontSize: 18, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: "#0f172a", display: "block", lineHeight: 1.2 },
  hrsUnit: { fontSize: 9, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase" },
  hrsDash: { fontSize: 18, color: "#e2e8f0" },
  btnRow: { display: "flex", gap: 8, marginTop: 12 },
  addBtn: { flex: 1, padding: "14px", background: "#f1f5f9", border: "none", borderRadius: 12, fontSize: 14, fontWeight: 600, color: "#475569", cursor: "pointer", fontFamily: "inherit" },
  clearBtn: { padding: "14px 18px", background: "none", border: "1px solid #e2e8f0", borderRadius: 12, fontSize: 14, fontWeight: 500, color: "#94a3b8", cursor: "pointer", fontFamily: "inherit" },

  // ---- desktop (>= 900px) overrides ----
  panel: {
    position: "sticky",
    top: 0,
    height: "100vh",
    width: 300,
    flexShrink: 0,
    background: "#fff",
    borderRight: "1px solid #e2e8f0",
    display: "flex",
    flexDirection: "column",
  },
  logoBannerDesktop: {
    background: "#fff",
    padding: "28px 20px 20px",
    display: "flex",
    justifyContent: "center",
    borderBottom: "1px solid #e2e8f0",
    position: "relative",
  },
  totalBarDesktop: {
    background: "#0f172a",
    color: "#fff",
    borderRadius: 16,
    padding: "26px 26px 22px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 18,
    marginBottom: 8,
  },
  rowDesktop: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: "12px 14px",
    display: "flex",
    alignItems: "center",
    // wraps rather than spilling over the notes column if space runs out
    flexWrap: "wrap",
    columnGap: 16,
    rowGap: 10,
  },
  rowTopDesktop: { display: "flex", alignItems: "center", gap: 6, width: 166, flexShrink: 0 },
  // no minWidth: min-width:auto keeps this from shrinking below its content,
  // so the row wraps instead of the times overlapping the notes column
  inputsDesktop: { display: "flex", alignItems: "flex-end", gap: 8, flex: 1 },
  timeBoxDesktop: { flex: "0 0 auto" },
  hrsColDesktop: { width: 66, textAlign: "right", marginLeft: "auto", paddingBottom: 2, flexShrink: 0 },
  delBtnDesktop: { background: "none", border: "none", fontSize: 13, color: "#cbd5e1", cursor: "pointer", padding: "8px 4px", flexShrink: 0 },
};
