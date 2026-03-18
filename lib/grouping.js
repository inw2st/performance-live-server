const PERIOD_TIMES = {
  1: { start: "09:10", end: "10:00" },
  2: { start: "10:10", end: "11:00" },
  3: { start: "11:10", end: "12:00" },
  4: { start: "12:10", end: "13:00" },
  5: { start: "14:00", end: "14:50" },
  6: { start: "15:00", end: "15:50" },
  7: { start: "16:00", end: "16:50" }
};

function parseDateTime(dateYmd, hhmm, timezoneOffsetMinutes) {
  const year = dateYmd.slice(0, 4);
  const month = dateYmd.slice(4, 6);
  const day = dateYmd.slice(6, 8);
  const [hour, minute] = hhmm.split(":");
  const abs = Math.abs(timezoneOffsetMinutes);
  const offset = `${timezoneOffsetMinutes >= 0 ? "+" : "-"}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
  return new Date(`${year}-${month}-${day}T${hour}:${minute}:00${offset}`);
}

function formatDateText(date) {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "numeric",
    day: "numeric",
    weekday: "short"
  }).format(date);
}

function buildCandidate(reminder, timezoneOffsetMinutes) {
  const periodInfo = PERIOD_TIMES[Number(reminder.period)];
  if (!periodInfo) {
    return null;
  }

  const startDate = parseDateTime(reminder.dateYmd, periodInfo.start, timezoneOffsetMinutes);
  const endDate = parseDateTime(reminder.dateYmd, periodInfo.end, timezoneOffsetMinutes);

  return {
    id: reminder.id,
    subject: reminder.subject || "빈 시간표",
    comment: reminder.comment,
    dateYmd: reminder.dateYmd,
    dateText: reminder.dateText || formatDateText(startDate),
    period: Number(reminder.period),
    periodText: `${Number(reminder.period)}교시`,
    timeText: `${periodInfo.start}-${periodInfo.end}`,
    startDate,
    endDate,
    eligibleAt: new Date(startDate.getTime() - 8 * 60 * 60 * 1000)
  };
}

function finalizeGroup(items, startTime) {
  const sorted = [...items].sort((a, b) => a.startDate - b.startDate);
  const endTime = sorted.reduce((latest, item) => (item.endDate > latest ? item.endDate : latest), sorted[0].endDate);
  return {
    id: sorted.map((item) => item.id).join("::"),
    startTime,
    endTime,
    items: sorted
  };
}

function buildGroups(reminders, timezoneOffsetMinutes, now = new Date()) {
  const candidates = reminders
    .map((reminder) => buildCandidate(reminder, timezoneOffsetMinutes))
    .filter(Boolean)
    .filter((candidate) => candidate.endDate > now)
    .sort((a, b) => a.startDate - b.startDate);

  const groups = [];
  let active = [];
  let intersectionStart = null;
  let intersectionEnd = null;

  for (const candidate of candidates) {
    if (active.length === 0) {
      active = [candidate];
      intersectionStart = candidate.eligibleAt;
      intersectionEnd = candidate.startDate;
      continue;
    }

    const nextStart = new Date(Math.max(intersectionStart.getTime(), candidate.eligibleAt.getTime()));
    const nextEnd = new Date(Math.min(intersectionEnd.getTime(), candidate.startDate.getTime()));

    if (nextStart <= nextEnd) {
      active.push(candidate);
      intersectionStart = nextStart;
      intersectionEnd = nextEnd;
    } else {
      groups.push(finalizeGroup(active, intersectionStart));
      active = [candidate];
      intersectionStart = candidate.eligibleAt;
      intersectionEnd = candidate.startDate;
    }
  }

  if (active.length > 0) {
    groups.push(finalizeGroup(active, intersectionStart));
  }

  return groups;
}

function currentGroup(groups, now = new Date()) {
  return groups.find((group) => group.startTime <= now && group.endTime > now) || null;
}

module.exports = {
  buildGroups,
  currentGroup
};
