'use strict';
const $ = id => document.getElementById(id);
const radians = Math.PI / 180;
const a = 6378137, eccentricity = 0.0066943799901413165, k0 = 0.9996;

function utmZone(lat, lon) {
  let zone = Math.min(60, Math.floor((lon + 180) / 6) + 1);
  if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) zone = 32;
  if (lat >= 72 && lat < 84) {
    if (lon >= 0 && lon < 9) zone = 31;
    else if (lon < 21 && lon >= 9) zone = 33;
    else if (lon < 33 && lon >= 21) zone = 35;
    else if (lon < 42 && lon >= 33) zone = 37;
  }
  return zone;
}
function toUTM(lat, lon, zone = utmZone(lat, lon)) {
  const phi = lat * radians, lambda = lon * radians, central = (zone * 6 - 183) * radians;
  const ep = eccentricity / (1 - eccentricity), sin = Math.sin(phi), cos = Math.cos(phi), tan = Math.tan(phi);
  const n = a / Math.sqrt(1 - eccentricity * sin * sin), t = tan * tan, c = ep * cos * cos, A = cos * (lambda - central);
  const e2 = eccentricity ** 2, e3 = eccentricity ** 3;
  const m = a * ((1 - eccentricity / 4 - 3 * e2 / 64 - 5 * e3 / 256) * phi - (3 * eccentricity / 8 + 3 * e2 / 32 + 45 * e3 / 1024) * Math.sin(2 * phi) + (15 * e2 / 256 + 45 * e3 / 1024) * Math.sin(4 * phi) - 35 * e3 / 3072 * Math.sin(6 * phi));
  const easting = 500000 + k0 * n * (A + (1 - t + c) * A ** 3 / 6 + (5 - 18 * t + t * t + 72 * c - 58 * ep) * A ** 5 / 120);
  let northing = k0 * (m + n * tan * (A ** 2 / 2 + (5 - t + 9 * c + 4 * c * c) * A ** 4 / 24 + (61 - 58 * t + t * t + 600 * c - 330 * ep) * A ** 6 / 720));
  if (lat < 0) northing += 10000000;
  const scale = k0 * (1 + (1 + c) * A ** 2 / 2 + (5 - 4 * t + 42 * c + 13 * c * c - 28 * ep) * A ** 4 / 24 + (61 - 148 * t + 16 * t * t) * A ** 6 / 720);
  return { easting, northing, zone, hemisphere: lat < 0 ? 'S' : 'N', scale };
}
function fromUTM(easting, northing, zone, hemisphere) {
  const ep = eccentricity / (1 - eccentricity), e1 = (1 - Math.sqrt(1 - eccentricity)) / (1 + Math.sqrt(1 - eccentricity));
  const m = (northing - (hemisphere === 'S' ? 10000000 : 0)) / k0;
  const mu = m / (a * (1 - eccentricity / 4 - 3 * eccentricity ** 2 / 64 - 5 * eccentricity ** 3 / 256));
  const phi = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + 151 * e1 ** 3 / 96 * Math.sin(6 * mu) + 1097 * e1 ** 4 / 512 * Math.sin(8 * mu);
  const sin = Math.sin(phi), cos = Math.cos(phi), tan = Math.tan(phi), c = ep * cos ** 2, t = tan ** 2;
  const n = a / Math.sqrt(1 - eccentricity * sin ** 2), r = a * (1 - eccentricity) / (1 - eccentricity * sin ** 2) ** 1.5, d = (easting - 500000) / (n * k0);
  const lat = (phi - n * tan / r * (d ** 2 / 2 - (5 + 3 * t + 10 * c - 4 * c ** 2 - 9 * ep) * d ** 4 / 24 + (61 + 90 * t + 298 * c + 45 * t ** 2 - 252 * ep - 3 * c ** 2) * d ** 6 / 720)) / radians;
  const lon = zone * 6 - 183 + (d - (1 + 2 * t + c) * d ** 3 / 6 + (5 - 2 * c + 28 * t - 3 * c ** 2 + 8 * ep + 24 * t ** 2) * d ** 5 / 120) / cos / radians;
  return { lat, lon };
}
function showPage() {
  const requested = location.hash.slice(1) || 'dashboard';
  const page = document.querySelector('.page#' + (['dashboard', 'points', 'converter', 'compass', 'photos'].includes(requested) ? requested : 'dashboard'));
  document.querySelectorAll('.page').forEach(item => item.classList.toggle('active', item === page));
  document.querySelectorAll('.nav-link').forEach(item => {
    const active = item.dataset.page === page.id;
    item.classList.toggle('active', active);
    if (active) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
  });
  $('page-title').textContent = document.querySelector('.nav-link[data-page="' + page.id + '"]').lastChild.textContent.trim();
}
window.addEventListener('hashchange', () => { showPage(); window.scrollTo(0, 0); }); showPage();
function setMenu(open) {
  $('app-menu').hidden = !open;
  $('menu-backdrop').hidden = !open;
  $('menu-toggle').setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('menu-open', open);
  document.querySelector('main').inert = open;
  if (open) $('close-menu').focus(); else $('menu-toggle').focus();
}
$('menu-toggle').addEventListener('click', () => setMenu(true));
$('welcome-menu').addEventListener('click', () => setMenu(true));
$('close-menu').addEventListener('click', () => setMenu(false));
$('menu-backdrop').addEventListener('click', () => setMenu(false));
document.querySelectorAll('#app-menu .nav-link').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if ($('app-menu').hidden) return;
  if (event.key === 'Escape') { setMenu(false); return; }
  if (event.key !== 'Tab') return;
  const focusable = Array.from($('app-menu').querySelectorAll('button, a[href]'));
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
function networkStatus() { $('network-status').textContent = navigator.onLine ? 'آنلاین' : 'آفلاین'; }
window.addEventListener('online', networkStatus); window.addEventListener('offline', networkStatus); networkStatus();
if ('serviceWorker' in navigator) {
  let controlled = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controlled) location.reload();
    controlled = true;
  });
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
let installPrompt;
window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt = event; $('install-button').hidden = false; });
$('install-button').addEventListener('click', async () => { if (installPrompt) { await installPrompt.prompt(); installPrompt = null; $('install-button').hidden = true; } });
document.querySelectorAll('.converter-tabs .tab').forEach(tab => tab.addEventListener('click', () => {
  document.querySelectorAll('.converter-tabs .tab').forEach(item => {
    const selected = item === tab;
    item.classList.toggle('active', selected);
    item.setAttribute('aria-selected', String(selected));
  });
  $('forward-fields').hidden = tab.dataset.mode !== 'forward';
  $('inverse-fields').hidden = tab.dataset.mode !== 'inverse';
}));
function value(id) {
  const raw = $(id).value.trim()
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632))
    .replace(/[٫،,]/g, '.').replace(/−/g, '-');
  return /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) ? Number(raw) : NaN;
}
function decimalToDMS(coordinate) {
  const total = Math.round(Math.abs(coordinate) * 3600 * 1000000);
  const degrees = Math.floor(total / 3600000000);
  const remainder = total - degrees * 3600000000;
  const minutes = Math.floor(remainder / 60000000);
  const seconds = (remainder - minutes * 60000000) / 1000000;
  return { degrees, minutes, seconds };
}
function setDMS(prefix, coordinate) {
  const parts = decimalToDMS(coordinate);
  $(prefix + '-degrees').value = parts.degrees;
  $(prefix + '-minutes').value = parts.minutes;
  $(prefix + '-seconds').value = parts.seconds.toFixed(6).replace(/\.?0+$/, '');
  $(prefix + '-direction').value = prefix === 'lat'
    ? (coordinate < 0 || Object.is(coordinate, -0) ? 'S' : 'N')
    : (coordinate < 0 || Object.is(coordinate, -0) ? 'W' : 'E');
}
function readDMS(prefix) {
  const degrees = value(prefix + '-degrees'), minutes = value(prefix + '-minutes'), seconds = value(prefix + '-seconds');
  if (!Number.isInteger(degrees) || degrees < 0 || !Number.isInteger(minutes) || minutes < 0 || minutes >= 60 || !Number.isFinite(seconds) || seconds < 0 || seconds >= 60) return NaN;
  const sign = ['S', 'W'].includes($(prefix + '-direction').value) ? -1 : 1;
  return sign * (degrees + minutes / 60 + seconds / 3600);
}
function validGeographic(lat, lon) {
  if (!Number.isFinite(lat) || lat < -80 || lat > 84) return 'عرض جغرافیایی باید بین ۸۰- و ۸۴ درجه باشد. در حالت درجه، دقیقه و ثانیه، مقدار دقیقه و ثانیه باید کمتر از ۶۰ باشد.';
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) return 'طول جغرافیایی باید بین ۱۸۰- و ۱۸۰ درجه باشد. در حالت درجه، دقیقه و ثانیه، مقدار دقیقه و ثانیه باید کمتر از ۶۰ باشد.';
  return '';
}
function readGeographic() {
  return $('decimal-fields').hidden
    ? { lat: readDMS('lat'), lon: readDMS('lon') }
    : { lat: value('latitude'), lon: value('longitude') };
}
function writeGeographic(lat, lon) {
  $('latitude').value = String(Number(lat.toFixed(10)));
  $('longitude').value = String(Number(lon.toFixed(10)));
  setDMS('lat', lat);
  setDMS('lon', lon);
}
function resultRows(id, rows) {
  const container = $(id); container.replaceChildren();
  rows.forEach(([label, result]) => {
    const row = document.createElement('div'), title = document.createElement('span'), number = document.createElement('strong');
    title.textContent = label; number.textContent = result; number.dir = 'ltr';
    row.append(title, number); container.append(row);
  });
}
let inverseResult = null;
function formatDMS(coordinate, positive, negative) {
  const parts = decimalToDMS(coordinate);
  const direction = coordinate < 0 || Object.is(coordinate, -0) ? negative : positive;
  return parts.degrees + '° ' + parts.minutes + '′ ' + parts.seconds.toFixed(4) + '″ ' + direction;
}
function renderInverseResult() {
  if (!inverseResult) return;
  const dms = document.querySelector('input[name="output-format"]:checked').value === 'dms';
  const { lat, lon, scale } = inverseResult;
  resultRows('inverse-result-rows', [
    ['عرض جغرافیایی', dms ? formatDMS(lat, 'N', 'S') : lat.toFixed(8) + '°'],
    ['طول جغرافیایی', dms ? formatDMS(lon, 'E', 'W') : lon.toFixed(8) + '°'],
    ['ضریب مقیاس شبکه', scale.toFixed(9)]
  ]);
}
document.querySelectorAll('input[name="input-format"]').forEach(input => input.addEventListener('change', () => {
  const coordinates = readGeographic();
  const error = validGeographic(coordinates.lat, coordinates.lon);
  if (error) {
    input.checked = false;
    document.querySelector('input[name="input-format"][value="' + ($('decimal-fields').hidden ? 'dms' : 'decimal') + '"]').checked = true;
    $('forward-feedback').textContent = error;
    return;
  }
  writeGeographic(coordinates.lat, coordinates.lon);
  $('decimal-fields').hidden = input.value !== 'decimal';
  $('dms-fields').hidden = input.value !== 'dms';
  $('forward-feedback').textContent = '';
}));
document.querySelectorAll('input[name="output-format"]').forEach(input => input.addEventListener('change', renderInverseResult));
$('forward-form').addEventListener('input', () => { $('forward-result').hidden = true; $('forward-feedback').textContent = ''; });
$('inverse-form').addEventListener('input', () => { $('inverse-result').hidden = true; $('inverse-feedback').textContent = ''; inverseResult = null; });
$('forward-form').addEventListener('submit', event => {
  event.preventDefault();
  const { lat, lon } = readGeographic();
  const error = validGeographic(lat, lon);
  $('forward-feedback').textContent = error;
  $('forward-result').hidden = true;
  if (error) return;
  const result = toUTM(lat, lon);
  resultRows('forward-result-rows', [
    ['زون و نیمکره', result.zone + ' ' + result.hemisphere],
    ['شرقی (m)', result.easting.toFixed(3)],
    ['شمالی (m)', result.northing.toFixed(3)],
    ['ضریب مقیاس شبکه', result.scale.toFixed(9)]
  ]);
  $('forward-result').hidden = false;
});
$('inverse-form').addEventListener('submit', event => {
  event.preventDefault();
  const east = value('easting'), north = value('northing'), zone = value('zone'), hemisphere = $('hemisphere').value;
  let error = '';
  if (!Number.isFinite(east) || east < 100000 || east > 900000) error = 'مقدار شرقی را بین ۱۰۰٬۰۰۰ و ۹۰۰٬۰۰۰ متر وارد کنید.';
  else if (!Number.isFinite(north) || north < 0 || north > 10000000) error = 'مقدار شمالی را بین صفر و ۱۰٬۰۰۰٬۰۰۰ متر وارد کنید.';
  else if (!Number.isInteger(zone) || zone < 1 || zone > 60) error = 'زون را به صورت عدد صحیح از ۱ تا ۶۰ وارد کنید.';
  $('inverse-result').hidden = true;
  inverseResult = null;
  if (!error) {
    const { lat, lon } = fromUTM(east, north, zone, hemisphere);
    if (lat < -80 || lat > 84 || lon < -180.000001 || lon > 180.000001) error = 'مختصات خارج از محدوده معتبر UTM است.';
    else {
      inverseResult = { lat, lon, scale: toUTM(lat, lon, zone).scale };
      renderInverseResult();
      $('inverse-result').hidden = false;
    }
  }
  $('inverse-feedback').textContent = error;
});
$('converter-location').addEventListener('click', async () => {
  const button = $('converter-location');
  button.disabled = true; $('forward-feedback').textContent = 'در حال دریافت موقعیت…';
  try {
    const position = await getPosition();
    const { latitude, longitude, accuracy } = position.coords;
    const error = validGeographic(latitude, longitude);
    if (error) throw new Error(error);
    writeGeographic(latitude, longitude);
    $('forward-result').hidden = true;
    $('forward-feedback').textContent = 'موقعیت دریافت شد؛ دقت تقریبی: ' + Math.round(accuracy).toLocaleString('fa-IR') + ' متر.';
  } catch (error) {
    $('forward-feedback').textContent = error.message || 'دریافت موقعیت ممکن نشد.';
  } finally {
    button.disabled = false;
  }
});
function getPosition() {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext) { reject(new Error('موقعیت‌یابی به اتصال امن نیاز دارد. روی همین دستگاه از localhost و روی گوشی از HTTPS استفاده کنید.')); return; }
    if (!navigator.geolocation) { reject(new Error('موقعیت‌یابی در این مرورگر در دسترس نیست.')); return; }
    navigator.geolocation.getCurrentPosition(resolve, error => {
      const messages = {
        1: 'دسترسی مکان رد شده است. در تنظیمات سایت کروم، Location را روی Allow بگذارید و دسترسی مکان ویندوز یا گوشی را هم بررسی کنید.',
        2: 'دستگاه نتوانست موقعیت را تعیین کند. موقعیت مکانی سیستم و اتصال دستگاه را بررسی کنید.',
        3: 'دریافت موقعیت بیش از حد طول کشید. دوباره تلاش کنید و در گوشی GPS را روشن کنید.'
      };
      reject(new Error(messages[error.code] || 'دریافت موقعیت ممکن نشد؛ تنظیمات مکان دستگاه را بررسی کنید.'));
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  });
}
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('noghteh', 1);
    request.onupgradeneeded = () => { request.result.createObjectStore('points', { keyPath: 'id' }); request.result.createObjectStore('photos', { keyPath: 'id' }); };
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
  });
}
async function dbAction(store, action, item) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, action === 'getAll' ? 'readonly' : 'readwrite');
    const request = action === 'getAll' ? transaction.objectStore(store).getAll() : transaction.objectStore(store)[action](item);
    transaction.oncomplete = () => { db.close(); resolve(request.result); };
    transaction.onerror = () => { db.close(); reject(transaction.error); };
    transaction.onabort = () => { db.close(); reject(transaction.error || new Error('ذخیره‌سازی لغو شد.')); };
  });
}
const formatCoords = item => item.lat.toFixed(6) + ', ' + item.lon.toFixed(6);
async function renderItems(store) {
  const list = $(store + '-list'); list.replaceChildren();
  try {
    const items = (await dbAction(store, 'getAll')).sort((first, second) => second.created - first.created);
    $(store === 'points' ? 'point-count' : 'photo-count').textContent = items.length.toLocaleString('fa-IR');
    if (!items.length) { list.className = 'item-list empty'; list.textContent = store === 'points' ? 'هنوز نقطه‌ای ثبت نشده است.' : 'هنوز عکسی ثبت نشده است.'; return; }
    list.className = 'item-list';
    items.forEach(item => {
      const row = document.createElement('div'); row.className = 'saved-item';
      if (store === 'photos') { const image = document.createElement('img'); image.src = URL.createObjectURL(item.file); image.alt = item.name; image.onload = () => URL.revokeObjectURL(image.src); row.append(image); }
      const details = document.createElement('div'); const title = document.createElement('strong'); title.textContent = item.name;
      const coords = document.createElement('small'); coords.dir = 'ltr'; coords.textContent = formatCoords(item) + ' ±' + Math.round(item.accuracy) + 'm';
      const date = document.createElement('small'); date.textContent = new Date(item.created).toLocaleString('fa-IR'); details.append(title, coords, date); row.append(details);
      if (store === 'photos') { const download = document.createElement('a'); download.className = 'mini-action'; download.href = URL.createObjectURL(item.file); download.download = item.file.name || 'photo.jpg'; download.textContent = 'دانلود'; row.append(download); }
      const remove = document.createElement('button'); remove.className = 'mini-action'; remove.textContent = 'حذف'; remove.addEventListener('click', async () => { if (confirm('این مورد حذف شود؟')) { await dbAction(store, 'delete', item.id); renderItems(store); } }); row.append(remove); list.append(row);
    });
  } catch { list.textContent = 'دسترسی به ذخیره‌سازی دستگاه ممکن نیست.'; }
}
async function capture(store) {
  const isPhoto = store === 'photos', feedback = $(isPhoto ? 'photo-feedback' : 'point-feedback');
  const file = $('photo-file').files[0];
  if (isPhoto && !file) { feedback.textContent = 'ابتدا یک عکس انتخاب کنید.'; return; }
  const button = $(isPhoto ? 'capture-photo' : 'capture-point'); button.disabled = true; feedback.textContent = 'در حال دریافت موقعیت…';
  try {
    const position = await getPosition(), coords = position.coords;
    const item = { id: crypto.randomUUID(), created: Date.now(), name: $(isPhoto ? 'photo-name' : 'point-name').value.trim() || (isPhoto ? 'عکس بدون عنوان' : 'نقطه بدون عنوان'), lat: coords.latitude, lon: coords.longitude, accuracy: coords.accuracy, altitude: coords.altitude };
    if (isPhoto) item.file = file;
    await dbAction(store, 'put', item); feedback.textContent = 'با موفقیت ثبت شد.'; $(isPhoto ? 'photo-name' : 'point-name').value = ''; if (isPhoto) { $('photo-file').value = ''; button.hidden = true; } await renderItems(store);
  } catch (error) { feedback.textContent = error.message || 'ثبت اطلاعات ممکن نشد.'; if (isPhoto) button.hidden = false; }
  finally { button.disabled = false; }
}
$('capture-point').addEventListener('click', () => capture('points')); $('capture-photo').addEventListener('click', () => capture('photos'));
$('photo-file').addEventListener('change', () => { if ($('photo-file').files.length) capture('photos'); });
$('export-points').addEventListener('click', async () => {
  try {
    const points = await dbAction('points', 'getAll');
    if (!points.length) { $('point-feedback').textContent = 'نقطه‌ای برای خروجی وجود ندارد.'; return; }
    const csv = '\ufeff' + [['name','latitude','longitude','accuracy_m','altitude_m','timestamp'], ...points.map(point => [point.name, point.lat, point.lon, point.accuracy, point.altitude ?? '', new Date(point.created).toISOString()])].map(row => row.map(cell => '"' + String(cell).replaceAll('"', '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = 'noghteh-points.csv'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch { $('point-feedback').textContent = 'تهیه خروجی ممکن نشد.'; }
});
renderItems('points'); renderItems('photos');
let compassStarted = false;
let compassHasHeading = false;
let lastTilt = null;
let levelOffset = { x: 0, y: 0 };
let magneticSensor = null;
let compassTimer = null;
let wakeLock = null;
let wakeLockRequest = 0;

function compassDirection(heading) {
  return ['شمال', 'شمال‌شرق', 'شرق', 'جنوب‌شرق', 'جنوب', 'جنوب‌غرب', 'غرب', 'شمال‌غرب'][Math.round(heading / 45) % 8];
}
function normalizedAngle(angle) {
  return ((angle + 180) % 360 + 360) % 360 - 180;
}
function updateLevel() {
  if (!lastTilt) return;
  $('level-indicator').hidden = false;
  const x = normalizedAngle(lastTilt.x - levelOffset.x);
  const y = normalizedAngle(lastTilt.y - levelOffset.y);
  const cosine = Math.cos(x * radians) * Math.cos(y * radians);
  const slope = Math.acos(Math.max(-1, Math.min(1, cosine))) / radians;
  $('tilt-x').textContent = x.toFixed(1) + '°';
  $('tilt-y').textContent = y.toFixed(1) + '°';
  $('tilt-slope').textContent = slope.toFixed(1) + '°';
  $('level-indicator').style.left = (50 + Math.max(-34, Math.min(34, x / 30 * 34))) + '%';
  $('level-indicator').style.top = (50 + Math.max(-34, Math.min(34, y / 30 * 34))) + '%';
  $('level-bubble').classList.toggle('level-centered', slope < 1);
  $('level-status').textContent = slope < 1 ? 'سطح تقریباً تراز است.' : 'شیب نسبت به سطح مرجع نمایش داده می‌شود.';
}
function onCompassOrientation(event) {
  if (Number.isFinite(event.gamma) && Number.isFinite(event.beta)) {
    lastTilt = { x: event.gamma, y: event.beta };
    $('level-calibrate').disabled = false;
    updateLevel();
  }
  const heading = Number.isFinite(event.webkitCompassHeading)
    ? event.webkitCompassHeading
    : event.absolute && Number.isFinite(event.alpha) ? (360 - event.alpha) % 360 : null;
  if (heading === null) {
    if (lastTilt && !compassHasHeading) $('orientation-sensor-status').textContent = 'فقط شیب در دسترس است';
    return;
  }
  compassHasHeading = true;
  compassStarted = true;
  document.querySelector('.compass-live').classList.add('is-live');
  clearTimeout(compassTimer);
  $('start-compass').disabled = true;
  $('start-compass').textContent = 'حسگرها فعال هستند';
  const normalized = ((heading % 360) + 360) % 360;
  $('compass-dial').style.transform = 'rotate(' + (-normalized) + 'deg)';
  $('bearing').textContent = Math.round(normalized) % 360 + '°';
  $('bearing-direction').textContent = compassDirection(normalized);
  $('compass-reference').textContent = 'جهت تقریبی نسبت به شمال حسگر';
  $('orientation-sensor-status').textContent = 'داده دریافت می‌شود';
  $('compass-status').textContent = 'برای خواندن جهت، گوشی را افقی و صفحه را عمودی نگه دارید.';
}
function startMagneticSensor() {
  if (!('Magnetometer' in window)) {
    $('magnetic-status').textContent = 'مرورگر یا دستگاه مقدار میدان را ارائه نمی‌کند.';
    $('magnetic-sensor-status').textContent = 'در دسترس نیست';
    return;
  }
  try {
    magneticSensor = new Magnetometer({ frequency: 2 });
    magneticSensor.addEventListener('reading', () => {
      if (!magneticSensor || ![magneticSensor.x, magneticSensor.y, magneticSensor.z].every(Number.isFinite)) return;
      const magnitude = Math.hypot(magneticSensor.x, magneticSensor.y, magneticSensor.z);
      if (!Number.isFinite(magnitude)) return;
      $('magnetic-value').textContent = magnitude.toFixed(1);
      $('magnetic-status').textContent = 'اندازه میدان گزارش‌شده توسط حسگر';
      $('magnetic-sensor-status').textContent = 'داده دریافت می‌شود';
    });
    magneticSensor.addEventListener('error', () => {
      $('magnetic-value').textContent = '—';
      $('magnetic-status').textContent = 'دسترسی به میدان مغناطیسی ممکن نیست.';
      $('magnetic-sensor-status').textContent = 'در دسترس نیست یا مجوز داده نشد';
    });
    magneticSensor.start();
    $('magnetic-status').textContent = 'در انتظار داده حسگر…';
    $('magnetic-sensor-status').textContent = 'در انتظار داده';
  } catch {
    $('magnetic-status').textContent = 'دسترسی به میدان مغناطیسی ممکن نیست.';
    $('magnetic-sensor-status').textContent = 'در دسترس نیست یا مجوز داده نشد';
  }
}
$('start-compass').addEventListener('click', async () => {
  if (compassStarted) return;
  const button = $('start-compass');
  button.disabled = true;
  try {
    if (!window.isSecureContext) throw new Error('حسگرها به HTTPS یا localhost نیاز دارند.');
    if (!window.DeviceOrientationEvent) throw new Error('حسگر جهت در این مرورگر پشتیبانی نمی‌شود.');
    if (typeof DeviceOrientationEvent.requestPermission === 'function' && await DeviceOrientationEvent.requestPermission() !== 'granted') throw new Error('دسترسی به حسگر جهت داده نشد.');
    window.addEventListener('deviceorientationabsolute', onCompassOrientation);
    window.addEventListener('deviceorientation', onCompassOrientation);
    compassStarted = true;
    $('orientation-sensor-status').textContent = 'در انتظار داده';
    $('compass-status').textContent = 'در انتظار داده حسگر…';
    button.textContent = 'حسگرها فعال هستند';
    if (!magneticSensor) startMagneticSensor();
    compassTimer = setTimeout(() => {
      if (!compassHasHeading) {
        $('compass-status').textContent = 'جهت شمال دریافت نشد. حسگر قطب‌نما، مجوزها و کالیبراسیون گوشی را بررسی کنید.';
        $('orientation-sensor-status').textContent = lastTilt ? 'فقط شیب در دسترس است' : 'داده‌ای دریافت نشد';
        button.textContent = 'تلاش دوباره برای دریافت جهت';
        button.disabled = false;
        compassStarted = false;
      }
    }, 8000);
  } catch (error) {
    $('compass-status').textContent = error.message;
    $('orientation-sensor-status').textContent = 'فعال نشد';
    button.disabled = false;
  }
});
$('level-calibrate').addEventListener('click', () => {
  if (!lastTilt) return;
  levelOffset = { ...lastTilt };
  $('level-reset').disabled = false;
  updateLevel();
});
$('level-reset').addEventListener('click', () => {
  levelOffset = { x: 0, y: 0 };
  $('level-reset').disabled = true;
  updateLevel();
});
$('open-calibration').addEventListener('click', () => {
  $('calibration-help').open = true;
  $('calibration-help').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
[['show-level', 'level-card'], ['show-level-correction', 'level-actions'], ['show-slope', 'slope-row'], ['show-magnetic', 'magnetic-card']].forEach(([setting, target]) => {
  $(setting).addEventListener('change', () => { $(target).hidden = !$(setting).checked; });
});
$('compass-get-location').addEventListener('click', async () => {
  const button = $('compass-get-location');
  button.disabled = true; $('compass-settings-status').textContent = 'در حال دریافت موقعیت…';
  try {
    const position = await getPosition();
    const { latitude, longitude, accuracy } = position.coords;
    $('compass-coordinates').textContent = latitude.toFixed(6) + ', ' + longitude.toFixed(6) + ' ±' + Math.round(accuracy) + ' m';
    $('compass-location-row').hidden = false;
    $('compass-settings-status').textContent = 'موقعیت دریافت شد.';
  } catch (error) {
    $('compass-settings-status').textContent = error.message || 'دریافت موقعیت ممکن نشد.';
  } finally {
    button.disabled = false;
  }
});
async function syncWakeLock() {
  const checkbox = $('keep-awake');
  const request = ++wakeLockRequest;
  if (!checkbox.checked || document.hidden || location.hash !== '#compass') {
    if (wakeLock) { const current = wakeLock; wakeLock = null; await current.release(); }
    return;
  }
  if (wakeLock || !('wakeLock' in navigator)) return;
  try {
    const acquired = await navigator.wakeLock.request('screen');
    if (request !== wakeLockRequest || !checkbox.checked || document.hidden || location.hash !== '#compass') { await acquired.release(); return; }
    wakeLock = acquired;
    acquired.addEventListener('release', () => { if (wakeLock === acquired) wakeLock = null; });
    $('compass-settings-status').textContent = 'روشن ماندن صفحه فعال است.';
  } catch {
    checkbox.checked = false;
    $('compass-settings-status').textContent = 'روشن نگه داشتن صفحه در این دستگاه ممکن نیست.';
  }
}
$('keep-awake').addEventListener('change', () => {
  if ($('keep-awake').checked && !('wakeLock' in navigator)) {
    $('keep-awake').checked = false;
    $('compass-settings-status').textContent = 'این مرورگر روشن نگه داشتن صفحه را پشتیبانی نمی‌کند.';
    return;
  }
  $('compass-settings-status').textContent = '';
  syncWakeLock();
});
document.addEventListener('visibilitychange', syncWakeLock);
window.addEventListener('hashchange', syncWakeLock);
