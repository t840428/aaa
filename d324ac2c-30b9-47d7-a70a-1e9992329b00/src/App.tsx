import React, { useEffect, useMemo, useState } from "react";

function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

function Card({ className = "", children }) {
  return <div className={cx("card", className)}>{children}</div>;
}

function CardHeader({ children }) {
  return <div className="card-header">{children}</div>;
}

function CardContent({ children }) {
  return <div className="card-content">{children}</div>;
}

function Button({ variant = "default", className = "", children, ...props }) {
  return (
    <button className={cx("btn", `btn-${variant}`, className)} {...props}>
      {children}
    </button>
  );
}

function Input(props) {
  return <input className="input" {...props} />;
}

function Label({ children }) {
  return <label className="label">{children}</label>;
}

function AppStyles() {
  return (
    <style>{`
      * { box-sizing: border-box; }
      body { margin: 0; font-family: Arial, sans-serif; background: #f8fafc; color: #0f172a; }
      .page { min-height: 100vh; padding: 16px; }
      .container { max-width: 1200px; margin: 0 auto; display: grid; gap: 16px; }
      .card { background: white; border: 1px solid #e2e8f0; border-radius: 16px; box-shadow: 0 1px 2px rgba(0,0,0,.05); }
      .card-header { padding: 16px 20px; border-bottom: 1px solid #e2e8f0; font-weight: 700; font-size: 20px; }
      .card-content { padding: 16px 20px; }
      .grid { display: grid; gap: 16px; }
      .grid-2 { grid-template-columns: repeat(2, minmax(0,1fr)); }
      .grid-3 { grid-template-columns: repeat(3, minmax(0,1fr)); }
      .grid-4 { grid-template-columns: repeat(4, minmax(0,1fr)); }
      .row { display: flex; gap: 12px; flex-wrap: wrap; align-items: end; }
      .field { display: grid; gap: 6px; min-width: 140px; flex: 1; }
      .label { font-size: 14px; font-weight: 600; color: #334155; }
      .input, select { width: 100%; height: 40px; border: 1px solid #cbd5e1; border-radius: 12px; padding: 0 12px; background: white; }
      .btn { height: 40px; padding: 0 14px; border-radius: 12px; border: 1px solid transparent; cursor: pointer; }
      .btn-default { background: #0f172a; color: white; }
      .btn-outline { background: white; border-color: #cbd5e1; color: #0f172a; }
      .btn-secondary { background: #e2e8f0; color: #0f172a; }
      .btn:disabled { opacity: .5; cursor: not-allowed; }
      .small { font-size: 12px; color: #64748b; }
      .summary-grid { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 12px; }
      .summary-card { border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px; }
      .staff-card, .template-card { border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px; display: grid; gap: 12px; }
      table { width: 100%; border-collapse: collapse; }
      th, td { border: 1px solid #e2e8f0; padding: 8px; vertical-align: top; font-size: 14px; }
      th { background: #f1f5f9; text-align: left; }
      .pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; background: #e2e8f0; }
      .error { border: 1px solid #fecaca; background: #fef2f2; color: #b91c1c; padding: 12px 14px; border-radius: 14px; }
      .info { border: 1px solid #bae6fd; background: #f0f9ff; color: #0369a1; padding: 12px 14px; border-radius: 14px; }
      .week-table td select, .week-table td input { margin-top: 6px; }
      .unassigned { color: #dc2626; font-weight: 700; }
      @media (max-width: 900px) {
        .grid-2, .grid-3, .grid-4, .summary-grid { grid-template-columns: 1fr; }
      }
      @media print {
        @page { size: A4 landscape; margin: 6mm; }
        body * { visibility: hidden; }
        .print-area, .print-area * { visibility: visible; }
        .print-area { position: absolute; inset: 0; background: white; }
        .no-print { display: none !important; }
        .print-only { display: block !important; }
        .print-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
        .print-table th, .print-table td { border: 1px solid #cbd5e1; padding: 4px 5px; font-size: 9px; word-break: break-word; }
        .print-table th { background: #f1f5f9; }
      }
    `}</style>
  );
}

const DAYS = [
  { key: "mon", label: "Mon" },
  { key: "tue", label: "Tue" },
  { key: "wed", label: "Wed" },
  { key: "thu", label: "Thu" },
  { key: "fri", label: "Fri" },
  { key: "sat", label: "Sat" },
];

const DEFAULT_STORE_ID = "default";
const BASE_ROLES = ["Sushi", "Front", "Kitchen"];

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

function getDateRange(start, end) {
  const result = [];
  const current = new Date(start);
  const endDate = new Date(end);
  while (current <= endDate) {
    result.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  return result;
}

function getWeekdayKey(date) {
  return ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][date.getDay()];
}

function getWeekdayLabel(date) {
  return DAYS.find((d) => d.key === getWeekdayKey(date))?.label || "";
}

function timeToMinutes(value) {
  if (!value || !value.includes(":")) return 0;
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

function calcHours(start, end) {
  const diff = timeToMinutes(end) - timeToMinutes(start);
  return diff > 0 ? Math.round((diff / 60) * 100) / 100 : 0;
}

function parseNumberOrNull(value) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function createAvailability() {
  const obj = {};
  DAYS.forEach((d) => {
    obj[`${d.key}-Day`] = true;
    obj[`${d.key}-Night`] = true;
  });
  return obj;
}

function createBusinessHours() {
  const obj = {};
  DAYS.forEach((d) => {
    obj[`${d.key}-Day`] = d.key !== "sat";
    obj[`${d.key}-Night`] = true;
  });
  return obj;
}

function createSkillMap() {
  return { Sushi: true, Front: true, Kitchen: true };
}

function createStaff(name = "", type = "casual") {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    type,
    minHours: type === "full_time" ? "40" : "",
    maxHours: "",
    skills: createSkillMap(),
    availability: createAvailability(),
  };
}

const defaultStaff = [
  createStaff("Amy", "full_time"),
  createStaff("Ben", "casual"),
  createStaff("Chris", "casual"),
];

const defaultShiftTemplates = [
  {
    id: "morning-sushi",
    period: "Day",
    role: "Sushi",
    start: "09:30",
    end: "13:30",
    required: 1,
  },
  {
    id: "morning-front",
    period: "Day",
    role: "Front",
    start: "12:00",
    end: "14:00",
    required: 1,
  },
  {
    id: "morning-kitchen",
    period: "Day",
    role: "Kitchen",
    start: "10:30",
    end: "14:30",
    required: 1,
  },
  {
    id: "night-sushi",
    period: "Night",
    role: "Sushi",
    start: "17:00",
    end: "20:30",
    required: 1,
  },
  {
    id: "night-front",
    period: "Night",
    role: "Front",
    start: "17:30",
    end: "19:30",
    required: 1,
  },
  {
    id: "night-kitchen",
    period: "Night",
    role: "Kitchen",
    start: "16:45",
    end: "20:45",
    required: 1,
  },
];

function createInitialStoreData() {
  const today = new Date();
  const end = new Date(today);
  end.setDate(today.getDate() + 6);
  return {
    staffList: defaultStaff,
    shiftTemplates: defaultShiftTemplates,
    startDate: formatDate(today),
    endDate: formatDate(end),
    businessHours: createBusinessHours(),
    result: { rows: [], summary: [] },
  };
}

function loadStores() {
  try {
    const saved = localStorage.getItem("roster_stores_v2");
    const parsed = saved ? JSON.parse(saved) : null;
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch {}
  return [{ id: DEFAULT_STORE_ID, name: "Default Store" }];
}

function sanitizeStoreData(data) {
  const base = createInitialStoreData();
  const next = { ...base, ...(data || {}) };

  const loadedStaff = Array.isArray(next.staffList) ? next.staffList : [];
  const validStaff = loadedStaff.filter((p) => p && typeof p === "object");
  const allNamesBlank =
    validStaff.length > 0 &&
    validStaff.every((p) => !String(p.name || "").trim());
  next.staffList =
    !validStaff.length || allNamesBlank
      ? base.staffList
      : validStaff.map((p, index) => ({
          id: p.id || `staff-${index}-${Date.now()}`,
          name: String(p.name || ""),
          type: p.type === "full_time" ? "full_time" : "casual",
          minHours: p.minHours ?? (p.type === "full_time" ? "40" : ""),
          maxHours: p.maxHours ?? "",
          skills: { ...createSkillMap(), ...(p.skills || {}) },
          availability: { ...createAvailability(), ...(p.availability || {}) },
        }));

  const loadedTemplates = Array.isArray(next.shiftTemplates)
    ? next.shiftTemplates
    : [];
  const validTemplates = loadedTemplates.filter(
    (t) => t && typeof t === "object"
  );
  const allRolesBlank =
    validTemplates.length > 0 &&
    validTemplates.every((t) => !String(t.role || "").trim());
  next.shiftTemplates =
    !validTemplates.length || allRolesBlank
      ? base.shiftTemplates
      : validTemplates.map((t, index) => ({
          id: t.id || `template-${index}-${Date.now()}`,
          period: t.period === "Night" ? "Night" : "Day",
          role: String(t.role || ""),
          start: t.start || (t.period === "Night" ? "17:00" : "09:00"),
          end: t.end || (t.period === "Night" ? "21:00" : "15:00"),
          required: Number(t.required || 1),
        }));

  next.businessHours = {
    ...createBusinessHours(),
    ...(next.businessHours || {}),
  };
  next.result =
    next.result && typeof next.result === "object"
      ? next.result
      : { rows: [], summary: [] };
  return next;
}

function loadStoreData(id) {
  try {
    const saved = localStorage.getItem(`roster_store_data_${id}_v2`);
    if (saved) return sanitizeStoreData(JSON.parse(saved));
  } catch {}
  return createInitialStoreData();
}

function saveStoreData(id, data) {
  localStorage.setItem(`roster_store_data_${id}_v2`, JSON.stringify(data));
}

function buildShiftSlots(templates) {
  const slots = [];
  templates.forEach((t) => {
    const count = Number(t.required || 0);
    for (let i = 0; i < count; i += 1) {
      slots.push({
        ...t,
        slotId: `${t.id}-${i + 1}`,
        hours: calcHours(t.start, t.end),
      });
    }
  });
  return slots;
}

function getRemainingMinHours(person, state) {
  const min = parseNumberOrNull(person.minHours);
  if (min === null) return 0;
  return Math.max(0, min - (state.hours[person.id] || 0));
}

function isEligible(person, slot, state, dateKey) {
  const availabilityKey = `${getWeekdayKey(new Date(dateKey))}-${slot.period}`;
  const nextHours = (state.hours[person.id] || 0) + slot.hours;
  const maxHours = parseNumberOrNull(person.maxHours);
  if (!person.skills?.[slot.role]) return false;
  if (!person.availability?.[availabilityKey]) return false;
  if (maxHours !== null && nextHours > maxHours) return false;
  return true;
}

function scorePerson(
  person,
  slot,
  state,
  dateKey,
  sameDayAssignments,
  periodAssignments
) {
  if (!isEligible(person, slot, state, dateKey)) return -99999;
  const samePeriod = periodAssignments.some((a) => a.personId === person.id);
  if (samePeriod) return -99999;
  const sameDayCount = sameDayAssignments.filter(
    (a) => a.personId === person.id
  ).length;
  const currentHours = state.hours[person.id] || 0;
  let score = 0;
  if (person.type === "full_time")
    score += getRemainingMinHours(person, state) * 50;
  else score -= currentHours * 2;
  if (sameDayCount === 0) score += 20;
  if (sameDayCount === 1) score -= 12;
  return score;
}

function pickBestPerson(
  candidates,
  slot,
  state,
  dateKey,
  sameDayAssignments,
  periodAssignments
) {
  const ranked = candidates
    .map((person) => ({
      person,
      score: scorePerson(
        person,
        slot,
        state,
        dateKey,
        sameDayAssignments,
        periodAssignments
      ),
    }))
    .sort((a, b) => b.score - a.score);
  return ranked[0]?.score > -1000 ? ranked[0].person : null;
}

function applyAssignment(
  person,
  slot,
  state,
  sameDayAssignments,
  periodAssignments
) {
  state.hours[person.id] += slot.hours;
  state.assignmentCount[person.id] += 1;
  sameDayAssignments.push({ personId: person.id, period: slot.period });
  periodAssignments.push({ personId: person.id, period: slot.period });
}

function generateSchedule({
  staffList,
  shiftTemplates,
  dates,
  lockedAssignments = {},
  businessHours,
}) {
  const validDates = dates.filter((d) =>
    DAYS.some((x) => x.key === getWeekdayKey(d))
  );
  const slots = buildShiftSlots(shiftTemplates);
  const state = {
    hours: Object.fromEntries(staffList.map((p) => [p.id, 0])),
    assignmentCount: Object.fromEntries(staffList.map((p) => [p.id, 0])),
  };

  const rows = validDates.map((date) => {
    const dateKey = formatDate(date);
    const weekdayKey = getWeekdayKey(new Date(dateKey));
    const sameDayAssignments = [];
    const assignments = [];

    ["Day", "Night"].forEach((period) => {
      if (!businessHours[`${weekdayKey}-${period}`]) return;
      const periodAssignments = [];
      const periodSlots = slots
        .filter((s) => s.period === period)
        .sort((a, b) => b.hours - a.hours);

      periodSlots.forEach((slot) => {
        const lockKey = `${dateKey}__${slot.slotId}`;
        const locked = lockedAssignments[lockKey];
        if (locked) {
          const person =
            staffList.find((p) => p.id === locked.personId) || null;
          if (person) {
            applyAssignment(
              person,
              {
                ...slot,
                start: locked.start ?? slot.start,
                end: locked.end ?? slot.end,
                hours: calcHours(
                  locked.start ?? slot.start,
                  locked.end ?? slot.end
                ),
              },
              state,
              sameDayAssignments,
              periodAssignments
            );
          }
          assignments.push({
            ...slot,
            start: locked.start ?? slot.start,
            end: locked.end ?? slot.end,
            personId: person?.id || null,
            personName: person?.name || "Unassigned",
            manual: true,
          });
          return;
        }

        const fullTimeCandidates = staffList.filter(
          (p) => p.type === "full_time" && getRemainingMinHours(p, state) > 0
        );
        let chosen = pickBestPerson(
          fullTimeCandidates,
          slot,
          state,
          dateKey,
          sameDayAssignments,
          periodAssignments
        );
        if (!chosen) {
          const eligible = staffList.filter((p) =>
            isEligible(p, slot, state, dateKey)
          );
          chosen = pickBestPerson(
            eligible,
            slot,
            state,
            dateKey,
            sameDayAssignments,
            periodAssignments
          );
        }

        if (!chosen) {
          assignments.push({
            ...slot,
            personId: null,
            personName: "Unassigned",
            manual: false,
          });
          return;
        }

        applyAssignment(
          chosen,
          slot,
          state,
          sameDayAssignments,
          periodAssignments
        );
        assignments.push({
          ...slot,
          personId: chosen.id,
          personName: chosen.name,
          manual: false,
        });
      });
    });

    return { date: dateKey, weekday: getWeekdayLabel(date), assignments };
  });

  const summary = staffList.map((p) => ({
    id: p.id,
    name: p.name,
    type: p.type,
    minHours: parseNumberOrNull(p.minHours),
    maxHours: parseNumberOrNull(p.maxHours),
    totalHours: Math.round((state.hours[p.id] || 0) * 100) / 100,
    totalShifts: state.assignmentCount[p.id] || 0,
  }));

  return {
    rows,
    summary,
    unmetFullTime: summary.filter(
      (p) =>
        p.type === "full_time" &&
        p.minHours !== null &&
        p.totalHours < p.minHours
    ),
  };
}

function recalculateSummary(rows, staffList) {
  const hours = Object.fromEntries(staffList.map((p) => [p.id, 0]));
  const shifts = Object.fromEntries(staffList.map((p) => [p.id, 0]));
  rows.forEach((row) => {
    row.assignments.forEach((a) => {
      if (!a.personId) return;
      hours[a.personId] += calcHours(a.start, a.end);
      shifts[a.personId] += 1;
    });
  });
  return staffList.map((p) => ({
    id: p.id,
    name: p.name,
    type: p.type,
    minHours: parseNumberOrNull(p.minHours),
    maxHours: parseNumberOrNull(p.maxHours),
    totalHours: Math.round((hours[p.id] || 0) * 100) / 100,
    totalShifts: shifts[p.id] || 0,
  }));
}

function getWeeklyColumns(rows) {
  const unique = [];
  rows.forEach((row) => {
    if (!unique.find((x) => x.date === row.date))
      unique.push({ date: row.date, weekday: row.weekday });
  });
  const order = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return unique.sort((a, b) => order[a.weekday] - order[b.weekday]);
}

function getWeeklyMatrix(rows, shiftTemplates) {
  const columns = getWeeklyColumns(rows);
  const templateRows = shiftTemplates.map((t) => ({
    key: `${t.period}__${t.role}`,
    period: t.period,
    role: t.role,
    label: `${t.period} ${t.role}`,
  }));
  const rowKeys = [];
  templateRows.forEach((r) => {
    if (!rowKeys.find((x) => x.key === r.key)) rowKeys.push(r);
  });
  const matrix = rowKeys.map((rk) => ({
    ...rk,
    cells: columns.map((col) => {
      const day = rows.find((r) => r.date === col.date);
      if (!day) return [];
      return day.assignments.filter(
        (a) => a.period === rk.period && a.role === rk.role
      );
    }),
  }));
  return { columns, matrix };
}

function getUnassignedReason({
  assignment,
  date,
  staffList,
  stateLike,
  businessHours,
}) {
  const weekdayKey = getWeekdayKey(new Date(date));
  const key = `${weekdayKey}-${assignment.period}`;
  if (!businessHours[key]) return "This period is closed.";
  const skilled = staffList.filter((p) => !!p.skills?.[assignment.role]);
  if (!skilled.length) return "No one is trained for this role.";
  const available = skilled.filter((p) => !!p.availability?.[key]);
  if (!available.length)
    return "Everyone trained for this role is unavailable on this day.";
  const withinMax = available.filter((p) => {
    const max = parseNumberOrNull(p.maxHours);
    const next =
      (stateLike?.hours?.[p.id] || 0) +
      calcHours(assignment.start || "00:00", assignment.end || "00:00");
    return max === null || next <= max;
  });
  if (!withinMax.length)
    return "Everyone qualified for this role is already above max hours.";
  return "No eligible staff member is currently available for this slot.";
}

function formatPrintCell(assignments) {
  if (!assignments.length) return "Unassigned";
  return assignments.map((a) => a.personName || "Unassigned").join(" / ");
}

function buildLockedAssignments(rows) {
  const locked = {};
  rows.forEach((row) => {
    row.assignments.forEach((a) => {
      if (!a.manual) return;
      locked[`${row.date}__${a.slotId}`] = {
        personId: a.personId || null,
        start: a.start,
        end: a.end,
      };
    });
  });
  return locked;
}

export default function AutoRosterGenerator() {
  const [stores, setStores] = useState(() => loadStores());
  const [currentStoreId, setCurrentStoreId] = useState(
    () => localStorage.getItem("roster_current_store_v2") || DEFAULT_STORE_ID
  );
  const [projectState, setProjectState] = useState(() =>
    loadStoreData(currentStoreId)
  );
  const [newStoreName, setNewStoreName] = useState("");
  const [error, setError] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState("all");
  const [printTitle, setPrintTitle] = useState("Restaurant Roster");
  const [printSubtitle, setPrintSubtitle] = useState("");
  const [printWeekLabel, setPrintWeekLabel] = useState("");
  const [printPreparedBy, setPrintPreparedBy] = useState("");

  const {
    staffList,
    shiftTemplates,
    startDate,
    endDate,
    result,
    businessHours,
  } = projectState;

  useEffect(() => {
    localStorage.setItem("roster_stores_v2", JSON.stringify(stores));
  }, [stores]);

  useEffect(() => {
    localStorage.setItem("roster_current_store_v2", currentStoreId);
    setProjectState(loadStoreData(currentStoreId));
    setError("");
  }, [currentStoreId]);

  useEffect(() => {
    saveStoreData(currentStoreId, projectState);
  }, [currentStoreId, projectState]);

  const patchProject = (patch) =>
    setProjectState((prev) => ({ ...prev, ...patch }));

  const dates = useMemo(() => {
    if (!startDate || !endDate || new Date(startDate) > new Date(endDate))
      return [];
    return getDateRange(startDate, endDate);
  }, [startDate, endDate]);

  const visibleDates = useMemo(
    () => dates.filter((d) => DAYS.some((x) => x.key === getWeekdayKey(d))),
    [dates]
  );
  const roleOptions = useMemo(
    () => [
      ...new Set([
        ...BASE_ROLES,
        ...shiftTemplates.map((x) => x.role).filter(Boolean),
      ]),
    ],
    [shiftTemplates]
  );
  const weeklyView = useMemo(
    () =>
      result.rows.length
        ? getWeeklyMatrix(result.rows, shiftTemplates)
        : { columns: [], matrix: [] },
    [result.rows, shiftTemplates]
  );

  const resultStateLike = useMemo(() => {
    const hours = Object.fromEntries(staffList.map((p) => [p.id, 0]));
    result.rows.forEach((row) => {
      row.assignments.forEach((a) => {
        if (!a.personId) return;
        hours[a.personId] += calcHours(a.start, a.end);
      });
    });
    return { hours };
  }, [result.rows, staffList]);

  const personalSchedules = useMemo(() => {
    const map = Object.fromEntries(staffList.map((p) => [p.id, []]));
    result.rows.forEach((day) => {
      day.assignments.forEach((a) => {
        if (!a.personId) return;
        map[a.personId].push({
          date: day.date,
          weekday: day.weekday,
          period: a.period,
          role: a.role,
          start: a.start,
          end: a.end,
          hours: calcHours(a.start, a.end),
        });
      });
    });
    return map;
  }, [result.rows, staffList]);

  const addStore = () => {
    const name = newStoreName.trim();
    if (!name) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setStores((prev) => [...prev, { id, name }]);
    saveStoreData(id, createInitialStoreData());
    setCurrentStoreId(id);
    setNewStoreName("");
  };

  const deleteCurrentStore = () => {
    if (stores.length <= 1) return;
    const next = stores.filter((p) => p.id !== currentStoreId);
    setStores(next);
    localStorage.removeItem(`roster_store_data_${currentStoreId}_v2`);
    setCurrentStoreId(next[0].id);
  };

  const resetCurrentStoreToDefaults = () => {
    const fresh = createInitialStoreData();
    patchProject(fresh);
    setError("");
    setExportMessage(
      "This store has been reset to the default staff and shift settings."
    );
  };

  const addStaff = () => {
    patchProject({
      staffList: [
        ...staffList,
        {
          ...createStaff("", "casual"),
          skills: Object.fromEntries(roleOptions.map((r) => [r, true])),
        },
      ],
    });
  };

  const removeStaff = (id) =>
    patchProject({ staffList: staffList.filter((p) => p.id !== id) });

  const updateStaff = (id, field, value) => {
    patchProject({
      staffList: staffList.map((p) => {
        if (p.id !== id) return p;
        const next = { ...p, [field]: value };
        if (field === "type" && value === "full_time" && p.minHours === "")
          next.minHours = "40";
        return next;
      }),
    });
  };

  const toggleAvailability = (staffId, key) => {
    patchProject({
      staffList: staffList.map((p) =>
        p.id !== staffId
          ? p
          : {
              ...p,
              availability: { ...p.availability, [key]: !p.availability[key] },
            }
      ),
    });
  };

  const toggleSkill = (staffId, role) => {
    patchProject({
      staffList: staffList.map((p) =>
        p.id !== staffId
          ? p
          : { ...p, skills: { ...p.skills, [role]: !p.skills[role] } }
      ),
    });
  };

  const toggleBusinessHours = (key) =>
    patchProject({
      businessHours: { ...businessHours, [key]: !businessHours[key] },
    });

  const addTemplate = (period) => {
    patchProject({
      shiftTemplates: [
        ...shiftTemplates,
        {
          id: `${period}-${Date.now()}`,
          period,
          role: "",
          start: period === "Day" ? "09:00" : "17:00",
          end: period === "Day" ? "15:00" : "21:00",
          required: 1,
        },
      ],
    });
  };

  const updateTemplate = (id, field, value) => {
    patchProject({
      shiftTemplates: shiftTemplates.map((t) =>
        t.id === id ? { ...t, [field]: value } : t
      ),
    });
  };

  const removeTemplate = (id) =>
    patchProject({ shiftTemplates: shiftTemplates.filter((t) => t.id !== id) });

  const validate = () => {
    if (!staffList.length) return "Please create staff records first.";
    if (staffList.some((p) => !p.name.trim()))
      return "Each staff member needs a name.";
    if (!shiftTemplates.length) return "Please create at least one shift role.";
    if (shiftTemplates.some((t) => !t.role.trim()))
      return "Every shift entry needs a role name.";
    if (!visibleDates.length)
      return "There are no schedulable Monday-Saturday dates in this date range.";
    if (staffList.some((p) => !Object.values(p.skills).some(Boolean)))
      return "Each staff member must have at least one enabled role.";
    return "";
  };

  const handleGenerate = () => {
    const v = validate();
    if (v) return setError(v);
    const generated = generateSchedule({
      staffList: JSON.parse(JSON.stringify(staffList)),
      shiftTemplates: JSON.parse(JSON.stringify(shiftTemplates)),
      dates: visibleDates,
      lockedAssignments: {},
      businessHours,
    });
    patchProject({ result: generated });
    setError(
      generated.unmetFullTime?.length
        ? `Unable to meet minimum full-time hours: ${generated.unmetFullTime
            .map((p) => `${p.name} ${p.totalHours}/${p.minHours}`)
            .join("; ")}`
        : ""
    );
  };

  const handleRebalance = () => {
    const v = validate();
    if (v) return setError(v);
    const regenerated = generateSchedule({
      staffList: JSON.parse(JSON.stringify(staffList)),
      shiftTemplates: JSON.parse(JSON.stringify(shiftTemplates)),
      dates: visibleDates,
      lockedAssignments: buildLockedAssignments(result.rows || []),
      businessHours,
    });
    patchProject({ result: regenerated });
    setError(
      regenerated.unmetFullTime?.length
        ? `Unable to meet minimum full-time hours: ${regenerated.unmetFullTime
            .map((p) => `${p.name} ${p.totalHours}/${p.minHours}`)
            .join("; ")}`
        : ""
    );
  };

  const handleReset = () => {
    patchProject({ result: { rows: [], summary: [] } });
    setError("");
  };

  const updateResultAssignment = (date, slotId, updates) => {
    const nextRows = result.rows.map((row) =>
      row.date !== date
        ? row
        : {
            ...row,
            assignments: row.assignments.map((a) =>
              a.slotId === slotId ? { ...a, ...updates, manual: true } : a
            ),
          }
    );
    patchProject({
      result: {
        rows: nextRows,
        summary: recalculateSummary(nextRows, staffList),
      },
    });
  };

  const handleManualAssign = (date, slotId, personId) => {
    const person = staffList.find((p) => p.id === personId);
    updateResultAssignment(date, slotId, {
      personId: person?.id || null,
      personName: person?.name || "Unassigned",
    });
  };

  const handleManualTimeChange = (date, slotId, field, value) =>
    updateResultAssignment(date, slotId, { [field]: value });

  const getAssignablePeople = (assignment, date) => {
    const key = `${getWeekdayKey(new Date(date))}-${assignment.period}`;
    return staffList.filter(
      (p) => p.skills?.[assignment.role] && p.availability?.[key]
    );
  };

  const exportCSV = () => {
    try {
      if (!result.rows.length)
        return setExportMessage("There is no roster to export yet.");
      const headers = [
        "Date",
        "Day",
        "Shift",
        "Role",
        "Staff",
        "Start Time",
        "End Time",
        "Hours",
      ];
      const rows = [];
      result.rows.forEach((day) => {
        day.assignments.forEach((a) => {
          rows.push([
            day.date,
            day.weekday,
            a.period,
            a.role,
            a.personName || "Unassigned",
            a.start || "",
            a.end || "",
            calcHours(a.start || "", a.end || ""),
          ]);
        });
      });
      const csv = [headers, ...rows]
        .map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
        )
        .join(String.fromCharCode(10));
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `roster_${startDate || "export"}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setExportMessage("CSV download started.");
    } catch (e) {
      console.error(e);
      setExportMessage("CSV export failed.");
    }
  };

  const exportPersonalCSV = () => {
    if (selectedStaffId === "all") return;
    const person = staffList.find((p) => p.id === selectedStaffId);
    const rows = personalSchedules[selectedStaffId] || [];
    if (!person || !rows.length) return;
    const headers = ["Date", "Day", "Shift", "Role", "Start", "End", "Hours"];
    const csv = [
      headers,
      ...rows.map((r) => [
        r.date,
        r.weekday,
        r.period,
        r.role,
        r.start,
        r.end,
        r.hours,
      ]),
    ]
      .map((r) => r.join(","))
      .join(String.fromCharCode(10));
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${person.name}-schedule.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPrint = () => window.print();

  return (
    <>
      <AppStyles />
      <div className="page">
        <div className="container">
          <Card className="no-print">
            <CardHeader>Restaurant Auto Roster System</CardHeader>
            <CardContent>
              <div className="grid grid-3">
                <div className="field">
                  <Label>Store</Label>
                  <div className="row">
                    <select
                      value={currentStoreId}
                      onChange={(e) => setCurrentStoreId(e.target.value)}
                    >
                      {stores.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="outline"
                      onClick={deleteCurrentStore}
                      disabled={stores.length <= 1}
                    >
                      Delete
                    </Button>
                  </div>
                  <div className="row">
                    <Input
                      value={newStoreName}
                      placeholder="New store name"
                      onChange={(e) => setNewStoreName(e.target.value)}
                    />
                    <Button onClick={addStore}>Add</Button>
                  </div>
                </div>
                <div className="field">
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) =>
                      patchProject({ startDate: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => patchProject({ endDate: e.target.value })}
                  />
                </div>
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <Button onClick={handleGenerate}>Generate Roster</Button>
                <Button
                  variant="secondary"
                  onClick={handleRebalance}
                  disabled={!result.rows.length}
                >
                  Refresh Roster
                </Button>
                <Button variant="outline" onClick={handleReset}>
                  Clear Result
                </Button>
                <Button variant="outline" onClick={resetCurrentStoreToDefaults}>
                  Reset to Defaults
                </Button>
                <Button variant="outline" onClick={exportCSV}>
                  Export CSV
                </Button>
                <Button variant="outline" onClick={exportPrint}>
                  Print / PDF
                </Button>
              </div>
            </CardContent>
          </Card>

          {error && <div className="error no-print">{error}</div>}
          {exportMessage && (
            <div className="info no-print">{exportMessage}</div>
          )}

          <div className="grid grid-2 no-print">
            <Card>
              <CardHeader>Staff Settings</CardHeader>
              <CardContent>
                <div className="grid">
                  {staffList.map((person, index) => (
                    <div key={person.id} className="staff-card">
                      <div className="grid grid-4">
                        <div className="field">
                          <Label>Staff Name</Label>
                          <Input
                            value={person.name}
                            onChange={(e) =>
                              updateStaff(person.id, "name", e.target.value)
                            }
                          />
                        </div>
                        <div className="field">
                          <Label>Type</Label>
                          <select
                            value={person.type}
                            onChange={(e) =>
                              updateStaff(person.id, "type", e.target.value)
                            }
                          >
                            <option value="full_time">Full-time</option>
                            <option value="casual">Casual</option>
                          </select>
                        </div>
                        <div className="field">
                          <Label>Min Hours</Label>
                          <Input
                            type="number"
                            value={person.minHours}
                            onChange={(e) =>
                              updateStaff(person.id, "minHours", e.target.value)
                            }
                          />
                        </div>
                        <div className="field">
                          <Label>Max Hours</Label>
                          <Input
                            type="number"
                            value={person.maxHours}
                            onChange={(e) =>
                              updateStaff(person.id, "maxHours", e.target.value)
                            }
                          />
                        </div>
                      </div>
                      <div>
                        <div className="small">Skills</div>
                        <div className="row">
                          {roleOptions.map((role) => (
                            <label key={role}>
                              <input
                                type="checkbox"
                                checked={!!person.skills?.[role]}
                                onChange={() => toggleSkill(person.id, role)}
                              />{" "}
                              {role}
                            </label>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="small">Availability</div>
                        <table>
                          <thead>
                            <tr>
                              <th>Period</th>
                              {DAYS.map((d) => (
                                <th key={d.key}>{d.label}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {["Day", "Night"].map((period) => (
                              <tr key={period}>
                                <td>{period}</td>
                                {DAYS.map((d) => {
                                  const key = `${d.key}-${period}`;
                                  return (
                                    <td key={key}>
                                      <button
                                        className="btn"
                                        style={
                                          person.availability[key]
                                            ? {
                                                background: "#e2e8f0",
                                                color: "#0f172a",
                                              }
                                            : {
                                                background: "#ef4444",
                                                color: "white",
                                              }
                                        }
                                        onClick={() =>
                                          toggleAvailability(person.id, key)
                                        }
                                      >
                                        {person.availability[key]
                                          ? "Open"
                                          : "Closed"}
                                      </button>
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="small">
                        Staff #{index + 1}{" "}
                        <button onClick={() => removeStaff(person.id)}>
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                  <Button variant="outline" onClick={addStaff}>
                    Add Staff
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>Shift and Role Settings</CardHeader>
              <CardContent>
                <div className="grid">
                  <div>
                    <div className="small" style={{ marginBottom: 8 }}>
                      Business Hours Controls
                    </div>
                    <table>
                      <thead>
                        <tr>
                          <th>Period</th>
                          {DAYS.map((d) => (
                            <th key={d.key}>{d.label}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {["Day", "Night"].map((period) => (
                          <tr key={period}>
                            <td>{period}</td>
                            {DAYS.map((d) => {
                              const key = `${d.key}-${period}`;
                              return (
                                <td key={key}>
                                  <button
                                    className="btn"
                                    style={
                                      businessHours[key]
                                        ? {
                                            background: "#e2e8f0",
                                            color: "#0f172a",
                                          }
                                        : {
                                            background: "#ef4444",
                                            color: "white",
                                          }
                                    }
                                    onClick={() => toggleBusinessHours(key)}
                                  >
                                    {businessHours[key] ? "Open" : "Closed"}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {shiftTemplates.map((t) => (
                    <div key={t.id} className="template-card">
                      <div className="grid grid-4">
                        <div className="field">
                          <Label>Shift</Label>
                          <select
                            value={t.period}
                            onChange={(e) =>
                              updateTemplate(t.id, "period", e.target.value)
                            }
                          >
                            <option value="Day">Day</option>
                            <option value="Night">Night</option>
                          </select>
                        </div>
                        <div className="field">
                          <Label>Role</Label>
                          <Input
                            value={t.role}
                            onChange={(e) =>
                              updateTemplate(t.id, "role", e.target.value)
                            }
                          />
                        </div>
                        <div className="field">
                          <Label>Start</Label>
                          <Input
                            type="time"
                            value={t.start}
                            onChange={(e) =>
                              updateTemplate(t.id, "start", e.target.value)
                            }
                          />
                        </div>
                        <div className="field">
                          <Label>End</Label>
                          <Input
                            type="time"
                            value={t.end}
                            onChange={(e) =>
                              updateTemplate(t.id, "end", e.target.value)
                            }
                          />
                        </div>
                      </div>
                      <div className="row">
                        <div className="field">
                          <Label>Required Staff</Label>
                          <Input
                            type="number"
                            min="1"
                            value={t.required}
                            onChange={(e) =>
                              updateTemplate(
                                t.id,
                                "required",
                                Number(e.target.value || 1)
                              )
                            }
                          />
                        </div>
                        <div className="small">
                          Hours: {calcHours(t.start, t.end)}
                        </div>
                        <Button
                          variant="outline"
                          onClick={() => removeTemplate(t.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                  <div className="row">
                    <Button
                      variant="outline"
                      onClick={() => addTemplate("Day")}
                    >
                      Add Day Shift
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => addTemplate("Night")}
                    >
                      Add Night Shift
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="no-print">
            <CardHeader>Roster Summary</CardHeader>
            <CardContent>
              {result.summary.length === 0 ? (
                <div className="small">No roster has been generated yet.</div>
              ) : (
                <div className="summary-grid">
                  {result.summary.map((p) => (
                    <div key={p.id} className="summary-card">
                      <div
                        className="row"
                        style={{ justifyContent: "space-between" }}
                      >
                        <strong>{p.name}</strong>
                        <span className="pill">
                          {p.type === "full_time" ? "FT" : "Casual"}
                        </span>
                      </div>
                      <div className="small">Total Hours: {p.totalHours}</div>
                      <div className="small">Total Shifts: {p.totalShifts}</div>
                      <div className="small">
                        Min Hours: {p.minHours ?? "No limit"}
                      </div>
                      <div className="small">
                        Max Hours: {p.maxHours ?? "No limit"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="print-area">
            <Card>
              <CardHeader>Roster Result (Manual Override)</CardHeader>
              <CardContent>
                <div className="no-print row" style={{ marginBottom: 12 }}>
                  <Input
                    placeholder="Print title"
                    value={printTitle}
                    onChange={(e) => setPrintTitle(e.target.value)}
                  />
                  <Input
                    placeholder="Subtitle"
                    value={printSubtitle}
                    onChange={(e) => setPrintSubtitle(e.target.value)}
                  />
                  <Input
                    placeholder="Week label"
                    value={printWeekLabel}
                    onChange={(e) => setPrintWeekLabel(e.target.value)}
                  />
                  <Input
                    placeholder="Prepared by"
                    value={printPreparedBy}
                    onChange={(e) => setPrintPreparedBy(e.target.value)}
                  />
                </div>

                <div className="print-only" style={{ display: "none" }}>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>
                    {printTitle}
                  </div>
                  <div className="small">
                    {printSubtitle || `Date Range: ${startDate} to ${endDate}`}
                  </div>
                  <div className="small">
                    {printWeekLabel || "Week label not set"}
                    {printPreparedBy
                      ? ` | Prepared by: ${printPreparedBy}`
                      : ""}{" "}
                    | Print Date: {new Date().toLocaleDateString("en-AU")}
                  </div>
                  {weeklyView.matrix.length > 0 ? (
                    <table className="print-table" style={{ marginTop: 8 }}>
                      <thead>
                        <tr>
                          <th>Shift / Role</th>
                          <th>Time</th>
                          {weeklyView.columns.map((col) => (
                            <th key={col.date}>
                              {col.weekday}
                              <div>{col.date}</div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {weeklyView.matrix.map((row) => {
                          const template = shiftTemplates.find(
                            (t) =>
                              t.period === row.period && t.role === row.role
                          );
                          return (
                            <tr key={row.key}>
                              <td>{row.label}</td>
                              <td>
                                {template
                                  ? `${template.start}-${template.end}`
                                  : "-"}
                              </td>
                              {row.cells.map((cells, idx) => (
                                <td key={`${row.key}-${idx}`}>
                                  {formatPrintCell(cells)}
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <div className="small" style={{ marginTop: 8 }}>
                      There is no roster result to print yet.
                    </div>
                  )}
                </div>

                {weeklyView.matrix.length === 0 ? (
                  <div className="small">
                    Set up staff, skills, availability, and shift times first,
                    then click Generate Roster.
                  </div>
                ) : null}

                {weeklyView.matrix.length > 0 && (
                  <div
                    className="week-table no-print"
                    style={{ overflowX: "auto" }}
                  >
                    <table>
                      <thead>
                        <tr>
                          <th>Shift / Role</th>
                          {weeklyView.columns.map((col) => (
                            <th key={col.date}>
                              {col.weekday}
                              <div className="small">{col.date}</div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {weeklyView.matrix.map((row) => (
                          <tr key={row.key}>
                            <td>{row.label}</td>
                            {row.cells.map((cellAssignments, index) => (
                              <td key={`${row.key}-${index}`}>
                                {!cellAssignments.length ? (
                                  <div className="unassigned">
                                    Unassigned
                                    <div className="small">
                                      {getUnassignedReason({
                                        assignment: {
                                          ...row,
                                          start: "00:00",
                                          end: "00:00",
                                        },
                                        date: weeklyView.columns[index].date,
                                        staffList,
                                        stateLike: resultStateLike,
                                        businessHours,
                                      })}
                                    </div>
                                  </div>
                                ) : (
                                  cellAssignments.map((a) => (
                                    <div
                                      key={a.slotId}
                                      className="template-card"
                                    >
                                      <select
                                        value={a.personId || "unassigned"}
                                        onChange={(e) =>
                                          handleManualAssign(
                                            weeklyView.columns[index].date,
                                            a.slotId,
                                            e.target.value === "unassigned"
                                              ? null
                                              : e.target.value
                                          )
                                        }
                                      >
                                        <option value="unassigned">
                                          Unassigned
                                        </option>
                                        {getAssignablePeople(
                                          a,
                                          weeklyView.columns[index].date
                                        ).map((p) => (
                                          <option key={p.id} value={p.id}>
                                            {p.name}
                                          </option>
                                        ))}
                                      </select>
                                      <Input
                                        type="time"
                                        value={a.start}
                                        onChange={(e) =>
                                          handleManualTimeChange(
                                            weeklyView.columns[index].date,
                                            a.slotId,
                                            "start",
                                            e.target.value
                                          )
                                        }
                                      />
                                      <Input
                                        type="time"
                                        value={a.end}
                                        onChange={(e) =>
                                          handleManualTimeChange(
                                            weeklyView.columns[index].date,
                                            a.slotId,
                                            "end",
                                            e.target.value
                                          )
                                        }
                                      />
                                      <div className="small">
                                        {a.start} - {a.end} ·{" "}
                                        {calcHours(a.start, a.end)} hours
                                      </div>
                                    </div>
                                  ))
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="no-print">
            <CardHeader>Individual Staff Schedule</CardHeader>
            <CardContent>
              <div className="row" style={{ marginBottom: 12 }}>
                <div className="field">
                  <Label>Select Staff</Label>
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                  >
                    <option value="all">Select a staff member</option>
                    {staffList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  variant="outline"
                  onClick={exportPersonalCSV}
                  disabled={selectedStaffId === "all"}
                >
                  Export Personal CSV
                </Button>
              </div>
              {selectedStaffId === "all" ? (
                <div className="small">
                  Select a staff member to view their schedule for this week.
                </div>
              ) : personalSchedules[selectedStaffId]?.length ? (
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Day</th>
                      <th>Shift</th>
                      <th>Role</th>
                      <th>Time</th>
                      <th>Hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {personalSchedules[selectedStaffId].map((item, idx) => (
                      <tr key={`${item.date}-${idx}`}>
                        <td>{item.date}</td>
                        <td>{item.weekday}</td>
                        <td>{item.period}</td>
                        <td>{item.role}</td>
                        <td>
                          {item.start} - {item.end}
                        </td>
                        <td>{item.hours}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="small">
                  This staff member is not assigned to any shifts right now.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
