import { useState, useRef } from "react";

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

const calcMinutes = (entry) => {
  if (!entry.inH || !entry.outH) return 0;
  const s = to24(entry.inH, entry.inM, entry.inAP);
  const e = to24(entry.outH, entry.outM, entry.outAP);
  let diff = e - s;
  if (diff < 0) diff += 24 * 60;
  return diff;
};

const toISO = (d) => d.toISOString().slice(0, 10);
const dayName = (iso) => {
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short" });
};
const getWeekday = (offset) => {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((day + 6) % 7) + offset);
  return toISO(monday);
};

const emptyRow = (date) => ({
  id: Date.now() + Math.random(),
  date: date || toISO(new Date()),
  inH: null, inM: 0, inAP: "AM",
  outH: null, outM: 0, outAP: "PM",
});

function TimeInput({ h, m, ap, onChangeH, onChangeM, onChangeAP, label }) {
  const [hText, setHText] = useState(h != null ? String(h) : "");
  const [mText, setMText] = useState(m > 0 ? String(m).padStart(2, "0") : "");
  const [hFocused, setHFocused] = useState(false);
  const [mFocused, setMFocused] = useState(false);
  const mRef = useRef();

  const handleH = (e) => {
    let v = e.target.value.replace(/\D/g, "").slice(0, 2);
    setHText(v);
    if (v === "") { onChangeH(null); return; }
    let n = parseInt(v, 10);
    if (n > 12) { n = 12; v = "12"; setHText("12"); }
    if (n < 1 && v.length > 1) { n = 1; setHText("1"); }
    onChangeH(n);
    if (n > 1 || v.length >= 2) { mRef.current?.focus(); mRef.current?.select(); }
  };

  const handleM = (e) => {
    let v = e.target.value.replace(/\D/g, "").slice(0, 2);
    setMText(v);
    if (v === "") { onChangeM(0); return; }
    let n = parseInt(v, 10);
    if (n > 59) { n = 59; v = "59"; setMText("59"); }
    onChangeM(n);
  };

  const hDisplay = hFocused ? hText : (h != null ? String(h) : "");
  const mDisplay = mFocused ? mText : (h != null || m > 0 ? String(m).padStart(2, "0") : "");

  return (
    <div style={S.timeBox}>
      <span style={S.timeLabel}>{label}</span>
      <div style={S.timeRow}>
        <input
          type="text"
          inputMode="numeric"
          placeholder="H"
          value={hDisplay}
          onChange={handleH}
          onFocus={(e) => { setHFocused(true); setHText(h != null ? String(h) : ""); e.target.select(); }}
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
      </div>
    </div>
  );
}

export default function App() {
  const [rows, setRows] = useState(() =>
    Array.from({ length: 5 }, (_, i) => emptyRow(getWeekday(i)))
  );

  const update = (id, field, val) =>
    setRows((r) => r.map((x) => (x.id === id ? { ...x, [field]: val } : x)));

  const addRow = () => setRows((r) => [...r, emptyRow()]);
  const removeRow = (id) =>
    setRows((r) => (r.length === 1 ? r : r.filter((x) => x.id !== id)));
  const clearAll = () =>
    setRows((r) => r.map((x) => ({ ...x, inH: null, inM: 0, inAP: "AM", outH: null, outM: 0, outAP: "PM" })));

  const totalRaw = rows.reduce((s, r) => s + calcMinutes(r), 0);
  const rounded = roundToQuarters(totalRaw);

  return (
    <div style={S.page}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap');
        * { box-sizing: border-box; margin: 0; }
        input[type="text"] { font-family: 'JetBrains Mono', monospace; }
        input[type="text"]:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.12); }
        input[type="date"] { font-family: 'Inter', sans-serif; font-size: 13px; font-weight: 500; padding: 6px 4px; border: none; background: transparent; color: #334155; width: 100%; cursor: pointer; }
        input[type="date"]:focus { outline: none; }
        button:active { transform: scale(0.96); }
      `}</style>

      <div style={S.logoBanner}>
        <svg viewBox="0 0 300 70" style={{ width: "100%", maxWidth: 260 }} xmlns="http://www.w3.org/2000/svg">
          {/* Mountains */}
          <polygon points="60,38 80,18 100,38" fill="#2d6a4f" opacity="0.5" />
          <polygon points="90,38 115,10 140,38" fill="#1b4332" opacity="0.7" />
          <polygon points="130,38 150,20 170,38" fill="#2d6a4f" opacity="0.5" />
          {/* Water */}
          <path d="M50,42 Q80,38 110,42 Q140,46 170,42 Q200,38 230,42" stroke="#3b82f6" strokeWidth="1.5" fill="none" opacity="0.5" />
          <path d="M40,46 Q75,42 110,46 Q145,50 180,46 Q215,42 250,46" stroke="#3b82f6" strokeWidth="1" fill="none" opacity="0.3" />
          {/* Text */}
          <text x="150" y="22" textAnchor="middle" fontFamily="Georgia, serif" fontSize="11" fontWeight="bold" fill="#0f172a" letterSpacing="3">LAKE GEORGE</text>
          <text x="150" y="36" textAnchor="middle" fontFamily="Georgia, serif" fontSize="14" fontWeight="bold" fill="#0f172a" letterSpacing="1.5">LAKE MOTEL</text>
          <text x="150" y="58" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="7" fill="#64748b" letterSpacing="4">EMPLOYEE TIMECARD</text>
        </svg>
      </div>

      <div style={S.totalBar}>
        <div>
          <div style={S.totalHeading}>Weekly Total</div>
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

      <div style={S.list}>
        {rows.map((r) => {
          const raw = calcMinutes(r);
          const rd = roundToQuarters(raw);
          const filled = r.inH != null && r.outH != null;
          return (
            <div key={r.id} style={S.row}>
              <div style={S.rowTop}>
                <div style={S.dayBadge}>{dayName(r.date)}</div>
                <input
                  type="date"
                  value={r.date}
                  onChange={(e) => update(r.id, "date", e.target.value)}
                />
                {rows.length > 1 && (
                  <button onClick={() => removeRow(r.id)} style={S.xBtn}>✕</button>
                )}
              </div>
              <div style={S.inputs}>
                <TimeInput
                  label="IN"
                  h={r.inH} m={r.inM} ap={r.inAP}
                  onChangeH={(v) => update(r.id, "inH", v)}
                  onChangeM={(v) => update(r.id, "inM", v)}
                  onChangeAP={(v) => update(r.id, "inAP", v)}
                />
                <div style={S.arrow}>→</div>
                <TimeInput
                  label="OUT"
                  h={r.outH} m={r.outM} ap={r.outAP}
                  onChangeH={(v) => update(r.id, "outH", v)}
                  onChangeM={(v) => update(r.id, "outM", v)}
                  onChangeAP={(v) => update(r.id, "outAP", v)}
                />
                <div style={S.hrsCol}>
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
  );
}

const S = {
  page: {
    fontFamily: "'Inter', system-ui, sans-serif",
    maxWidth: 480,
    margin: "0 auto",
    padding: "0 10px 60px",
    color: "#0f172a",
  },
  logoBanner: {
    background: "#fff",
    padding: "22px 20px 14px",
    display: "flex",
    justifyContent: "center",
    borderBottom: "1px solid #e2e8f0",
  },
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
  row: { background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: "10px 12px 14px" },
  rowTop: { display: "flex", alignItems: "center", gap: 4, marginBottom: 10 },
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
};
