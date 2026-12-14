import { verhoeff, luhn } from "./checks.js";

export { verhoeff, luhn };

function keepLastDigits(text, keep, char) {
  const total = text.replace(/\D/g, "").length;
  let seen = 0;
  return text.replace(/\d/g, (d) => (++seen > total - keep ? d : char));
}

function maskEmail(email, char) {
  const [local, domain] = email.split("@");
  return `${local[0]}${char.repeat(3)}@${domain}`;
}

export const DETECTORS = [
  {
    type: "email",
    pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g,
    mask: maskEmail,
  },
  {
    type: "upi",
    pattern: /[A-Za-z0-9._-]{2,}@[A-Za-z]{2,}(?![\w.@-])/g,
    mask: maskEmail,
  },
  {
    type: "card",
    pattern: /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g,
    test: luhn,
    mask: (m, char) => keepLastDigits(m, 4, char),
  },
  {
    type: "aadhaar",
    pattern: /(?<!\d)[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}(?!\d)/g,
    test: verhoeff,
    mask: (m, char) => keepLastDigits(m, 4, char),
  },
  {
    type: "pan",
    pattern: /\b[A-Z]{3}[PCHFATBLJG][A-Z]\d{4}[A-Z]\b/g,
    mask: (m, char) => char.repeat(6) + m.slice(6),
  },
  {
    type: "phone",
    pattern: /(?<![\d+])(?:\+?91[ -]?|0)?[6-9]\d{4}[ -]?\d{5}(?!\d)/g,
    mask: (m, char) => keepLastDigits(m, 2, char),
  },
];

function pick(only) {
  if (!only) return DETECTORS;
  const wanted = new Set(only);
  return DETECTORS.filter((d) => wanted.has(d.type));
}

export function findPii(text, { only } = {}) {
  const hits = [];
  const taken = [];

  for (const detector of pick(only)) {
    for (const match of String(text).matchAll(detector.pattern)) {
      const start = match.index;
      const end = start + match[0].length;
      if (detector.test && !detector.test(match[0])) continue;
      if (taken.some(([a, b]) => start < b && end > a)) continue;
      taken.push([start, end]);
      hits.push({ type: detector.type, value: match[0], start, end, mask: detector.mask });
    }
  }

  return hits.sort((a, b) => a.start - b.start);
}

export function maskText(text, { char = "*", only } = {}) {
  let out = "";
  let cursor = 0;
  text = String(text);

  for (const hit of findPii(text, { only })) {
    out += text.slice(cursor, hit.start) + hit.mask(hit.value, char);
    cursor = hit.end;
  }
  return out + text.slice(cursor);
}

export const SECRET_KEYS = /pass(word|wd)?|secret|token|api[-_]?key|authorization|cookie|otp|pin$|cvv/i;

export function maskObject(value, options = {}) {
  const { secretKeys = SECRET_KEYS, redacted = "[REDACTED]" } = options;
  const seen = new WeakMap();

  const walk = (v) => {
    if (typeof v === "string") return maskText(v, options);
    if (v === null || typeof v !== "object") return v;
    if (v instanceof Date) return v;
    if (seen.has(v)) return seen.get(v);

    if (Array.isArray(v)) {
      const arr = [];
      seen.set(v, arr);
      for (const item of v) arr.push(walk(item));
      return arr;
    }

    const obj = {};
    seen.set(v, obj);
    for (const [key, val] of Object.entries(v)) {
      obj[key] = secretKeys.test(key) && val != null ? redacted : walk(val);
    }
    return obj;
  };

  return walk(value);
}
