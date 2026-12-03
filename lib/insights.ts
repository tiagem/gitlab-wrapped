import type { Wrapped } from "./types";

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const numberFormat = new Intl.NumberFormat("en-US");

export function fmt(value: number) {
  return numberFormat.format(Math.round(value));
}

export function argmax(values: number[]) {
  return values.reduce((best, value, index) => (value > values[best] ? index : best), 0);
}

export function shortDate(date: string | null) {
  if (!date) return "";
  const [, month, day] = date.split("-").map(Number);
  return `${MONTHS_SHORT[month - 1]} ${day}`;
}

export function hourLabel(hour: number) {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function duration(hours: number) {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 48) return `${hours < 10 ? hours.toFixed(1).replace(/\.0$/, "") : Math.round(hours)} h`;
  return `${Math.round(hours / 24)} days`;
}

export function insights(data: Wrapped) {
  const bestMonth = argmax(data.months);
  const bestWeekday = argmax(data.weekdays);
  const peakHour = argmax(data.hours);
  const t = data.totals;
  const reviewWork = t.mrsApproved + t.comments + (data.reviewedMrs ?? 0);
  const fixes = data.commitTypes.find((c) => c.type === "fix")?.count ?? 0;
  const typed = data.commitTypes.reduce((sum, c) => sum + c.count, 0);

  let clock: { name: string; line: string };
  if (data.lateNightShare >= 0.18) clock = { name: "Night Owl", line: "Your best ideas show up after dark." };
  else if (peakHour < 10) clock = { name: "Early Bird", line: "First coffee, first push." };
  else if (data.weekendShare >= 0.22) clock = { name: "Weekend Warrior", line: "Saturdays are just quieter Mondays." };
  else if (peakHour >= 17) clock = { name: "Golden Hour", line: "You hit your stride when everyone else logs off." };
  else clock = { name: "Daylight", line: "Steady hours, steady output." };

  let role: { name: string; line: string };
  if (reviewWork > t.commits * 0.7 && reviewWork >= 30) role = { name: "Reviewer", line: "The team ships faster because you read their code." };
  else if (typed >= 20 && fixes / typed >= 0.35) role = { name: "Firefighter", line: "Something broke. You were already on it." };
  else if (t.mrsMerged >= 40) role = { name: "Shipper", line: "Merge, deploy, repeat." };
  else if (t.branchesCreated >= 50) role = { name: "Branch Gardener", line: "So many branches. Most of them even got merged." };
  else if (t.issuesOpened + t.issuesClosed >= 40) role = { name: "Triager", line: "Issues come in, you sort them out." };
  else role = { name: "Builder", line: "Heads down, commits up." };

  const levels = [
    { min: 0, name: "Warming up" },
    { min: 100, name: "Regular" },
    { min: 400, name: "Core" },
    { min: 1000, name: "Powerhouse" },
    { min: 2000, name: "Legend" },
  ];
  const level = levels.filter((l) => t.contributions >= l.min).pop()!;

  return { bestMonth, bestWeekday, peakHour, clock, role, level, reviewWork };
}
