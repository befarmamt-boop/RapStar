// The Gregorian calendar the career lives on. Day 1 of a career is 1 January
// 2025, and every day after follows the real calendar: the length of each
// month and the leap years come from the date itself, so a career that runs
// past February 2028 meets its 29th day like any other calendar would.

import { faDigits } from '../ui/format.js';

// The day the calendar starts on: day 1 of a new career.
export const START = { year: 2025, month: 1, day: 1 };

// Indexed by the weekday JavaScript's Date gives: 0 is Sunday.
const WEEKDAYS = [
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنجشنبه',
  'جمعه',
  'شنبه'
];

const MONTHS = [
  'ژانویه',
  'فوریه',
  'مارس',
  'آوریل',
  'مه',
  'ژوئن',
  'ژوئیه',
  'اوت',
  'سپتامبر',
  'اکتبر',
  'نوامبر',
  'دسامبر'
];

export function isLeapYear(year) {
  const y = Math.round(Number(year) || 0);
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function daysInMonth(year, month) {
  const m = Math.round(Number(month) || 1);
  if (m === 2) return isLeapYear(year) ? 29 : 28;
  return m === 4 || m === 6 || m === 9 || m === 11 ? 30 : 31;
}

/// The Gregorian date a career day falls on. Day 1 is the start date.
export function dateFor(day) {
  const n = Math.max(1, Math.round(Number(day) || 1));
  const date = new Date(Date.UTC(START.year, START.month - 1, START.day + n - 1));
  const weekday = date.getUTCDay();
  const month = date.getUTCMonth() + 1;
  return {
    day: date.getUTCDate(),
    month,
    year: date.getUTCFullYear(),
    weekday,
    weekdayName: WEEKDAYS[weekday],
    monthName: MONTHS[month - 1]
  };
}

/// The full date in Persian: the weekday, the day of the month, the month and
/// the year — چهارشنبه ۱۳ فوریه ۲۰۲۵.
export function faDate(day) {
  const d = dateFor(day);
  return `${d.weekdayName} ${faDigits(d.day)} ${d.monthName} ${faDigits(d.year)}`;
}

/// The date without the weekday, for tight spots: ۱۳ فوریه ۲۰۲۵.
export function faDateShort(day) {
  const d = dateFor(day);
  return `${faDigits(d.day)} ${d.monthName} ${faDigits(d.year)}`;
}
