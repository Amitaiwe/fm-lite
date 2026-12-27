// תמונות שחקנים: תמונת השחקן האמיתית מ-img/players/, ואם הקובץ חסר או נכשל
// בטעינה - אווטאר SVG עם ראשי תיבות (בצבעים שנגזרים מה-id של השחקן).
//
// שמות הקבצים שהמשחק מנסה, לפי הסדר (תואם לרוח מנגנון הסמלים ב-crest.js):
//   1. <id>.jpg   - מה שיש בפועל ב-img/players/ (למשל 1001.jpg); לא תלוי בשם או בשפה
//   2. <id>.png   - אם מעלים קובץ png ידני
//   3. <name_en>.jpg / .png - שם באנגלית כמו ב-players.json
//   4. <name_he>.jpg / .png - שם בעברית (למשל "קיליאן אמבפה.jpg")
// ה-jpg קודם ל-png כי כל התמונות שהורדו מקומונס הן jpg - כך נטענת תמונה
// אחת בלבד לכל שחקן, בלי בקשת 404 מיותרת לכל שם לפניה.
// כלומר שם הקובץ נשאר בדיוק כפי שהוא (כולל רווחים, גרשיים וסימנים). את
// הקבצים מעלה בעל המשחק בעצמו - המשחק לא מוריד תמונות בעצמו.
//
// האווטאר עם ראשי התיבות מוצג תמיד, והתמונה מוצגת מעליו רק אחרי שנטענה
// בהצלחה - כך אין "תמונת שבורה" מהבהבת בזמן ניסיונות הטעינה, והכרטיס לא
// "קופץ" בין שחקן עם תמונה למי שאין.
//
// ניהול שרשרת שמות הקבצים נעשה ב-JS (מאזין load/error ברמת המסמך) ולא
// ב-onerror בתוך ה-HTML: לשמות שחקנים יש גרשיים (למשל "ג'וד בלינגהאם"),
// וזה היה שובר מאפיין HTML שמכיל JSON.

import { escapeHtml, getNameLang } from "./format.js";
import { PHOTO_CREDITS } from "../data/photoCredits.js";

const PHOTO_DIR = "img/players/";

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

/** ראשי תיבות לשם השחקן (לפי שפת השמות הנוכחית): "קיליאן אמבפה" -> "קא". */
function playerInitials(player) {
  const name = getNameLang() === "en" && player.name_en ? player.name_en : player.name_he || player.name_en || "";
  const words = String(name)
    .replace(/[.'’`\-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/** אווטאר גיבוי (עיגול + ראשי תיבות) לשחקן, בגודל נתון בפיקסלים. */
export function playerAvatarSvg(player, size = 40, extra = "") {
  const key = playerKey(player);
  const hash = hashString(key);
  const hue1 = hash % 360;
  const hue2 = (hue1 + 40) % 360;
  const initials = escapeHtml(playerInitials(player));
  const fontSize = initials.length > 2 ? Math.round(size * 0.34) : Math.round(size * 0.42);
  const gradId = `photoGrad_${hash.toString(36)}`;
  return `
    <svg class="player-photo-fallback" ${extra} width="${size}" height="${size}" viewBox="0 0 48 48" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="hsl(${hue1},55%,42%)" />
          <stop offset="100%" stop-color="hsl(${hue2},48%,20%)" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="23" fill="url(#${gradId})" stroke="rgba(255,255,255,0.45)" stroke-width="2" />
      <text x="24" y="31" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800"
            font-size="${fontSize}" fill="#fff">${initials}</text>
    </svg>`;
}

/** הקרדיט של התמונה (צלם + רישיון) מתוך js/data/photoCredits.js, או null. */
export function playerPhotoCredit(player) {
  if (!player || player.id === undefined || player.id === null) return null;
  const c = PHOTO_CREDITS[String(player.id)];
  return c && c.a ? c : null;
}

/**
 * ניקוי שם הצלם לתצוגה: חלק מהקרדיטים בקומונס הם תיאורים ארוכים
 * ("Original uploaded by Klingsor (Transfered by Maurilbert) (Klingsor)") או
 * שמות אתר. שומרים את השם הקריא ומורידים את הרעש, כדי שהשורה תישאר קצרה.
 */
export function cleanCreditName(raw) {
  let s = String(raw || "").trim();
  s = s.replace(/\([^)]*\)/g, " ");
  s = s.replace(/^original(ly)? uploaded by\s*/i, "");
  s = s.replace(/transfer+ed by\s*/i, "");
  s = s.replace(/derivative work:\s*/i, "");
  s = s.replace(/^original:\s*/i, "");
  s = s.replace(/\s*[-–]\s*the official website of.*$/i, "");
  s = s.replace(/\s+/g, " ").trim();
  if (!s) s = String(raw || "").trim();
  if (s.length > 34) s = s.slice(0, 33).trimEnd() + "…";
  return s;
}

/** שורת הקרדיט הקטנה שמתחת לתמונה (הרישיון החופשי מחייב לציין צלם ורישיון). */
export function playerCreditHtml(player, size = "sm") {
  const credit = playerPhotoCredit(player);
  if (!credit) return "";
  const name = cleanCreditName(credit.a);
  return `<span class="player-credit player-credit-${size}" title="${escapeHtml(credit.a)} · ${escapeHtml(credit.l)}"><span class="pc-label">צילום:</span><span class="pc-name" dir="ltr">${escapeHtml(name)}</span><span class="pc-lic" dir="ltr">· ${escapeHtml(credit.l)}</span></span>`;
}

function playerKey(player) {
  return String(player.id ?? player.name_en ?? player.name_he ?? "?");
}

/** רשימת שמות הקבצים האפשריים לשחקן (לפי הסדר שבו מנסים לטעון אותם). */
export function playerPhotoCandidates(player) {
  const out = [];
  if (player.id !== undefined && player.id !== null) {
    const id = String(player.id);
    out.push(`${id}.jpg`, `${id}.png`);
  }
  for (const name of [player.name_en, player.name_he]) {
    if (name) out.push(`${name}.jpg`, `${name}.png`);
  }
  return [...new Set(out)];
}

// --- ניהול שרשרת הטעינה ---
// לכל שחקן: רשימת שמות הקבצים. לכל <img>: המקום הנוכחי בשרשרת (WeakMap,
// כדי ששני מופעים של אותו שחקן באותו מסך לא ידרסו אחד את השני).
const chains = new Map();
const positions = new WeakMap();

function photoUrl(file) {
  return PHOTO_DIR + encodeURIComponent(file);
}

function handlePhotoLoad(event) {
  const img = event.target;
  if (!img || !img.classList || !img.classList.contains("player-photo")) return;
  img.style.opacity = "1";
  const avatar = img.previousElementSibling;
  if (avatar) avatar.style.display = "none";
}

function handlePhotoError(event) {
  const img = event.target;
  if (!img || !img.classList || !img.classList.contains("player-photo")) return;
  const list = chains.get(img.dataset.photoKey);
  const next = (positions.get(img) ?? 0) + 1;
  if (!list || next >= list.length) {
    img.remove(); // אין עוד קובץ לנסות - נשאר האווטאר עם ראשי התיבות
    return;
  }
  positions.set(img, next);
  img.src = photoUrl(list[next]);
}

if (typeof document !== "undefined" && !window.__playerPhotoListeners) {
  window.__playerPhotoListeners = true;
  document.addEventListener("load", handlePhotoLoad, true);
  document.addEventListener("error", handlePhotoError, true);
}

/**
 * תמונת שחקן בגודל נתון: אווטאר ראשי תיבות + <img> מעליו שמנסה את שמות
 * הקבצים האפשריים בתיקיית img/players/. גודל המסגרת קבוע, כך שהכרטיס לא זז.
 */
export function playerPhotoHtml(player, { size = 40, extraClass = "" } = {}) {
  if (!player) return "";
  const fallback = playerAvatarSvg(player, size);
  const candidates = playerPhotoCandidates(player);
  const wrapStyle = `width:${size}px;height:${size}px`;
  if (candidates.length === 0) {
    return `<span class="player-photo-wrap ${extraClass}" style="${wrapStyle}">${fallback}</span>`;
  }
  const key = playerKey(player);
  chains.set(key, candidates);
  return `<span class="player-photo-wrap ${extraClass}" style="${wrapStyle}">${fallback}<img class="player-photo" data-photo-key="${escapeHtml(key)}" src="${photoUrl(candidates[0])}" width="${size}" height="${size}" alt="" loading="lazy" decoding="async" /></span>`;
}
