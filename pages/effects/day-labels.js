const dayPattern = /\bdays?\s+(\d{1,3})(?:\s*[-–—‑]\s*(?:day\s*)?(\d{1,3}))?\b/i;

export function dayLabel(text) {
  const match = text.match(dayPattern);
  if (!match) return null;
  const start = Number(match[1]);
  const end = Number(match[2] || start);
  if (!start || start > end) return null;
  return {start, end, label: start === end ? `Day ${start}` : `Days ${start}–${end}`};
}

export function cruiseDays(text) {
  const intro = [];
  const days = [];
  for (const sentence of text.trim().split(/(?<=[.!?])\s+|\n+/)) {
    const match = sentence.match(dayPattern);
    if (!match) {
      if (days.length) days.at(-1).text += ' ' + sentence;
      else intro.push(sentence);
      continue;
    }
    const after = sentence.slice(match.index + match[0].length);
    const startsDay = match.index === 0;
    const endsDay = /\bon\s+$/i.test(sentence.slice(0, match.index)) && /^[.!?]?$/.test(after);
    const day = dayLabel(sentence);
    if ((!startsDay && !endsDay) || dayPattern.test(after) || !day ||
        day.start !== (days.at(-1)?.end || 0) + 1) return null;
    days.push({...day, text: sentence});
  }
  return days.length > 1 ? {intro: intro.join(' '), days} : null;
}
