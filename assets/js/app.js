/* Denizns migrant portal — clickable prototype.
   Vanilla JS, hash routing, state persisted to localStorage. */

// ---------------------------------------------------------------- state

const STORE_KEY = 'denizns-portal-v1';

function seedState() {
  return {
    profile: structuredClone(SEED_PROFILE),
    openToWork: true,
    saved: [...SEED_SAVED],
    applied: structuredClone(SEED_APPLIED),
    cal: structuredClone(SEED_CAL),
    registered: ['v1', 'v2'],
    enquiries: [
      { id: 'q1', providerId: 'p5', service: 'Mortgage in principle', date: '2026-10-01', status: 'Provider contacted' },
    ],
    tickets: structuredClone(SEED_TICKETS),
    courses: Object.fromEntries(COURSES.map(c => [c.id, c.progress])),
    credits: 0,
    freeChecksUsed: 0,
    sponsorChecks: [],
    seenNotifs: [],
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return { ...seedState(), ...JSON.parse(raw) };
  } catch (e) { /* storage unavailable — fall back to seed */ }
  return seedState();
}

let state = loadState();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

// Transient UI state (not persisted)
const ui = {
  jobsTab: 'all',
  jobFilters: { q: '', location: '', sector: '', type: '' },
  selectedJob: 'j1',
  calMonth: new Date(TODAY.getFullYear(), TODAY.getMonth(), 1),
  selDay: null,
  tool: null,
  tax: { amount: 27500, period: 'year', hours: 37.5, pension: 5, code: '1257L' },
  visa: { where: 'in', current: 'hcw', offer: 'yes', salary: 42000, health: 'yes', years: 2.5, talent: 'no' },
  quiz: {},
  quizChecked: false,
  eventsTab: 'all',
  eventFilters: { q: '', city: '', type: '', format: '' },
  serviceCat: null,
  serviceQ: '',
  ticket: null,
};

// ---------------------------------------------------------------- helpers

const $ = sel => document.querySelector(sel);
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => new Date(s + 'T00:00:00');
const todayISO = iso(TODAY);
const daysUntil = s => Math.round((parseD(s) - parseD(todayISO)) / 86400000);
const fmt = (s, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => s ? parseD(s).toLocaleDateString('en-GB', opts) : '';
const fmtMonth = s => s ? new Date(s + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : 'Present';
const money = n => (Math.round(n) < 0 ? '−' : '') + '£' + Math.abs(Math.round(n)).toLocaleString('en-GB');
// "2026-10-02 14:12" → "2 Oct 2026, 14:12"
const fmtStamp = s => { const [d, t] = String(s).split(' '); return d ? `${fmt(d)}${t ? ', ' + t : ''}` : ''; };
const uid = p => p + Math.random().toString(36).slice(2, 8);
const initials = name => name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const jobById = id => JOBS.find(j => j.id === id);
const provById = id => PROVIDERS.find(p => p.id === id);
const eventById = id => EVENTS.find(e => e.id === id);

function relDays(n) {
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n < 0) return `${-n} days ago`;
  return `in ${n} days`;
}

function expiryChip(dateStr) {
  if (!dateStr) return '<span class="chip">No expiry</span>';
  const n = daysUntil(dateStr);
  if (n < 0) return `<span class="chip bad">Expired ${fmt(dateStr)}</span>`;
  if (n <= 60) return `<span class="chip warn">Expires ${relDays(n)}</span>`;
  return `<span class="chip ok">Valid to ${fmt(dateStr)}</span>`;
}

let toastTimer;
function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  t.setAttribute('role', 'status');
  document.body.appendChild(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 220); }, 2600);
}

// ---------------------------------------------------------------- modal

let modalSubmit = null;
function openModal({ title, body, submitLabel = 'Save', onSubmit, hideCancel = false }) {
  modalSubmit = onSubmit;
  $('#modal-root').innerHTML = `
    <div class="modal-backdrop" data-action="modal-backdrop">
      <form class="modal" id="modal-form" novalidate>
        <header><h2>${title}</h2><button type="button" class="icon-sm" data-action="close-modal" aria-label="Close">${icon('x', 18)}</button></header>
        <div class="body">${body}</div>
        <footer>
          ${hideCancel ? '' : '<button type="button" class="btn ghost" data-action="close-modal">Cancel</button>'}
          ${onSubmit ? `<button type="submit" class="btn">${submitLabel}</button>` : ''}
        </footer>
      </form>
    </div>`;
  $('#modal-form').addEventListener('submit', e => {
    e.preventDefault();
    const form = e.target;
    const missing = [...form.querySelectorAll('[required]')].find(el => el.type === 'checkbox' ? !el.checked : !el.value.trim());
    if (missing) { missing.focus(); toast('Please complete the required fields'); return; }
    const data = Object.fromEntries(new FormData(form));
    if (modalSubmit && modalSubmit(data, form) !== false) closeModal();
  });
  setTimeout(() => $('#modal-form input, #modal-form textarea, #modal-form select')?.focus(), 30);
}
// In-page confirmation (browser confirm() dialogs are blocked in some viewers)
function askConfirm(title, text, label, onYes) {
  openModal({ title, body: `<p style="margin:0">${text}</p>`, submitLabel: label, onSubmit: () => { onYes(); } });
}
function closeModal() {
  modalSubmit = null;
  const bd = $('#modal-root .modal-backdrop');
  if (!bd) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { bd.remove(); return; }
  // fade out; a modal opened meanwhile replaces #modal-root's content, so only this backdrop is removed
  bd.classList.add('closing');
  setTimeout(() => bd.remove(), 180);
}

const field = (name, label, value = '', { type = 'text', full = false, required = false, placeholder = '' } = {}) => `
  <label class="field ${full ? 'full' : ''}"><span>${label}${required ? ' *' : ''}</span>
    ${type === 'textarea'
      ? `<textarea name="${name}" placeholder="${esc(placeholder)}" ${required ? 'required' : ''}>${esc(value)}</textarea>`
      : `<input type="${type}" name="${name}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${required ? 'required' : ''}>`}
  </label>`;
const selectField = (name, label, options, value = '', { full = false } = {}) => `
  <label class="field ${full ? 'full' : ''}"><span>${label}</span>
    <select name="${name}">${options.map(o => `<option ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>
  </label>`;

// ---------------------------------------------------------------- derived data

function calItems() {
  const p = state.profile;
  const items = [...state.cal];
  p.certifications.filter(c => c.expiry).forEach(c =>
    items.push({ id: 'cert-' + c.id, date: c.expiry, title: `${c.name} expires`, kind: 'expiry', derived: true }));
  if (p.visa.expiry) items.push({ id: 'visa', date: p.visa.expiry, title: `${p.visa.type} expires`, kind: 'expiry', derived: true });
  state.registered.forEach(id => {
    const e = eventById(id);
    if (e) items.push({ id: 'ev-' + id, date: e.date, title: e.title, kind: 'event', derived: true });
  });
  return items.sort((a, b) => a.date.localeCompare(b.date));
}

function profileStrength() {
  const p = state.profile;
  const checks = [
    ['Add a headline', !!p.headline],
    ['Write an About summary', p.about.length > 40],
    ['Add work experience', p.experience.length > 0],
    ['Add education', p.education.length > 0],
    ['Add a certification', p.certifications.length > 0],
    ['List at least 5 skills', p.skills.length >= 5],
    ['Add languages', p.languages.length > 0],
    ['Add visa details', !!p.visa.type && !!p.visa.expiry],
    ['Upload your CV', !!p.cvUploaded],
    ['Add a profile photo', !!p.photo],
  ];
  const done = checks.filter(c => c[1]).length;
  return { pct: Math.round(done / checks.length * 100), missing: checks.filter(c => !c[1]).map(c => c[0]) };
}

function notifications() {
  const out = [];
  state.applied.filter(a => a.status === 'Interview').forEach(a =>
    out.push({ key: 'int-' + a.jobId, kind: 'interview', text: `Interview stage: ${jobById(a.jobId).title} at ${jobById(a.jobId).company}`, go: 'jobs' }));
  calItems().filter(i => i.kind === 'expiry' && daysUntil(i.date) >= 0 && daysUntil(i.date) <= 60).forEach(i =>
    out.push({ key: 'exp-' + i.id + '-' + i.date, kind: 'expiry', text: `${i.title} — ${relDays(daysUntil(i.date))}`, go: 'tools/calendar' }));
  state.tickets.filter(t => t.status === 'Awaiting you').forEach(t =>
    out.push({ key: 'tkt-' + t.id + '-' + t.thread.length, kind: 'ticket', text: `Support replied on ${t.id}: “${t.subject}”`, go: 'support' }));
  return out;
}

// ---------------------------------------------------------------- nav

// Outline icons (Lucide-style, 24px grid)
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12M7.5 4.27l9 5.15"/>',
  lifebuoy: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="m4.93 4.93 4.24 4.24M14.83 9.17l4.24-4.24M14.83 14.83l4.24 4.24M9.17 14.83l-4.24 4.24"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  calculator: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M16 14v4M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01"/>',
  idcard: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M15 8h2M15 12h2M7 16h10"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  cap: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  fileSearch: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><circle cx="11.5" cy="14.5" r="2.5"/><path d="M13.3 16.3 15 18"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
  xCircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  bank: '<path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8M12 17.5v-11"/>',
  scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  pound: '<path d="M18 7c0-5.33-8-5.33-8 0v13M6 13h8M6 20h12"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"/>',
  note: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  circle: '<circle cx="12" cy="12" r="10"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  rotate: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
};
// small inline icon that sits on the text baseline
const ii = (name, size = 15) => icon(name, size, 'ii');

// Design K — soft aurora tints for icons and covers
const TINTS = ['peach', 'sun', 'teal', 'sky'];
const SERVICE_ICONS = { Immigration: 'idcard', Recruitment: 'users', Mortgage: 'home', Insurance: 'shield', Banking: 'bank', 'Tax & Accounting': 'receipt', Accommodation: 'key', Qualifications: 'award', All: 'grid' };
const COURSE_LOOK = { Healthcare: ['teal', 'heart'], Settlement: ['sky', 'key'], Careers: ['peach', 'briefcase'], Digital: ['sun', 'monitor'] };
// Semantic accent hints for themes with a secondary palette (Iris Spectrum):
// elements get data-tone="purple|teal|amber|navy|magenta|lilac"; other themes ignore it.
const TONE = {
  tool: { calendar: 'purple', taxman: 'amber', visa: 'teal', ilr: 'navy', quiz: 'magenta' },
  service: { Immigration: 'purple', Recruitment: 'teal', Mortgage: 'navy', Insurance: 'lilac', Banking: 'amber', 'Tax & Accounting': 'magenta', Accommodation: 'teal', Qualifications: 'purple', All: 'purple', Skills: 'teal' },
  sector: { Healthcare: 'teal', Technology: 'purple', Logistics: 'navy', Finance: 'lilac', Hospitality: 'amber', Engineering: 'navy', 'Customer Service': 'magenta' },
  event: { 'Career fair': 'teal', Workshop: 'purple', Networking: 'magenta', Webinar: 'navy' },
};
const tone = t => t ? ` data-tone="${t}"` : '';
const tintIcon = (name, tint, size = 22, t) => `<span class="sx-ic t-${tint}"${tone(t)}>${icon(name, size)}</span>`;
const icon = (name, size = 22, cls = '') =>
  `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

const NAV = [
  ['home', 'Home', 'home'],
  ['jobs', 'Jobs', 'briefcase'],
  ['tools', 'Tools', 'wrench'],
  ['events', 'Events', 'ticket'],
  ['services', 'Services & Skills', 'box'],
  ['support', 'Support', 'lifebuoy'],
];
const TOOL_NAV = [
  ['calendar', 'Calendar', 'calendar'],
  ['taxman', 'Listen to Taxman', 'calculator'],
  ['visa', 'Visa Checker', 'idcard'],
  ['ilr', 'Settlement', 'key'],
  ['quiz', 'Life in the UK', 'book'],
];

let sidebarCollapsed = false;
try { sidebarCollapsed = localStorage.getItem('denizns-sidebar') === 'collapsed'; } catch (e) { /* ignore */ }

function renderNav(route) {
  const p = state.profile;
  const item = (href, label, ico, active) =>
    `<a class="nav-item ${active ? 'active' : ''}" href="#/${href}" title="${label}" ${active ? 'aria-current="page"' : ''}>${icon(ico)}<span>${label}</span></a>`;
  if (!$('#nav').children.length) {
    $('#nav').innerHTML = `<div class="nav-group">${NAV.map(([k, label, ico]) => item(k, label, ico, false)).join('')}</div>`;
    $('#bottom-nav').innerHTML = NAV.map(([k, label, ico]) => `<a href="#/${k}">${icon(ico, 20)}${label.split(' ')[0]}</a>`).join('');
  }
  document.querySelectorAll('#nav .nav-item, #bottom-nav a').forEach(a => {
    const on = a.getAttribute('href') === '#/' + route;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  const n = unseenNotifs().length;
  $('#bell').innerHTML = icon('bell', 22) + (n ? `<span class="badge">${n}</span>` : '');
  $('#bell').setAttribute('aria-label', n ? `Notifications, ${n} new` : 'Notifications');
  $('#user-chip').innerHTML = `<div><b>${esc(p.name)}</b><small>Free Member</small></div><span class="avatar">${initials(p.name)}</span>`;
  $('#user-chip').classList.toggle('active', route === 'profile');
  $('#collapse-btn').innerHTML = icon('chevronLeft', 16);
  $('#support-fab').innerHTML = `${icon('lifebuoy', 22)}<span>Support</span>`;
  $('#support-fab').setAttribute('aria-label', 'Support');
  $('#support-fab').classList.toggle('hidden', route === 'support');
  document.body.classList.toggle('collapsed', sidebarCollapsed);
}

// ================================================================ HOME

// Design K — segmented progress ring (done = teal, current = coral, to-do = faint)
function homeRing(size, n, cur, label) {
  const r = size / 2 - 14, C = 2 * Math.PI * r, gap = n > 6 ? 5 : 8, seg = C / n - gap;
  return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label)}">${Array.from({ length: n }, (_, i) =>
    `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="12" stroke-linecap="round" class="${i < cur ? 'kr-d' : i === cur ? 'kr-n' : 'kr-t'}" stroke-dasharray="${seg.toFixed(1)} ${(C - seg).toFixed(1)}" stroke-dashoffset="${(-(i * (seg + gap)) + C / 4).toFixed(1)}"/>`).join('')}</svg>`;
}

function viewHome() {
  const p = state.profile;
  const first = p.name.split(' ')[0];
  const hr = new Date().getHours();
  const greet = ['morning', 'afternoon', 'evening'][hr < 12 ? 0 : hr < 18 ? 1 : 2];
  const strength = profileStrength();
  const upcoming = calItems().filter(i => daysUntil(i.date) >= 0 && !(i.kind === 'task' && i.done)).slice(0, 5);
  const soon = calItems().filter(i => daysUntil(i.date) >= 0 && daysUntil(i.date) <= 30).length;
  const recJobs = JOBS.filter(j => j.sector === 'Healthcare' && !state.applied.some(a => a.jobId === j.id)).slice(0, 3);
  const nextEvents = EVENTS.filter(e => daysUntil(e.date) >= 0).slice(0, 4);
  const visaDays = daysUntil(p.visa.expiry);
  const openTickets = state.tickets.filter(t => t.status !== 'Resolved').length;

  // Ring: furthest-along application in the pipeline, or profile strength if none
  const lead = state.applied
    .map(a => ({ a, i: PIPE.indexOf(a.status), j: jobById(a.jobId) }))
    .filter(x => x.i >= 0 && x.j).sort((x, y) => y.i - x.i)[0];
  const ring = lead
    ? { n: PIPE.length, cur: lead.i, small: `Stage ${lead.i + 1} of ${PIPE.length}`, big: PIPE[lead.i], next: `Next: ${PIPE[lead.i + 1] || 'Start work'}`, label: `${lead.j.title} at ${lead.j.company}: stage ${lead.i + 1} of ${PIPE.length}, ${PIPE[lead.i]}` }
    : { n: 10, cur: Math.round(strength.pct / 10), small: 'Profile strength', big: `${strength.pct}%`, next: strength.missing[0] ? `Next: ${strength.missing[0]}` : 'All-star profile', label: `Profile strength ${strength.pct}%` };

  // Next step: an interview in progress, otherwise the next calendar date
  const interview = lead && lead.a.status === 'Interview' ? lead : null;
  const nxt = upcoming[0];
  const nextStep = interview
    ? `<b>Interview with ${esc(interview.j.company)}</b><span>${esc(interview.a.note || interview.j.title)}</span><a class="btn" href="#/jobs" data-action="jobs-tab" data-tab="applied">View application</a>`
    : nxt
      ? `<b>${esc(nxt.title)}</b><span>${fmt(nxt.date, { weekday: 'long', day: 'numeric', month: 'short' })} · ${relDays(daysUntil(nxt.date))}</span><a class="btn" href="#/tools/calendar">Open calendar</a>`
      : `<b>Apply for your best matches</b><span>New roles are added every day.</span><a class="btn" href="#/jobs">See jobs</a>`;

  return `
  <div class="kd">
    <section class="kd-hero">
      <div class="kd-hi">
        <p class="kd-date">${fmt(todayISO, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1>Good ${greet},<br>${esc(first)}</h1>
        <p>Here’s what’s happening in your UK journey.</p>
      </div>
      <div class="kd-ring">${homeRing(240, ring.n, ring.cur, ring.label)}
        <div class="kd-rc"><small>${ring.small}</small><b>${esc(ring.big)}</b><span>${esc(ring.next)}</span></div>
      </div>
      <div class="kd-next glass"><p class="kd-k">Your next step</p>${nextStep}</div>
    </section>

    <section class="kd-strip">
      <div class="kd-visa">
        <div><small>Visa status</small><b>${esc(p.visa.type)}</b></div>${expiryChip(p.visa.expiry)}
        <p>${visaDays >= 0 ? `${visaDays} days remaining · expires ${fmt(p.visa.expiry)}` : 'Expired'} · <button class="btn link small" data-action="go-service" data-cat="Immigration">Talk to an adviser</button></p>
      </div>
      <div class="kd-prof glass">
        <div class="t"><b>Complete your profile</b><small>${strength.missing.length ? `Next: ${strength.missing.slice(0, 2).join(' · ')}` : 'All-star profile — nice work!'}</small></div>
        <div class="kd-pb"><div class="progress"><div style="width:${strength.pct}%"></div></div><b>${strength.pct}%</b></div>
        <a href="#/profile" class="btn sm">Complete profile</a>
      </div>
    </section>

    <div class="kd-stats">
      <a class="stat-card"${tone('purple')} href="#/jobs" data-action="jobs-tab" data-tab="saved"><div class="num c-ink">${state.saved.length}</div><div class="lbl">Saved jobs</div></a>
      <a class="stat-card"${tone('teal')} href="#/jobs" data-action="jobs-tab" data-tab="applied"><div class="num c-blue">${state.applied.length}</div><div class="lbl">Applications in progress</div></a>
      <a class="stat-card"${tone('navy')} href="#/tools/calendar"><div class="num c-amber">${soon}</div><div class="lbl">Dates in the next 30 days</div></a>
      <a class="stat-card"${tone('amber')} href="#/support"><div class="num c-green">${openTickets}</div><div class="lbl">Open support tickets</div></a>
    </div>

    <div class="kd-grid">
      <section class="glass kd-card">
        <div class="kd-ch"><h2>Upcoming events</h2><a href="#/events">View all ${icon('arrowRight', 14)}</a></div>
        ${nextEvents.map(e => `
          <div class="kd-ev">
            <div class="date-badge"><small>${fmt(e.date, { month: 'short' })}</small><b>${parseD(e.date).getDate()}</b></div>
            <span><b>${esc(e.title)}</b><small>${fmt(e.date, { weekday: 'short' })}, ${esc(e.time)} · ${esc(e.city)}</small></span>
            ${state.registered.includes(e.id) ? '<em>Registered</em>' : `<button class="btn sm subtle" data-action="register-event" data-id="${e.id}">Register</button>`}
          </div>`).join('') || '<p class="muted small">No upcoming events.</p>'}
      </section>

      <section class="glass kd-card">
        <div class="kd-ch"><h2>Jobs for you</h2><a href="#/jobs">See all ${icon('arrowRight', 14)}</a></div>
        ${recJobs.map(j => `
          <div class="kd-job">
            <a href="#/jobs" data-action="open-job" data-id="${j.id}"><b>${esc(j.title)}</b><small>${esc(j.company)} · ${esc(j.location)}</small></a>
            ${j.sponsor ? '<span class="kd-vs">Visa sponsor</span>' : '<span></span>'}
            <button class="btn sm" data-action="open-job" data-id="${j.id}">View</button>
          </div>`).join('') || '<p class="muted small">You have applied to every match.</p>'}
      </section>

      <section class="glass kd-card kd-help">
        <div class="kd-ch"><h2>${icon('mail', 18)} Need help?</h2></div>
        <p>Contact our support team about your account, applications, events or a service provider.</p>
        <button class="btn" data-action="new-ticket">${icon('ticket', 16)} Create support ticket</button>
        <a class="btn ghost" href="#/support">${icon('lifebuoy', 16)} Help &amp; FAQs</a>
      </section>

      <section class="glass kd-card">
        <div class="kd-ch"><h2>Coming up</h2><a href="#/tools/calendar">Calendar ${icon('arrowRight', 14)}</a></div>
        ${upcoming.map(i => `
          <div class="kd-ev">
            <div class="date-badge ${i.kind}"><small>${fmt(i.date, { month: 'short' })}</small><b>${parseD(i.date).getDate()}</b></div>
            <span><b>${esc(i.title)}</b><small>${relDays(daysUntil(i.date))}</small></span><span></span>
          </div>`).join('') || '<p class="muted small">Nothing coming up.</p>'}
      </section>

      <section class="glass kd-card kd-wide">
        <div class="kd-ch"><h2>Quick access</h2><a href="#/tools">All tools ${icon('arrowRight', 14)}</a></div>
        <div class="kd-quick">
          <button data-action="go-tool" data-tool="taxman"${tone('amber')}>${icon('calculator', 20)}<b>Listen to Taxman</b><small>Take-home pay calculator</small></button>
          <button data-action="go-tool" data-tool="visa"${tone('teal')}>${icon('idcard', 20)}<b>UK Visa Checker</b><small>See routes you may qualify for</small></button>
          <button data-action="go-service" data-cat="Mortgage"${tone('navy')}>${icon('home', 20)}<b>Mortgages</b><small>Brokers for visa holders</small></button>
          <button data-action="go-tool" data-tool="ilr"${tone('purple')}>${icon('key', 20)}<b>Settlement</b><small>Track your ILR timeline</small></button>
        </div>
      </section>
    </div>

  </div>`;
}

// ================================================================ PROFILE

function viewProfile() {
  const p = state.profile;
  const strength = profileStrength();
  return `
  <div class="grid g-main-side">
    <div class="stack">
      <div class="card flush">
        <div class="cover"></div>
        <div class="profile-top">
          <button class="btn sm subtle edit-cover" data-action="edit-intro">${ii('pencil', 14)} Edit intro</button>
          <div class="avatar lg">${initials(p.name)}</div>
          <h1 style="margin-top:12px;margin-bottom:2px">${esc(p.name)}</h1>
          <p style="font-size:1.02rem;margin-bottom:4px">${esc(p.headline)}</p>
          <p class="muted small meta-line"><span>${ii('pin')} ${esc(p.location)}</span><span>${ii('globe')} ${esc(p.nationality)}</span><span>${ii('mail')} ${esc(p.email)}</span><span>${ii('phone')} ${esc(p.phone)}</span></p>
          <div class="chips" style="margin:10px 0 14px">
            <span class="chip brand">${ii('idcard', 14)} ${esc(p.visa.type)}</span>
            ${expiryChip(p.visa.expiry)}
          </div>
          ${state.openToWork ? `
          <div style="background:var(--ok-50);border-radius:10px;padding:12px 14px;margin-bottom:14px">
            <b style="color:var(--ok)">Open to opportunities</b>
            <div class="small">${p.openTo.map(esc).join(' · ')}</div>
          </div>` : ''}
          <div class="chips" style="gap:8px">
            <button class="btn" data-action="toggle-open">${state.openToWork ? 'Pause job alerts' : 'Open to opportunities'}</button>
            <button class="btn ghost" data-action="add-section">+ Add section</button>
            <button class="btn ghost" data-action="upload-cv">${p.cvUploaded ? `${ii('check')} CV uploaded` : 'Upload CV'}</button>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h2>About</h2><button class="icon-sm" data-action="edit-about" title="Edit" aria-label="Edit about">${icon('pencil', 16)}</button></div>
        <p style="white-space:pre-line;margin:0">${esc(p.about) || '<span class="muted">Tell employers about yourself.</span>'}</p>
      </div>

      ${sectionCard('experience', 'Experience', p.experience, x => `
        <div class="org-logo">${initials(x.org)}</div>
        <div><b>${esc(x.title)}</b><div>${esc(x.org)}</div>
          <div class="small muted">${fmtMonth(x.from)} – ${fmtMonth(x.to)} · ${esc(x.place)}</div>
          ${x.desc ? `<p class="small" style="margin-top:6px">${esc(x.desc)}</p>` : ''}</div>`)}

      ${sectionCard('education', 'Education', p.education, x => `
        <div class="org-logo">${icon('cap', 22)}</div>
        <div><b>${esc(x.school)}</b><div>${esc(x.degree)}</div><div class="small muted">${esc(x.from)} – ${esc(x.to)}</div></div>`)}

      ${sectionCard('certifications', 'Licences & certifications', p.certifications, x => `
        <div class="org-logo">${icon('award', 22)}</div>
        <div><b>${esc(x.name)}</b><div class="small">${esc(x.issuer)}</div>
          <div class="small muted" style="margin-bottom:4px">Issued ${fmtMonth(x.issued)}</div>${expiryChip(x.expiry)}</div>`)}

      <div class="card">
        <div class="card-head"><h2>Skills</h2><button class="icon-sm" data-action="edit-list" data-key="skills" title="Edit" aria-label="Edit skills">${icon('pencil', 16)}</button></div>
        <div class="chips">${p.skills.map(s => `<span class="chip brand">${esc(s)}</span>`).join('')}</div>
      </div>
      <div class="card">
        <div class="card-head"><h2>Languages</h2><button class="icon-sm" data-action="edit-list" data-key="languages" title="Edit" aria-label="Edit languages">${icon('pencil', 16)}</button></div>
        <div class="chips">${p.languages.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>
      </div>
    </div>

    <aside class="stack">
      <div class="card">
        <div class="card-head"><h3>Profile strength</h3><b style="color:var(--accent)">${strength.pct}%</b></div>
        <div class="progress"><div style="width:${strength.pct}%"></div></div>
        <ul class="small" style="margin:10px 0 0;padding-left:18px">${strength.missing.map(m => `<li>${m}</li>`).join('') || '<li>Complete!</li>'}</ul>
      </div>
      <div class="card">
        <h3>Right-to-work documents</h3>
        <p class="small muted">Stored securely. Only shared when you choose.</p>
        ${[
          ['Passport', 'Verified', 'ok'],
          ['eVisa (UKVI account)', 'Linked', 'ok'],
          ['Right to Work share code', daysUntil('2026-10-21') <= 30 ? 'Expiring soon' : 'Valid', daysUntil('2026-10-21') <= 30 ? 'warn' : 'ok'],
          ['Enhanced DBS', 'On Update Service', 'ok'],
          ['CV', p.cvUploaded ? 'Uploaded' : 'Missing', p.cvUploaded ? 'ok' : 'bad'],
        ].map(([n, s, c]) => `<div class="list-row"><span style="flex:1">${n}</span><span class="chip ${c}">${s}</span></div>`).join('')}
      </div>
      <div class="card">
        <h3>Who can see my profile?</h3>
        <label class="check"><input type="checkbox" checked disabled> Denizns platform team</label>
        <label class="check"><input type="checkbox" ${state.openToWork ? 'checked' : ''} data-action="toggle-open"> Verified employers & recruiters</label>
        <label class="check"><input type="checkbox" disabled> Service providers (only when I contact them)</label>
      </div>
    </aside>
  </div>`;
}

function sectionCard(key, title, items, renderItem) {
  return `
  <div class="card">
    <div class="card-head"><h2>${title}</h2><button class="icon-sm" data-action="edit-item" data-key="${key}" title="Add" aria-label="Add to ${title}">${icon('plus', 18)}</button></div>
    ${items.length ? items.map(x => `
      <div class="section-item">${renderItem(x)}
        <div class="actions">
          <button class="icon-sm" data-action="edit-item" data-key="${key}" data-id="${x.id}" title="Edit" aria-label="Edit">${icon('pencil', 16)}</button>
          <button class="icon-sm" data-action="delete-item" data-key="${key}" data-id="${x.id}" title="Remove" aria-label="Remove">${icon('trash', 16)}</button>
        </div>
      </div>`).join('') : `<p class="muted small">Nothing added yet.</p>`}
  </div>`;
}

const SECTION_FORMS = {
  experience: x => `<div class="form-grid">
    ${field('title', 'Job title', x.title, { required: true })}${field('org', 'Organisation', x.org, { required: true })}
    ${field('place', 'Location', x.place)}<span></span>
    ${field('from', 'Start', x.from, { type: 'month' })}${field('to', 'End (leave blank if current)', x.to, { type: 'month' })}
    ${field('desc', 'Description', x.desc, { type: 'textarea', full: true })}</div>`,
  education: x => `<div class="form-grid">
    ${field('school', 'School / university', x.school, { required: true, full: true })}
    ${field('degree', 'Qualification', x.degree, { full: true })}
    ${field('from', 'Start year', x.from)}${field('to', 'End year', x.to)}</div>`,
  certifications: x => `<div class="form-grid">
    ${field('name', 'Name', x.name, { required: true, full: true })}
    ${field('issuer', 'Issuing organisation', x.issuer, { full: true })}
    ${field('issued', 'Issued', x.issued, { type: 'month' })}${field('expiry', 'Expiry date', x.expiry, { type: 'date' })}
    <p class="small muted full" style="margin:0">Expiry dates appear automatically in your calendar under Tools.</p></div>`,
};
const SECTION_TITLES = { experience: 'experience', education: 'education', certifications: 'certification' };

// ================================================================ JOBS

function filteredJobs() {
  const f = ui.jobFilters;
  let list = JOBS;
  if (ui.jobsTab === 'saved') list = list.filter(j => state.saved.includes(j.id));
  const q = f.q.toLowerCase();
  return list.filter(j =>
    (!q || [j.title, j.company, j.sector, ...j.tags].join(' ').toLowerCase().includes(q)) &&
    (!f.location || j.location === f.location) &&
    (!f.sector || j.sector === f.sector) &&
    (!f.type || j.type === f.type));
}

function matchInfo(j) {
  const p = state.profile;
  const reasons = [];
  if (j.sector === 'Healthcare' && /health|care|nurs/i.test(p.headline)) reasons.push('Matches your healthcare experience');
  if (p.location.toLowerCase().includes(j.location.toLowerCase())) reasons.push('In your area');
  if (j.tags.some(t => p.skills.join(' ').toLowerCase().includes(t.toLowerCase()))) reasons.push('Uses your skills');
  return reasons;
}

function jobCard(j) {
  const saved = state.saved.includes(j.id);
  const applied = state.applied.some(a => a.jobId === j.id);
  return `
  <div class="job-card ${ui.selectedJob === j.id ? 'selected' : ''}" data-action="select-job" data-id="${j.id}">
    <div class="org-logo"${tone(TONE.sector[j.sector])}>${initials(j.company)}</div>
    <div style="flex:1;min-width:0">
      <h3>${esc(j.title)}</h3>
      <div>${esc(j.company)}</div>
      <div class="job-meta"><span>${ii('pin')} ${esc(j.location)}</span><span>${ii('pound')} ${esc(j.salary)}</span><span>${ii('clock')} ${esc(j.type)}</span></div>
      <div class="chips">
        ${state.sponsorChecks.includes(j.id) ? sponsorChip(j) : ''}
        ${applied ? `<span class="chip brand"${tone('teal')}>Applied</span>` : ''}
        <span class="chip"${j.posted === 0 ? tone('magenta') : ''}>${j.posted === 0 ? 'New today' : `${j.posted}d ago`}</span>
      </div>
    </div>
    <button class="save-btn ${saved ? 'on' : ''}" data-action="toggle-save" data-id="${j.id}" title="${saved ? 'Unsave' : 'Save'}" aria-label="${saved ? 'Remove from saved jobs' : 'Save job'}" aria-pressed="${saved}">${icon('star', 20, saved ? 'fill' : '')}</button>
  </div>`;
}

function jobDetail(j) {
  if (!j) return `<div class="card empty"><div class="ico">${icon('briefcase', 28)}</div>Select a job to see details</div>`;
  const saved = state.saved.includes(j.id);
  const app = state.applied.find(a => a.jobId === j.id);
  const reasons = matchInfo(j);
  return `
  <div class="card job-detail">
    <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px">
      <div class="org-logo"${tone(TONE.sector[j.sector])}>${initials(j.company)}</div>
      <div><b>${esc(j.company)}</b><div class="small muted">${esc(j.sector)}</div></div>
    </div>
    <h2>${esc(j.title)}</h2>
    <div class="job-meta"><span>${ii('pin')} ${esc(j.location)}</span><span>${ii('pound')} ${esc(j.salary)}</span><span>${ii('clock')} ${esc(j.type)}</span></div>
    <div class="chips" style="margin-bottom:14px">${j.tags.map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
    <div class="chips" style="gap:8px">
      ${app ? `<span class="chip brand chip-solid"${tone('teal')} style="padding:8px 14px">${ii('check')} Applied ${fmt(app.date)}</span>` : `<button class="btn accent" data-action="apply" data-id="${j.id}">Apply now</button>`}
      <button class="btn ghost" data-action="toggle-save" data-id="${j.id}">${icon('star', 16, saved ? 'fill' : '')} ${saved ? 'Saved' : 'Save'}</button>
    </div>
    <hr class="divider">
    ${reasons.length ? `<h3>Why this matches you</h3><ul class="small" style="padding-left:18px;margin-top:0">${reasons.map(r => `<li>${r}</li>`).join('')}</ul>` : ''}
    <h3>About the role</h3>
    <p class="small">${esc(j.desc)}</p>
    ${sponsorPanel(j)}
  </div>`;
}

// --- UK Visa Checker (paid, per-role sponsorship check)
const CREDIT_PACKS = [
  { id: 'c1', credits: 1, price: 2.99, label: 'Single check' },
  { id: 'c5', credits: 5, price: 9.99, label: 'Starter', tag: 'Save 33%' },
  { id: 'c15', credits: 15, price: 24.99, label: 'Job hunter', tag: 'Best value' },
];

const sponsorChip = j => j.sponsor
  ? `<span class="chip ok">${ii('check', 13)} Sponsorship available</span>`
  : `<span class="chip bad">${ii('x', 13)} No sponsorship</span>`;

const FREE_CHECKS = 10;
const freeLeft = () => Math.max(0, FREE_CHECKS - (state.freeChecksUsed || 0));

function checkerBar() {
  const n = state.credits, free = freeLeft();
  return `
  <div class="checker-bar">
    <div class="checker-ico">${icon('idcard', 22)}</div>
    <div class="checker-text">
      <b>UK Visa Checker</b>
      <div class="small muted">Find out whether a role offers visa sponsorship · first ${FREE_CHECKS} checks free, then 1 credit per job</div>
    </div>
    <span class="free-pill" title="Free checks remaining">${free} of ${FREE_CHECKS} free left</span>
    <span class="credit-pill">${n} credit${n === 1 ? '' : 's'}</span>
    <button class="btn sm" data-action="buy-credits">Buy credits</button>
  </div>`;
}

function sponsorPanel(j) {
  if (state.sponsorChecks.includes(j.id)) {
    return `<div class="checker-result ${j.sponsor ? 'yes' : 'no'}">
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:6px"><b>UK Visa Checker result</b>${sponsorChip(j)}</div>
      <p class="small" style="margin:0">${j.sponsor
        ? `${esc(j.company)} holds a Home Office sponsor licence and has confirmed this role is open to candidates who need sponsorship.`
        : `${esc(j.company)} is not offering visa sponsorship for this role. You'd need your own right to work in the UK.`}</p>
    </div>`;
  }
  return `<div class="checker-result">
    <div style="display:flex;gap:12px;align-items:center">
      <div class="checker-ico">${icon('idcard', 20)}</div>
      <div style="flex:1"><b>Is this role sponsored?</b><div class="small muted">Check with the UK Visa Checker · ${freeLeft() ? `free (${freeLeft()} left)` : '1 credit'}</div></div>
      <button class="btn sm" data-action="check-sponsor" data-id="${j.id}">Check</button>
    </div>
  </div>`;
}

const PIPE = ['Applied', 'Under review', 'Interview', 'Offer'];
const APPLIED_FILTERS = [
  ['All', 'grid', ''], ['Applied', 'clock', 'c-amber'], ['Under review', 'fileSearch', 'c-amber'],
  ['Interview', 'calendar', 'c-blue'], ['Offer', 'award', 'c-green'], ['Withdrawn', 'xCircle', 'c-red'],
];

function appliedList() {
  const apps = state.applied;
  const count = s => s === 'All' ? apps.length : apps.filter(a => a.status === s).length;
  const f = ui.appliedFilter || 'All';
  const stats = [['All', 'Total applications', 'c-ink'], ['Under review', 'Under review', 'c-amber'], ['Interview', 'Interviews', 'c-blue'], ['Offer', 'Offers', 'c-green']];
  const list = f === 'All' ? apps : apps.filter(a => a.status === f);
  return `
  <div class="grid g-4" style="margin-bottom:22px">
    ${stats.map(([k, l, c]) => `<button class="stat-card ${f === k ? 'active' : ''}" data-action="applied-filter" data-f="${k}"><div class="num ${c}">${count(k)}</div><div class="lbl">${l}</div></button>`).join('')}
  </div>
  <div class="tabs">
    ${APPLIED_FILTERS.map(([k, ico, c]) => `<button class="${f === k ? 'active' : ''}" data-action="applied-filter" data-f="${k}"><span class="${f === k ? '' : c}" style="display:inline-flex">${icon(ico, 18)}</span>${k} <span class="count">${count(k)}</span></button>`).join('')}
  </div>
  ${!list.length ? `<div class="card empty" style="padding:70px 20px"><div style="color:var(--slate)">${icon('briefcase', 52)}</div>
    <div style="font-size:1.1rem;color:var(--ink);font-weight:500;margin-top:10px">No applications found</div>
    <p class="muted">Start applying to jobs</p><button class="btn sm" data-action="jobs-tab" data-tab="all">Browse jobs</button></div>` : ''}
  <div class="grid g-2">${list.map(a => {
    const j = jobById(a.jobId);
    const step = PIPE.indexOf(a.status);
    return `
    <div class="card">
      <div style="display:flex;gap:12px">
        <div class="org-logo"${tone(TONE.sector[j.sector])}>${initials(j.company)}</div>
        <div style="flex:1;min-width:0"><b>${esc(j.title)}</b><div class="small">${esc(j.company)} · ${esc(j.location)}</div>
          <div class="small muted">Applied ${fmt(a.date)}</div></div>
        <span class="chip ${a.status === 'Interview' || a.status === 'Offer' ? 'ok' : a.status === 'Withdrawn' ? 'bad' : 'brand'}">${a.status}</span>
      </div>
      ${a.status !== 'Withdrawn' ? `<div class="pipeline">${PIPE.map((s, i) => `<div class="${i <= step ? 'done' : ''}">${s}</div>`).join('')}</div>` : ''}
      ${a.note ? `<p class="small" style="margin:8px 0 0;background:var(--bg);padding:8px 10px;border-radius:8px">${ii('note', 14)} ${esc(a.note)}</p>` : ''}
      <div class="chips" style="margin-top:12px;gap:8px">
        <button class="btn sm subtle" data-action="open-job" data-id="${j.id}">View job</button>
        ${a.status !== 'Withdrawn' ? `<button class="btn sm ghost" data-action="withdraw" data-id="${j.id}">Withdraw</button>` : ''}
      </div>
    </div>`;
  }).join('')}</div>`;
}

function viewJobs() {
  const uniq = k => [...new Set(JOBS.map(j => j[k]))].sort();
  const f = ui.jobFilters;
  const opt = (k, label) => `<select data-filter="${k}"><option value="">${label}</option>${uniq(k).map(v => `<option ${f[k] === v ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
  return `
  <div class="page-head"><div><h1>Jobs</h1><p>Roles from employers across the UK.</p></div></div>
  ${checkerBar()}
  <div class="tabs">
    <button class="${ui.jobsTab === 'all' ? 'active' : ''}" data-action="jobs-tab" data-tab="all">${icon('grid', 18)} All jobs <span class="count">${JOBS.length}</span></button>
    <button class="${ui.jobsTab === 'saved' ? 'active' : ''}" data-action="jobs-tab" data-tab="saved">${icon('star', 18)} Saved jobs <span class="count">${state.saved.length}</span></button>
    <button class="${ui.jobsTab === 'applied' ? 'active' : ''}" data-action="jobs-tab" data-tab="applied">${icon('send', 18)} Applied jobs <span class="count">${state.applied.length}</span></button>
  </div>
  ${ui.jobsTab === 'applied' ? appliedList() : `
  <div class="filters" style="grid-template-columns:2fr 1fr 1fr 1fr">
    <input class="search" type="search" placeholder="Search job title, company or keyword" value="${esc(f.q)}" data-filter="q">
    ${opt('location', 'All locations')}${opt('sector', 'All sectors')}${opt('type', 'All job types')}
  </div>
  <div class="grid g-jobs">
    <div class="card flush" id="job-list"></div>
    <div id="job-detail"></div>
  </div>`}`;
}

function renderJobResults() {
  const list = filteredJobs();
  if (!list.some(j => j.id === ui.selectedJob)) ui.selectedJob = list[0]?.id ?? null;
  $('#job-list').innerHTML = list.length ? list.map(jobCard).join('') :
    `<div class="empty"><div class="ico">${icon('search', 28)}</div>${ui.jobsTab === 'saved' ? 'No saved jobs yet — tap the star on any job to save it.' : 'No jobs match your filters.'}</div>`;
  $('#job-detail').innerHTML = jobDetail(jobById(ui.selectedJob));
}

// ================================================================ TOOLS & SKILLS

const TOOLS = [
  { key: 'calendar', ico: '🗓️', title: 'My calendar', desc: 'Your events, tasks and document expiries in one place' },
  { key: 'taxman', ico: '🧮', title: 'Listen to Taxman', desc: 'Work out your take-home pay, tax and National Insurance' },
  { key: 'visa', ico: '🛂', title: 'UK Visa Checker', desc: 'See which visa routes you may qualify for' },
  { key: 'ilr', ico: '🏡', title: 'Settlement countdown', desc: 'Track your path to Indefinite Leave to Remain' },
  { key: 'quiz', ico: '🇬🇧', title: 'Life in the UK practice', desc: 'Quick quiz to prepare for the test' },
];

function toolBadge(key) {
  if (key === 'calendar') {
    const n = calItems().filter(i => daysUntil(i.date) >= 0 && daysUntil(i.date) <= 30 && !(i.kind === 'task' && i.done)).length;
    return n ? `<span class="chip warn">${n} in the next 30 days</span>` : '';
  }
  return '';
}

function viewTools() {
  const t = TOOLS.find(x => x.key === ui.tool);
  if (!t) {
    return `
    <section class="sx-hero glass sx-hero--slim">
      <div class="sx-hero-text">
        <p class="kd-k">Your toolkit</p>
        <h1>Tools</h1>
        <p>Calculators, checkers and trackers for life and work in the UK.</p>
      </div>
      <div class="sx-stats"><span><b>${TOOLS.length}</b> free tools</span><span><b>${calItems().filter(i => daysUntil(i.date) >= 0 && daysUntil(i.date) <= 30 && !(i.kind === 'task' && i.done)).length}</b> dates in 30 days</span></div>
    </section>
    <div class="sx-grid sx-grid--3">
      ${TOOLS.map((x, i) => `<button class="sx-tile" data-action="select-tool" data-tool="${x.key}">
        ${tintIcon(TOOL_NAV.find(n => n[0] === x.key)[2], TINTS[i % TINTS.length], 24, TONE.tool[x.key])}
        <b>${x.title}</b><small>${x.desc}</small>
        <span class="sx-foot">${toolBadge(x.key) || '<span></span>'}<span class="sx-go">${icon('arrowRight', 16)}</span></span></button>`).join('')}
    </div>`;
  }
  const head = `
    <button class="back" data-action="tools-home">← All tools</button>
    <div class="page-head"><div><h1>${t.title}</h1><p>${t.desc}</p></div>
      ${t.key === 'calendar' ? '<button class="btn" data-action="add-task">+ Add task or reminder</button>' : ''}</div>`;
  if (t.key === 'calendar') {
    return head + `
    <div class="grid g-main-side">
      <div class="card">${calendarHTML()}</div>
      <aside class="stack">${dayAgendaHTML()}${expiriesHTML()}</aside>
    </div>`;
  }
  return head + `<div class="card" id="tool-panel">${toolPanel()}</div>`;
}

function courseStats() {
  const pr = c => state.courses[c.id] ?? 0;
  return {
    done: COURSES.filter(c => pr(c) === 100).length,
    active: COURSES.filter(c => pr(c) > 0 && pr(c) < 100),
    fresh: COURSES.filter(c => pr(c) === 0).length,
    hours: COURSES.reduce((h, c) => h + c.hours, 0),
  };
}

function courseCard(c) {
  const pr = state.courses[c.id] ?? 0;
  const [tint, ico] = COURSE_LOOK[c.tag] || ['teal', 'cap'];
  return `<article class="sx-cc">
    <div class="sx-cover t-${tint}">
      <span class="sx-cover-art">${icon(ico, 92)}</span>
      <span class="sx-cover-ic">${icon(ico, 22)}</span>
      <span class="sx-pill">${esc(c.tag)}</span>
      ${pr === 100 ? `<span class="sx-done">${icon('check', 14)} Completed</span>` : ''}
    </div>
    <div class="sx-cc-body">
      <b>${esc(c.title)}</b>
      <small>${esc(c.provider)}</small>
      <div class="sx-meta"><span>${esc(c.level)}</span><span>${icon('clock', 14)} ${c.hours}h</span></div>
      <div class="kd-pb"><div class="progress"><div style="width:${pr}%"></div></div><b>${pr}%</b></div>
      <div class="sx-cc-foot">
        <span class="small muted">${pr === 100 ? 'Certificate earned' : pr ? 'In progress' : 'Not started'}</span>
        ${pr === 100 ? '<span class="chip ok">Certificate</span>' : `<button class="btn sm ${pr ? '' : 'ghost'}" data-action="course" data-id="${c.id}">${pr ? 'Continue' : `${icon('play', 12)} Start`}</button>`}
      </div>
    </div>
  </article>`;
}

function coursesHTML() {
  const tags = ['All', ...new Set(COURSES.map(c => c.tag))];
  const tag = tags.includes(ui.courseTag) ? ui.courseTag : 'All';
  const list = COURSES.filter(c => tag === 'All' || c.tag === tag);
  return `
  <div class="sx-filters" role="group" aria-label="Filter courses by topic">
    ${tags.map(t => `<button class="sx-chip ${t === tag ? 'on' : ''}" data-action="course-tag" data-tag="${t}" aria-pressed="${t === tag}">${t}${t === 'All' ? '' : ` <i>${COURSES.filter(c => c.tag === t).length}</i>`}</button>`).join('')}
  </div>
  <div class="sx-courses">${list.map(courseCard).join('')}</div>`;
}

function calendarHTML() {
  const m = ui.calMonth;
  const first = new Date(m.getFullYear(), m.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - ((first.getDay() + 6) % 7)); // back to Monday
  const items = calItems();
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    if (i >= 35 && d.getMonth() !== m.getMonth()) break;
    const ds = iso(d);
    const dayItems = items.filter(x => x.date === ds);
    cells.push(`<div class="cal-cell ${d.getMonth() !== m.getMonth() ? 'other' : ''} ${ds === todayISO ? 'today' : ''} ${ds === ui.selDay ? 'sel' : ''}" data-action="sel-day" data-date="${ds}">
      <span class="dnum">${d.getDate()}</span>
      ${dayItems.slice(0, 3).map(x => `<span class="pill ${x.kind} ${x.done ? 'done' : ''}" title="${esc(x.title)}">${esc(x.title)}</span>`).join('')}
      ${dayItems.length > 3 ? `<span class="small muted">+${dayItems.length - 3} more</span>` : ''}
    </div>`);
  }
  return `
  <div class="cal-head">
    <div style="display:flex;align-items:center;gap:8px">
      <button class="btn sm subtle" data-action="cal-nav" data-dir="-1">‹</button>
      <h2 style="margin:0;min-width:150px;text-align:center">${m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>
      <button class="btn sm subtle" data-action="cal-nav" data-dir="1">›</button>
      <button class="btn sm ghost" data-action="cal-nav" data-dir="0">Today</button>
    </div>
    <div class="legend"><span><i style="background:var(--event)"></i>Events</span><span><i style="background:var(--warn)"></i>Tasks</span><span><i style="background:var(--bad)"></i>Expiries</span></div>
  </div>
  <div class="cal-grid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dow">${d}</div>`).join('')}${cells.join('')}</div>`;
}

function agendaRow(i) {
  return `<div class="list-row">
    ${i.kind === 'task' ? `<input type="checkbox" ${i.done ? 'checked' : ''} data-action="toggle-task" data-id="${i.id}">` : `<span class="chip ${i.kind === 'expiry' ? 'bad' : 'event'}" style="padding:4px 6px">${icon(i.kind === 'expiry' ? 'clock' : 'calendar', 14)}</span>`}
    <div style="flex:1;min-width:0;${i.done ? 'text-decoration:line-through;opacity:.6' : ''}"><div class="small"><b>${esc(i.title)}</b></div><div class="small muted">${fmt(i.date)}${i.derived ? ' · auto-added' : ''}</div></div>
    ${i.derived ? '' : `<button class="icon-sm" data-action="del-task" data-id="${i.id}" title="Remove" aria-label="Remove">${icon('trash', 16)}</button>`}
  </div>`;
}

function dayAgendaHTML() {
  const day = ui.selDay || todayISO;
  const items = calItems().filter(i => i.date === day);
  return `<div class="card">
    <div class="card-head"><h3>${fmt(day, { weekday: 'long', day: 'numeric', month: 'long' })}</h3><button class="btn sm subtle" data-action="add-task" data-date="${day}">+ Add</button></div>
    ${items.map(agendaRow).join('') || '<p class="small muted" style="margin:0">Nothing scheduled.</p>'}
  </div>`;
}

function expiriesHTML() {
  const items = calItems().filter(i => daysUntil(i.date) >= 0 && (i.kind !== 'task' || !i.done)).slice(0, 6);
  return `<div class="card"><h3>Next up</h3>${items.map(agendaRow).join('')}</div>`;
}

// --- Listen to Taxman (2026/27 rUK rates; estimate only)
function takeHome({ amount, period, hours, pension, code }) {
  const gross = { year: amount, month: amount * 12, week: amount * 52, hour: amount * hours * 52 }[period] || 0;
  const pen = gross * (pension || 0) / 100;
  const taxable = gross - pen;
  const c = String(code || '').trim().toUpperCase();
  let pa = 12570;
  const m = /^(\d{1,5})[LMNT]$/.exec(c);
  if (m) pa = +m[1] * 10;
  if (c === '0T' || c === 'BR') pa = 0;
  if (taxable > 100000) pa = Math.max(0, pa - (taxable - 100000) / 2);
  const ti = Math.max(0, taxable - pa);
  let tax;
  if (c === 'BR') tax = taxable * 0.2;
  else tax = Math.min(ti, 37700) * 0.2 + Math.max(0, Math.min(ti, 125140) - 37700) * 0.4 + Math.max(0, ti - 125140) * 0.45;
  const ni = Math.max(0, Math.min(gross, 50270) - 12570) * 0.08 + Math.max(0, gross - 50270) * 0.02;
  return { gross, pen, tax, ni, net: gross - pen - tax - ni };
}

function taxResultHTML() {
  const r = takeHome(ui.tax);
  if (!r.gross) return '<p class="muted">Enter your pay to see your take-home.</p>';
  const row = (l, v, cls = '') => `<div class="result-row ${cls}"><span>${l}</span><span>${money(v)}</span><span>${money(v / 12)}</span><span>${money(v / 52)}</span></div>`;
  const pct = v => (v / r.gross * 100).toFixed(1);
  return `
  <div class="result-box">
    <div class="result-row" style="font-weight:700;color:var(--ink-3);font-size:.78rem;text-transform:uppercase"><span></span><span>Year</span><span>Month</span><span>Week</span></div>
    ${row('Gross pay', r.gross)}${row('Pension', -r.pen)}${row('Income Tax', -r.tax)}${row('National Insurance', -r.ni)}${row('Take-home pay', r.net, 'total')}
    <div style="display:flex;height:14px;border-radius:99px;overflow:hidden;margin-top:14px">
      <div style="width:${pct(r.net)}%;background:var(--brand)" title="Take-home"></div>
      <div style="width:${pct(r.tax)}%;background:var(--accent)" title="Tax"></div>
      <div style="width:${pct(r.ni)}%;background:#f4a261" title="NI"></div>
      <div style="width:${pct(r.pen)}%;background:#9bb5bc" title="Pension"></div>
    </div>
    <div class="legend" style="margin-top:8px"><span><i style="background:var(--brand)"></i>Take-home ${pct(r.net)}%</span><span><i style="background:var(--accent)"></i>Tax ${pct(r.tax)}%</span><span><i style="background:#f4a261"></i>NI ${pct(r.ni)}%</span><span><i style="background:#9bb5bc"></i>Pension ${pct(r.pen)}%</span></div>
  </div>
  ${/^(BR|0T|D0|D1|NT|K)/i.test(String(ui.tax.code).trim()) || /[XW]|M1/i.test(ui.tax.code) ? '<p class="notice" style="margin-top:12px">This tax code is often an <b>emergency</b> or special code. If you think it\'s wrong, you may be overpaying — a tax adviser in Services can check it for free.</p>' : ''}`;
}

function viewTaxman() {
  const t = ui.tax;
  return `
  <div class="card-head"><h2>Calculator</h2><span class="chip">Tax year 2026/27 · England, Wales & NI</span></div>
  <div class="grid g-2">
    <div class="form-grid" style="align-content:start">
      <label class="field"><span>Your pay (£)</span><input type="number" min="0" step="any" value="${t.amount}" data-tax="amount"></label>
      <label class="field"><span>Per</span><select data-tax="period">${[['year', 'Year'], ['month', 'Month'], ['week', 'Week'], ['hour', 'Hour']].map(([v, l]) => `<option value="${v}" ${t.period === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field"><span>Hours per week</span><input type="number" min="0" step="0.5" value="${t.hours}" data-tax="hours"></label>
      <label class="field"><span>Pension contribution (%)</span><input type="number" min="0" max="100" step="0.5" value="${t.pension}" data-tax="pension"></label>
      <label class="field full"><span>Tax code (from your payslip)</span><input type="text" value="${esc(t.code)}" data-tax="code" placeholder="1257L"></label>
      <p class="small muted full" style="margin:0">Estimate only. Assumes a net-pay pension scheme and no student loan. Scottish income tax rates differ.</p>
    </div>
    <div id="tax-result">${taxResultHTML()}</div>
  </div>`;
}

// --- UK Visa Checker (indicative only)
function visaResults() {
  const v = ui.visa;
  const sal = +v.salary || 0;
  const res = [];
  const add = (route, verdict, cls, why) => res.push({ route, verdict, cls, why });
  if (v.offer === 'yes') {
    if (sal >= 41700) add('Skilled Worker visa', 'Likely eligible', 'ok', 'Your salary meets the general threshold, subject to the role being at an eligible skill level and the going rate for the occupation.');
    else if (sal >= 33400) add('Skilled Worker visa', 'Possibly', 'warn', 'Below the general threshold, but reduced thresholds can apply to new entrants (e.g. under 26, recent graduates), PhD-level roles or immigration salary list roles.');
    else add('Skilled Worker visa', 'Unlikely', 'bad', 'The salary looks below the minimum thresholds for most Skilled Worker roles.');
    if (v.health === 'yes') add('Health and Care Worker visa', 'Possibly', 'warn', 'For eligible health occupations (e.g. nurses, doctors, allied health professionals) with an approved NHS or care employer. Rules for care worker roles have tightened — check with an adviser.');
  } else {
    add('Skilled Worker visa', 'Needs a job offer', 'bad', 'You need a job offer from a Home Office licensed sponsor. Use the UK Visa Checker on the Jobs page to find out whether a role is sponsored.');
  }
  if (v.where === 'in' && v.current === 'student') add('Graduate visa', 'Possibly', 'warn', 'If you have successfully completed an eligible UK degree and apply before your Student visa expires.');
  if (v.talent === 'yes') add('Global Talent visa', 'Worth exploring', 'warn', 'For recognised leaders or emerging leaders in academia/research, arts & culture or digital technology. Requires an endorsement.');
  if (v.where === 'in' && ['sw', 'hcw'].includes(v.current)) {
    const yrs = +v.years || 0;
    if (yrs >= 5) add('Indefinite Leave to Remain', 'Possibly', 'ok', 'You may have the qualifying residence. You will also need Life in the UK and English (B1) — and qualifying periods are under review.');
    else add('Indefinite Leave to Remain', `~${(5 - yrs).toFixed(1)} years to go`, 'brand', 'Under current rules the Skilled Worker route leads to settlement after a qualifying period (currently 5 years, proposed to increase). Track it in the Settlement countdown.');
  }
  return res;
}

function visaResultHTML() {
  return `<div class="stack" style="--gap:10px">
    ${visaResults().map(r => `<div class="card" style="padding:14px 16px;box-shadow:none">
      <div class="card-head" style="margin-bottom:4px"><b>${r.route}</b><span class="chip ${r.cls}">${r.verdict}</span></div>
      <p class="small muted" style="margin:0">${r.why}</p></div>`).join('')}
    <p class="notice">This is an indicative check, not legal advice. Immigration rules change frequently — always confirm with a regulated adviser before applying.</p>
    <button type="button" class="btn" data-action="go-service" data-cat="Immigration">Speak to a regulated immigration adviser</button>
  </div>`;
}

function viewVisa() {
  const v = ui.visa;
  const radio = (k, opts) => `<div class="chips opts" role="radiogroup">${opts.map(([val, label]) => `<label class="chip opt ${v[k] === val ? 'on' : ''}"><input class="sr-only" type="radio" name="visa-${k}" value="${val}" data-visa="${k}" ${v[k] === val ? 'checked' : ''}>${v[k] === val ? ii('check', 13) : ''}${label}</label>`).join('')}</div>`;
  return `
  <div class="card-head"><h2>Answer a few questions</h2><span class="chip nowrap">Indicative only</span></div>
  <div class="grid g-2">
    <div class="stack" style="font-size:.9rem">
      <div><b>Where are you now?</b>${radio('where', [['in', 'In the UK'], ['out', 'Outside the UK']])}</div>
      ${v.where === 'in' ? `<div><b>Your current visa</b>${radio('current', [['student', 'Student'], ['graduate', 'Graduate'], ['sw', 'Skilled Worker'], ['hcw', 'Health & Care Worker'], ['dependant', 'Dependant'], ['other', 'Other']])}</div>` : ''}
      <div><b>Do you have a job offer from a licensed sponsor?</b>${radio('offer', [['yes', 'Yes'], ['no', 'Not yet']])}</div>
      ${v.offer === 'yes' ? `<label class="field"><span>Annual salary offered (£)</span><input type="number" value="${v.salary}" data-visa="salary"></label>
      <div><b>Is it a health or care role (e.g. nurse, doctor)?</b>${radio('health', [['yes', 'Yes'], ['no', 'No']])}</div>` : ''}
      ${v.where === 'in' ? `<label class="field"><span>Years continuously living in the UK on your visa</span><input type="number" step="0.5" min="0" value="${v.years}" data-visa="years"></label>` : ''}
      <div><b>Are you a recognised leader or emerging leader in research, arts or digital tech?</b>${radio('talent', [['yes', 'Yes'], ['no', 'No']])}</div>
    </div>
    <div id="visa-result">${visaResultHTML()}</div>
  </div>`;
}

// --- Settlement countdown
function viewILR() {
  const p = state.profile;
  const start = parseD(p.visa.start);
  const eligible = new Date(start); eligible.setFullYear(start.getFullYear() + 5);
  const applyFrom = new Date(eligible); applyFrom.setDate(eligible.getDate() - 28);
  const total = eligible - start;
  const pct = Math.min(100, Math.max(0, Math.round((TODAY - start) / total * 100)));
  const days = daysUntil(iso(applyFrom));
  return `
  <div class="card-head"><h2>Your progress</h2><span class="chip">Based on a 5-year route</span></div>
  <div class="grid g-2">
    <div>
      <label class="field" style="max-width:260px"><span>Start date of your qualifying visa</span><input type="date" value="${p.visa.start}" data-action-change="ilr-start"></label>
      <div style="margin-top:18px"><div class="progress brand" style="height:14px"><div style="width:${pct}%"></div></div>
      <p class="small muted" style="margin-top:6px">${pct}% of the qualifying period complete</p></div>
      <div class="grid g-2" style="margin-top:8px">
        <div class="card stat"><div class="num">${days > 0 ? days.toLocaleString('en-GB') : 0}</div><div class="lbl">days until you can apply</div></div>
        <div class="card stat"><div class="num" style="font-size:1.1rem">${fmt(iso(applyFrom))}</div><div class="lbl">earliest application date (28 days early)</div></div>
      </div>
    </div>
    <div>
      <h3>Checklist</h3>
      ${[
        ['Continuous residence (no more than 180 days outside the UK in any 12 months)', true],
        ['Pass the Life in the UK test', state.courses.k2 === 100],
        ['English language at B1 or above', true],
        ['Still employed by a sponsor at the required salary', true],
      ].map(([t, ok]) => `<div class="list-row"><span class="tick ${ok ? 'on' : ''}">${icon(ok ? 'checkCircle' : 'circle', 20)}</span><span class="small">${t}<span class="sr-only">${ok ? ' (done)' : ' (to do)'}</span></span></div>`).join('')}
      <p class="notice" style="margin-top:10px">The government has proposed extending the standard qualifying period for settlement. Check the latest rules with an adviser before planning around a date.</p>
    </div>
  </div>`;
}

// --- Life in the UK quiz
const QUIZ = [
  { q: 'What is the capital city of Wales?', o: ['Swansea', 'Cardiff', 'Newport', 'Bangor'], a: 1 },
  { q: 'Whose patron saint\'s day is celebrated on 1 March?', o: ['St George', 'St Andrew', 'St David', 'St Patrick'], a: 2 },
  { q: 'In which year did women get the vote at the same age as men?', o: ['1918', '1928', '1945', '1969'], a: 1 },
  { q: 'Which battle took place in 1066?', o: ['Battle of Hastings', 'Battle of Bannockburn', 'Battle of Waterloo', 'Battle of Britain'], a: 0 },
  { q: 'How many countries make up the United Kingdom?', o: ['Three', 'Four', 'Five', 'Six'], a: 1 },
  { q: 'Who wrote the plays Romeo and Juliet and Hamlet?', o: ['Charles Dickens', 'William Shakespeare', 'Jane Austen', 'Robert Burns'], a: 1 },
];

function viewQuiz() {
  const score = QUIZ.filter((x, i) => ui.quiz[i] === x.a).length;
  return `
  <div class="card-head"><h2>Practice questions</h2>${ui.quizChecked ? `<span class="chip ${score >= 5 ? 'ok' : 'warn'}">Score ${score}/${QUIZ.length}</span>` : ''}</div>
  <div class="grid g-2">
    ${QUIZ.map((x, i) => `<div><b class="small">${i + 1}. ${x.q}</b><div class="chips" style="margin-top:6px">
      ${x.o.map((o, j) => {
        let cls = ui.quiz[i] === j ? 'on' : '';
        if (ui.quizChecked && j === x.a) cls = 'ok';
        else if (ui.quizChecked && ui.quiz[i] === j) cls = 'bad';
        return `<button type="button" class="chip opt ${cls}" aria-pressed="${ui.quiz[i] === j}" data-action="quiz" data-q="${i}" data-o="${j}">${cls === 'ok' ? ii('check', 13) : cls === 'bad' ? ii('x', 13) : cls === 'on' ? ii('check', 13) : ''}${o}</button>`;
      }).join('')}</div></div>`).join('')}
  </div>
  <div class="btn-row">
    <button class="btn" data-action="quiz-check">Check answers</button>
    <button class="btn ghost" data-action="quiz-reset">Reset</button>
    <button class="btn ghost" data-action="course" data-id="k2">Continue full course →</button>
  </div>`;
}

function toolPanel() {
  return { taxman: viewTaxman, visa: viewVisa, ilr: viewILR, quiz: viewQuiz }[ui.tool]();
}

// ================================================================ EVENTS

const TYPE_COLOURS = { 'Career fair': 'var(--accent)', Workshop: 'var(--brand)', Networking: 'var(--event)', Webinar: '#8e5bd8' };

function filteredEvents() {
  const f = ui.eventFilters, q = f.q.toLowerCase();
  return EVENTS.filter(e =>
    (ui.eventsTab === 'all' || state.registered.includes(e.id)) &&
    (!q || [e.title, e.host, e.desc].join(' ').toLowerCase().includes(q)) &&
    (!f.city || e.city === f.city) && (!f.type || e.type === f.type) && (!f.format || e.format === f.format));
}

function eventCards() {
  const list = filteredEvents();
  if (!list.length) return `<div class="card empty" style="grid-column:1/-1"><div class="ico">${icon('calendar', 28)}</div>${ui.eventsTab === 'mine' ? "You haven't registered for any events yet." : 'No events match your filters.'}</div>`;
  return list.map(e => {
    const reg = state.registered.includes(e.id);
    return `<article class="card event-card">
      <div class="ev-top">
        <div class="date-badge"><small>${fmt(e.date, { month: 'short' })}</small><b>${parseD(e.date).getDate()}</b></div>
        <div><h3>${esc(e.title)}</h3><p class="ev-host">${esc(e.host)}</p></div>
      </div>
      <div class="ev-when"><span>${ii('clock', 14)} ${fmt(e.date, { weekday: 'short' })} ${esc(e.time)}</span><span>${e.format === 'Online' ? ii('monitor', 14) + ' Online' : ii('pin', 14) + ' ' + esc(e.city)}</span></div>
      <p class="ev-desc">${esc(e.desc)}</p>
      <div class="ev-foot">
        <span class="chip ev-type"${tone(TONE.event[e.type])}><i style="background:${TYPE_COLOURS[e.type] || 'currentColor'}"></i>${esc(e.type)}</span>
        <span class="chip ev-price ${e.price === 'Free' ? 'ok' : ''}"${e.price === 'Free' ? '' : tone('amber')}>${esc(e.price)}</span>
        <button class="btn sm ${reg ? 'ev-done' : ''}" data-action="register-event" data-id="${e.id}" ${reg ? 'aria-label="Registered — select to manage your place"' : ''}>${reg ? `${ii('check')} Registered` : 'Register'}</button>
      </div>
    </article>`;
  }).join('');
}

function viewEvents() {
  const f = ui.eventFilters;
  const uniq = k => [...new Set(EVENTS.map(e => e[k]))].sort();
  const opt = (k, label) => `<select data-efilter="${k}"><option value="">${label}</option>${uniq(k).map(v => `<option ${f[k] === v ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
  return `
  <div class="page-head"><div><h1>Events</h1><p>Career fairs, workshops, networking and webinars across the UK.</p></div></div>
  <div class="tabs">
    <button class="${ui.eventsTab === 'all' ? 'active' : ''}" data-action="events-tab" data-tab="all">All events <span class="count">${EVENTS.length}</span></button>
    <button class="${ui.eventsTab === 'mine' ? 'active' : ''}" data-action="events-tab" data-tab="mine">My events <span class="count">${state.registered.length}</span></button>
  </div>
  <div class="filters" style="grid-template-columns:2fr 1fr 1fr 1fr">
    <input class="search" type="search" placeholder="Search events" value="${esc(f.q)}" data-efilter="q">
    ${opt('city', 'All locations')}${opt('type', 'All types')}${opt('format', 'Online & in person')}
  </div>
  <div class="grid g-3" id="event-grid">${eventCards()}</div>`;
}

// ================================================================ SERVICES

function enquiriesCard() {
  return `<div class="card">
    <h3>My enquiries</h3>
    ${state.enquiries.length ? state.enquiries.slice().reverse().map(e => {
      const p = provById(e.providerId);
      return `<div class="list-row"><div class="org-logo" style="width:38px;height:38px;font-size:.8rem">${initials(p.name)}</div>
        <div style="flex:1;min-width:0"><div class="small"><b>${esc(p.name)}</b></div><div class="small muted">${esc(e.service)} · ${fmt(e.date)}</div></div>
        <span class="chip ${e.status === 'Sent' ? 'warn' : 'ok'}">${e.status}</span></div>`;
    }).join('') : '<p class="small muted">No enquiries yet.</p>'}
  </div>`;
}

const concernCard = `<div class="card">
  <h3>Not happy with a provider?</h3>
  <p class="small muted">As a neutral platform we'll step in. Raise a ticket and we'll follow up with the provider for you.</p>
  <button class="btn sm ghost" data-action="new-ticket" data-category="Service provider">Raise a concern</button>
</div>`;

function viewServices() {
  const cat = ui.serviceCat;
  if (!cat) {
    const count = k => PROVIDERS.filter(p => p.cat === k).length;
    const cs = courseStats();
    const first = state.profile.name.split(' ')[0];
    return `
    <section class="sx-hero glass">
      <div class="sx-hero-text">
        <p class="kd-k">Marketplace</p>
        <h1>Services &amp; Skills</h1>
        <p>Trusted, regulated providers and courses to grow your career in the UK.</p>
        <div class="sx-stats"><span><b>${PROVIDERS.length}</b> verified providers</span><span><b>${SERVICE_CATEGORIES.length}</b> service areas</span><span><b>${COURSES.length}</b> skills courses</span></div>
      </div>
      <div class="sx-trust">
        ${tintIcon('scale', 'teal', 22)}
        <div><b>A neutral marketplace</b><p>We don't sell these services ourselves and we never rank providers by who pays us. Every provider is checked for the relevant regulation, and your details are only shared when you ask a provider to contact you.</p></div>
      </div>
    </section>

    <div class="sx-sec">
      <div><h2>Services</h2><p>Choose a service to see trusted, regulated providers.</p></div>
      <button class="btn ghost sm" data-action="service-cat" data-cat="All">Browse all ${PROVIDERS.length} providers ${icon('arrowRight', 14)}</button>
    </div>
    <div class="sx-grid">
      ${SERVICE_CATEGORIES.map((c, i) => `<button class="sx-tile" data-action="service-cat" data-cat="${c.key}">
        ${tintIcon(SERVICE_ICONS[c.key] || 'box', TINTS[i % TINTS.length], 22, TONE.service[c.key])}
        <b>${c.key}</b><small>${c.blurb}</small>
        <span class="sx-foot"><span class="sx-count">${count(c.key)} provider${count(c.key) === 1 ? '' : 's'}</span><span class="sx-go">${icon('arrowRight', 16)}</span></span></button>`).join('')}
    </div>

    <div class="sx-sec">
      <div><h2>Skills</h2><p>Short courses from trusted UK providers.</p></div>
      <button class="btn ghost sm" data-action="service-cat" data-cat="Skills">See all ${COURSES.length} courses ${icon('arrowRight', 14)}</button>
    </div>
    <section class="sx-skills glass">
      <div class="sx-skills-lead">
        <div class="sx-ring">${homeRing(150, COURSES.length, cs.done, `${cs.done} of ${COURSES.length} courses completed`)}
          <div class="kd-rc"><b>${cs.done}/${COURSES.length}</b><small>completed</small></div></div>
        <div>
          <p class="kd-k">Skills courses</p>
          <h3>Keep learning, ${esc(first)}</h3>
          <p>${cs.active.length} in progress · ${cs.done} completed · ${cs.hours} hours of learning available</p>
          <button class="btn" data-action="service-cat" data-cat="Skills">${icon('cap', 16)} Open skills courses</button>
        </div>
      </div>
      <div class="sx-skills-list">
        ${(cs.active.length ? cs.active : COURSES.filter(c => (state.courses[c.id] ?? 0) < 100)).slice(0, 3).map(c => {
          const pr = state.courses[c.id] ?? 0;
          const [tint, ico] = COURSE_LOOK[c.tag] || ['teal', 'cap'];
          return `<div class="sx-mini">
            ${tintIcon(ico, tint, 18)}
            <div><b>${esc(c.title)}</b><small>${esc(c.provider)} · ${c.hours}h</small>
              <div class="kd-pb"><div class="progress"><div style="width:${pr}%"></div></div><b>${pr}%</b></div></div>
            <button class="btn sm ${pr ? '' : 'ghost'}" data-action="course" data-id="${c.id}">${pr ? 'Continue' : 'Start'}</button>
          </div>`;
        }).join('') || '<p class="muted small">You have completed every course — well done!</p>'}
      </div>
    </section>

    <div class="grid g-2 sx-bottom">${enquiriesCard()}${concernCard}</div>`;
  }

  if (cat === 'Skills') {
    const cs = courseStats();
    return `
    <button class="back" data-action="services-home">← All services &amp; skills</button>
    <section class="sx-hero glass sx-hero--slim">
      <div class="sx-hero-text">
        <p class="kd-k">Services &amp; Skills</p>
        <h1>Skills courses</h1>
        <p>Courses to grow your career in the UK.</p>
      </div>
      <div class="sx-stats"><span><b>${cs.done}</b> completed</span><span><b>${cs.active.length}</b> in progress</span><span><b>${cs.fresh}</b> not started</span></div>
    </section>
    ${coursesHTML()}`;
  }
  const info = SERVICE_CATEGORIES.find(c => c.key === cat) || { key: 'All services', icon: '✨', blurb: 'Every verified provider on Denizns' };
  const q = ui.serviceQ.toLowerCase();
  const list = PROVIDERS.filter(p => (cat === 'All' || p.cat === cat) &&
    (!q || [p.name, p.cat, p.desc].join(' ').toLowerCase().includes(q)));
  return `
  <button class="back" data-action="services-home">← All services &amp; skills</button>
  <div class="page-head"><div class="sx-head">${tintIcon(SERVICE_ICONS[cat] || 'box', TINTS[Math.max(0, SERVICE_CATEGORIES.findIndex(c => c.key === cat)) % TINTS.length], 22, TONE.service[cat])}<div><h1>${esc(info.key)}</h1><p>${info.blurb}</p></div></div>
    <input type="search" placeholder="Search providers" value="${esc(ui.serviceQ)}" data-sfilter style="max-width:260px"></div>
  <div class="grid g-main-side">
    <div class="grid g-2" style="align-content:start">
      ${list.map(p => `<div class="card provider">
        <div style="display:flex;gap:12px;margin-bottom:8px"><div class="org-logo"${tone(TONE.service[p.cat])}>${initials(p.name)}</div>
          <div><b>${esc(p.name)}</b><div class="small"><span class="stars">★ ${p.rating}</span> <span class="muted">(${p.reviews} reviews)</span></div></div></div>
        <div class="chips" style="margin-bottom:8px"><span class="chip brand">${p.cat}</span><span class="chip ok">${ii('shield', 13)} ${esc(p.regulated)}</span></div>
        <p class="small" style="margin-bottom:6px">${esc(p.desc)}</p>
        <p class="small muted" style="margin:0">${ii('pin')} ${esc(p.area)}</p>
        <div class="foot"><span class="chip accent">${ii('gift', 13)} ${esc(p.offer)}</span><button class="btn sm" data-action="enquire" data-id="${p.id}">Request callback</button></div>
      </div>`).join('') || '<div class="card empty" style="grid-column:1/-1">No providers found.</div>'}
    </div>
    <aside class="stack">${enquiriesCard()}${concernCard}</aside>
  </div>`;
}

// ================================================================ SUPPORT

const TICKET_CATS = ['Account & profile', 'Jobs & applications', 'Service provider', 'Events', 'Technical issue', 'Other'];
const statusChip = s => `<span class="chip ${{ Open: 'brand', 'Awaiting you': 'warn', Resolved: 'ok' }[s] || ''}">${s}</span>`;

function viewSupport() {
  const t = state.tickets.find(x => x.id === ui.ticket) || state.tickets[0];
  return `
  <div class="page-head"><div><h1>Support</h1><p>Questions about the platform, a provider or your account? Our team is here to help.</p></div>
    <button class="btn accent" data-action="new-ticket">+ Raise a ticket</button></div>
  <div class="grid g-side-main" style="grid-template-columns:340px minmax(0,1fr)">
    <div class="card flush">
      <div style="padding:14px 18px;border-bottom:1px solid var(--line)"><b>My tickets</b></div>
      ${state.tickets.map(x => `<div class="ticket-row ${t && t.id === x.id ? 'selected' : ''}" data-action="sel-ticket" data-id="${x.id}">
        <div style="flex:1;min-width:0"><div class="small muted">${x.id} · ${x.category}</div><div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.subject)}</div><div class="small muted">Opened ${fmt(x.created)}</div></div>
        ${statusChip(x.status)}</div>`).join('') || '<div class="empty">No tickets yet.</div>'}
    </div>
    <div class="card">
      ${t ? `
      <div class="card-head" style="align-items:flex-start">
        <div><div class="small muted">${t.id} · ${t.category} · ${t.priority} priority</div><h2 style="margin:2px 0 0">${esc(t.subject)}</h2></div>
        ${statusChip(t.status)}
      </div>
      <hr class="divider">
      <div>${t.thread.map(m => `<div class="msg ${m.from === 'me' ? 'me' : 'them'}"><div class="who">${m.from === 'me' ? 'You' : esc(m.from)} · ${fmtStamp(m.at)}</div>${esc(m.text)}</div>`).join('')}</div>
      ${t.status !== 'Resolved' ? `
      <form id="reply-form" style="margin-top:14px">
        <textarea name="text" placeholder="Write a reply…" style="min-height:70px"></textarea>
        <div style="display:flex;justify-content:space-between;margin-top:8px;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn ghost sm" data-action="resolve-ticket" data-id="${t.id}">Mark as resolved</button>
          <button class="btn sm">Send reply</button>
        </div>
      </form>` : `<div style="text-align:center;margin-top:14px"><p class="small muted">This ticket is resolved.</p><button class="btn sm ghost" data-action="reopen-ticket" data-id="${t.id}">Reopen ticket</button></div>`}` : '<div class="empty">Select a ticket</div>'}
    </div>
  </div>
  <div class="grid g-main-side" style="margin-top:18px">
    <div class="card"><h2>Frequently asked questions</h2>${FAQS.map(f => `<details class="faq"><summary>${f.q}</summary><p>${f.a}</p></details>`).join('')}</div>
    <div class="card"><h3>Other ways to reach us</h3>
      <div class="list-row"><span class="row-ic">${icon('clock', 18)}</span><span class="small">Mon–Fri, 9am–6pm (UK time)</span></div>
      <div class="list-row"><span class="row-ic">${icon('mail', 18)}</span><span class="small">Replies within 1 working day · Urgent within 4 hours</span></div>
      <div class="list-row"><span class="row-ic">${icon('globe', 18)}</span><span class="small">Support available in English, Hindi, Urdu, Malayalam, Tagalog & Arabic</span></div>
    </div>
  </div>`;
}

// ================================================================ router

const VIEWS = { home: viewHome, profile: viewProfile, jobs: viewJobs, tools: viewTools, events: viewEvents, services: viewServices, support: viewSupport };
let currentRoute = null;
let currentHash = null;
let hasRendered = false;

const PAGE_TITLES = { home: 'Home', profile: 'My profile', jobs: 'Jobs', tools: 'Tools', events: 'Events', services: 'Services & Skills', support: 'Support' };
function pageTitle(route, sel) {
  if (route === 'tools' && ui.tool) return `${TOOLS.find(t => t.key === ui.tool).title} · Tools`;
  if (route === 'services' && ui.serviceCat) return `${sel === 'Skills' ? 'Skills courses' : sel === 'All' ? 'All services' : sel} · Services & Skills`;
  return PAGE_TITLES[route];
}

function siteFooter() {
  const link = (href, label) => `<a href="${href}">${label}</a>`;
  const svc = key => `#/services/${encodeURIComponent(key)}`;
  return `
  <footer class="site-foot">
    <div class="sf-main">
      <div class="sf-brand">
        <a class="sf-mark" href="#/home" aria-label="Denizns home"><span class="wm-d">D</span>ENIZNS</a>
        <p>Your one place for UK jobs, career tools, events and trusted services.</p>
        <ul class="sf-meta">
          <li>${ii('shield', 14)} Neutral platform · verified, regulated providers</li>
          <li>${ii('clock', 14)} Support Mon–Fri, 9am–6pm UK · replies within 1 working day</li>
        </ul>
      </div>
      <nav class="sf-links" aria-label="Footer">
        <div><p class="sf-h">Explore</p>
          ${link('#/home', 'Home')}${link('#/jobs', 'Jobs')}${link('#/events', 'Events')}${link('#/tools', 'Tools')}${link('#/services', 'Services &amp; Skills')}</div>
        <div><p class="sf-h">Tools</p>
          ${TOOL_NAV.map(([k, label]) => link(`#/tools/${k}`, esc(label))).join('')}</div>
        <div><p class="sf-h">Services</p>
          ${SERVICE_CATEGORIES.slice(0, 4).map(c => link(svc(c.key), esc(c.key))).join('')}${link(svc('All'), 'All providers')}</div>
        <div><p class="sf-h">Help</p>
          ${link('#/support', 'Support &amp; FAQs')}<a href="#/support" data-action="new-ticket">Raise a ticket</a>${link('#/profile', 'My profile')}<a href="https://denizns.co.uk" target="_blank" rel="noopener">denizns.co.uk</a></div>
      </nav>
    </div>
    <div class="sf-bottom">
      <p>© ${new Date().getFullYear()} Denizns · Prototype with sample data · Denizns doesn’t give immigration advice; regulated providers do.</p>
      <div class="sf-bottom-actions">
        <button type="button" class="sf-text-btn" data-action="reset">Reset demo data</button>
        <button type="button" class="sf-text-btn" data-action="back-to-top">Back to top ${ii('arrowRight', 13)}</button>
      </div>
    </div>
  </footer>`;
}

// ---------------------------------------------------------------- header: popovers, notifications
function unseenNotifs() { const seen = new Set(state.seenNotifs || []); return notifications().filter(n => !seen.has(n.key)); }
function renderNavBadge() {
  const n = unseenNotifs().length;
  $('#bell').innerHTML = icon('bell', 22) + (n ? `<span class="badge">${n}</span>` : '');
  $('#bell').setAttribute('aria-label', n ? `Notifications, ${n} new` : 'Notifications');
}
function openPop(id, btnId) {
  $('#' + id).hidden = false;
  $('#' + btnId).setAttribute('aria-expanded', 'true');
  $('#' + id).querySelector('a, button')?.focus({ preventScroll: true });
}
// Account menu: switch between the portal's designs (themes come from theme.js).
// Each link keeps the current page, e.g. #/jobs stays #/jobs.
function designMenu() {
  const themes = window.DENIZNS_THEMES;
  if (!themes) return '';
  const current = window.DENIZNS_THEME;
  const href = key => {
    const url = new URL(location.href);
    if (key === 'aurora') url.searchParams.delete('theme'); else url.searchParams.set('theme', key);
    return url.pathname + url.search + location.hash;
  };
  return `<hr><p class="um-label">Design</p>
    ${Object.entries(themes).map(([k, t]) => `<a role="menuitemradio" aria-checked="${k === current}" class="um-design" href="${href(k)}">
      <span class="um-sw" style="background:${t.swatch}"></span>${esc(t.label)}${k === current ? icon('check', 16, 'um-on') : ''}</a>`).join('')}
    <a role="menuitem" href="index.html">${icon('grid', 18)} All designs</a>`;
}
function closePops(returnFocus) {
  [['notif-pop', 'bell'], ['user-pop', 'user-chip']].forEach(([id, btn]) => {
    const pop = $('#' + id);
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    $('#' + btn).setAttribute('aria-expanded', 'false');
    if (returnFocus) $('#' + btn).focus();
  });
}

// Routes: #/page or #/page/sub — e.g. #/tools/calendar, #/services/Mortgage
function render() {
  const [r, sub] = location.hash.replace(/^#\/?/, '').split('/');
  const route = VIEWS[r] ? r : 'home';
  const sel = sub ? decodeURIComponent(sub) : null;
  if (route === 'tools' && sel === 'courses') { location.replace('#/services/Skills'); return; }
  if (route === 'tools') ui.tool = TOOLS.some(t => t.key === sel) ? sel : null;
  if (route === 'services') ui.serviceCat = sel === 'All' || sel === 'Skills' || SERVICE_CATEGORIES.some(c => c.key === sel) ? sel : null;
  const changed = location.hash !== currentHash;
  currentHash = location.hash;
  currentRoute = route;
  closePops();
  $('#app').innerHTML = VIEWS[route]() + siteFooter();
  if (route === 'jobs' && ui.jobsTab !== 'applied') renderJobResults();
  renderNav(route);
  document.title = `${pageTitle(route, sel)} · Denizns`;
  if (changed) {
    closeModal(); // a dialog never stays open over a different page (e.g. after the Back button)
    window.scrollTo(0, 0);
    if (hasRendered) $('#app').focus({ preventScroll: true }); // move keyboard / screen-reader focus to the new page
    markPageEnter();
  }
  hasRendered = true;
}

// Flags a freshly navigated page for ~1s so themes can run an entrance
// animation once per navigation (re-renders after an action don't replay it).
let pageEnterTimer = 0;
function markPageEnter() {
  const app = $('#app');
  app.classList.remove('page-enter');
  void app.offsetWidth; // restart the animation if we navigate again quickly
  app.classList.add('page-enter');
  clearTimeout(pageEnterTimer);
  pageEnterTimer = setTimeout(() => app.classList.remove('page-enter'), 1000);
}

function go(route, sub) {
  const h = '#/' + route + (sub ? '/' + encodeURIComponent(sub) : '');
  if (location.hash === h) render();
  else location.hash = h;
}

window.addEventListener('hashchange', render);

// ================================================================ actions

const actions = {
  'close-modal': closeModal,
  'modal-backdrop': (d, el, e) => { if (e.target === el) closeModal(); },

  reset() {
    closePops();
    askConfirm('Reset demo data?', 'This clears your saved jobs, applications, tasks and other changes, and restores the sample data.', 'Reset', () => {
      try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
      state = seedState();
      toast('Demo data reset');
      render();
    });
  },

  // --- profile
  'edit-intro'() {
    const p = state.profile;
    openModal({
      title: 'Edit intro',
      body: `<div class="form-grid">
        ${field('name', 'Full name', p.name, { required: true, full: true })}
        ${field('headline', 'Headline', p.headline, { full: true })}
        ${field('location', 'Location', p.location)}${field('nationality', 'Nationality', p.nationality)}
        ${field('email', 'Email', p.email, { type: 'email' })}${field('phone', 'Phone', p.phone)}
        ${selectField('visaType', 'Visa / immigration status', ['Health and Care Worker visa', 'Skilled Worker visa', 'Graduate visa', 'Student visa', 'Dependant visa', 'Global Talent visa', 'Indefinite Leave to Remain', 'EU Settlement Scheme (settled)', 'British citizen', 'Other'], p.visa.type, { full: true })}
        ${field('visaStart', 'Visa start date', p.visa.start, { type: 'date' })}${field('visaExpiry', 'Visa expiry date', p.visa.expiry, { type: 'date' })}
        ${field('openTo', 'Open to (comma separated)', p.openTo.join(', '), { full: true })}</div>`,
      onSubmit(d) {
        Object.assign(p, { name: d.name, headline: d.headline, location: d.location, nationality: d.nationality, email: d.email, phone: d.phone });
        p.visa = { type: d.visaType, start: d.visaStart, expiry: d.visaExpiry };
        p.openTo = d.openTo.split(',').map(s => s.trim()).filter(Boolean);
        save(); render(); toast('Profile updated');
      },
    });
  },
  'edit-about'() {
    openModal({
      title: 'Edit about', body: field('about', 'Summary', state.profile.about, { type: 'textarea', placeholder: 'Your experience, strengths and what you are looking for' }),
      onSubmit(d) { state.profile.about = d.about; save(); render(); toast('Saved'); },
    });
  },
  'edit-list'({ key }) {
    openModal({
      title: `Edit ${key}`, body: field('v', `${key[0].toUpperCase() + key.slice(1)} (comma separated)`, state.profile[key].join(', '), { type: 'textarea' }),
      onSubmit(d) { state.profile[key] = d.v.split(',').map(s => s.trim()).filter(Boolean); save(); render(); toast('Saved'); },
    });
  },
  'edit-item'({ key, id }) {
    const list = state.profile[key];
    const existing = list.find(x => x.id === id);
    openModal({
      title: `${existing ? 'Edit' : 'Add'} ${SECTION_TITLES[key]}`,
      body: SECTION_FORMS[key](existing || {}),
      onSubmit(d) {
        if (existing) Object.assign(existing, d);
        else list.unshift({ id: uid(key[0]), ...d });
        save(); render(); toast(existing ? 'Updated' : 'Added to your profile');
      },
    });
  },
  'delete-item'({ key, id }) {
    askConfirm('Remove item?', 'Remove this item from your profile?', 'Remove', () => {
      state.profile[key] = state.profile[key].filter(x => x.id !== id);
      save(); render(); toast('Removed');
    });
  },
  'add-section'() {
    openModal({
      title: 'Add to profile',
      body: `<div class="stack">${[['experience', 'briefcase', 'Work experience'], ['education', 'cap', 'Education'], ['certifications', 'award', 'Licence or certification']].map(([k, ic, l]) =>
        `<button type="button" class="cat-tile pick-row" data-action="edit-item" data-key="${k}">${icon(ic, 20)}<b>${l}</b></button>`).join('')}
        <button type="button" class="cat-tile pick-row" data-action="edit-list" data-key="skills">${icon('wrench', 20)}<b>Skills</b></button>
        <button type="button" class="cat-tile pick-row" data-action="edit-list" data-key="languages">${icon('globe', 20)}<b>Languages</b></button></div>`,
    });
  },
  'upload-cv'() {
    openModal({
      title: 'Upload your CV',
      body: `<p class="small muted">PDF or Word, up to 10MB. Employers you apply to will receive this CV.</p>
        <input type="file" name="cv" accept=".pdf,.doc,.docx">
        <p class="small muted" style="margin-top:12px">Don't have a UK-style CV? Try the free <b>Writing a UK-Style CV</b> course in Services &amp; Skills.</p>`,
      submitLabel: 'Upload',
      onSubmit() { state.profile.cvUploaded = true; save(); render(); toast('CV uploaded'); },
    });
  },
  'toggle-open'() {
    state.openToWork = !state.openToWork; save(); render();
    toast(state.openToWork ? 'Verified employers can now find you' : 'Your profile is hidden from employers');
  },

  // --- jobs
  'jobs-tab'({ tab }) { ui.jobsTab = tab; go('jobs'); },
  'applied-filter'({ f }) { ui.appliedFilter = f; render(); },
  'select-job'({ id }) { ui.selectedJob = id; renderJobResults(); if (innerWidth < 1080) $('#job-detail').scrollIntoView({ behavior: 'smooth' }); },
  'open-job'({ id }) { ui.jobsTab = 'all'; ui.jobFilters = { q: '', location: '', sector: '', type: '' }; ui.selectedJob = id; go('jobs'); },
  'toggle-save'({ id }, el, e) {
    e.stopPropagation();
    const i = state.saved.indexOf(id);
    if (i >= 0) state.saved.splice(i, 1); else state.saved.push(id);
    save(); render();
    toast(i >= 0 ? 'Removed from saved jobs' : 'Job saved');
  },
  apply({ id }) {
    const j = jobById(id), p = state.profile;
    openModal({
      title: `Apply — ${esc(j.title)}`,
      body: `<p class="small muted" style="margin-top:0">${esc(j.company)} · ${esc(j.location)}</p>
        <div class="card" style="box-shadow:none;padding:14px;margin-bottom:14px;display:flex;gap:12px;align-items:center">
          <div class="avatar" style="flex:none">${initials(p.name)}</div><div><b>${esc(p.name)}</b><div class="small muted">${esc(p.headline)}</div></div></div>
        <div class="form-grid">
          ${field('email', 'Email', p.email, { type: 'email', required: true })}${field('phone', 'Phone', p.phone, { required: true })}
          ${selectField('cv', 'CV', [p.cvUploaded ? 'My uploaded CV' : 'Generate from my Denizns profile', 'Generate from my Denizns profile'].filter((v, i, a) => a.indexOf(v) === i), '', { full: true })}
          ${field('cover', 'Cover note (optional)', '', { type: 'textarea', full: true, placeholder: 'Why are you interested in this role?' })}
          <label class="check full"><input type="checkbox" name="consent" required> I agree to Denizns sharing my profile, CV and right-to-work status with ${esc(j.company)} for this application.</label>
        </div>`,
      submitLabel: 'Submit application',
      onSubmit() {
        state.applied.unshift({ jobId: id, date: todayISO, status: 'Applied', note: '' });
        save(); render(); toast('Application sent! Track it under Applied jobs');
      },
    });
  },
  'buy-credits'() {
    openModal({
      title: 'Buy UK Visa Checker credits',
      body: `<p class="small muted" style="margin-top:0">${freeLeft() ? `You still have <b>${freeLeft()} free checks</b>. ` : `You've used all ${FREE_CHECKS} free checks. `}Each credit reveals whether one more job offers visa sponsorship. Credits never expire. You have <b>${state.credits}</b>.</p>
        <div class="stack" style="--gap:10px">
          ${CREDIT_PACKS.map((p, i) => `<label class="pack">
            <input type="radio" name="pack" value="${p.id}" ${i === 1 ? 'checked' : ''}>
            <div style="flex:1"><b>${p.credits} credit${p.credits === 1 ? '' : 's'}</b> <span class="small muted">· ${p.label}</span>
              ${p.tag ? `<span class="chip accent" style="margin-left:6px">${p.tag}</span>` : ''}</div>
            <b>£${p.price.toFixed(2)}</b></label>`).join('')}
        </div>
        <p class="notice" style="margin-top:14px">Prototype: no payment is taken. In the live portal this step goes to a secure card checkout.</p>`,
      submitLabel: 'Continue to payment',
      onSubmit(d) {
        const p = CREDIT_PACKS.find(x => x.id === d.pack);
        state.credits += p.credits;
        save(); render(); toast(`${p.credits} credit${p.credits === 1 ? '' : 's'} added — you now have ${state.credits}`);
      },
    });
  },
  'check-sponsor'({ id }) {
    const j = jobById(id);
    const reveal = msg => {
      state.sponsorChecks.push(id);
      save(); render();
      toast(`${j.sponsor ? 'Sponsorship available' : 'No sponsorship for this role'} · ${msg}`);
    };
    if (freeLeft()) {
      state.freeChecksUsed = (state.freeChecksUsed || 0) + 1;
      reveal(freeLeft() ? `${freeLeft()} free check${freeLeft() === 1 ? '' : 's'} left` : 'that was your last free check');
      return;
    }
    if (state.credits < 1) { toast(`You've used your ${FREE_CHECKS} free checks — buy credits to keep checking`); actions['buy-credits'](); return; }
    openModal({
      title: 'Use 1 credit?',
      body: `<p style="margin-top:0">Check whether <b>${esc(j.title)}</b> at ${esc(j.company)} offers visa sponsorship.</p>
        <p class="small muted">You have ${state.credits} credit${state.credits === 1 ? '' : 's'}. The result stays unlocked on this job.</p>`,
      submitLabel: 'Use 1 credit',
      onSubmit() {
        state.credits -= 1;
        reveal(`${state.credits} credit${state.credits === 1 ? '' : 's'} left`);
      },
    });
  },
  withdraw({ id }) {
    askConfirm('Withdraw application?', 'The employer will be told you are no longer interested in this role.', 'Withdraw', () => {
      state.applied.find(x => x.jobId === id).status = 'Withdrawn';
      save(); render(); toast('Application withdrawn');
    });
  },

  // --- tools & calendar
  'go-tool'({ tool }, el, e) { e.preventDefault(); go('tools', tool); },
  'select-tool'({ tool }) { go('tools', tool); },
  'tools-home'() { go('tools'); },
  'cal-nav'({ dir }) {
    const m = ui.calMonth;
    ui.calMonth = +dir === 0 ? new Date(TODAY.getFullYear(), TODAY.getMonth(), 1) : new Date(m.getFullYear(), m.getMonth() + +dir, 1);
    if (+dir === 0) ui.selDay = todayISO;
    render();
  },
  'sel-day'({ date }) { ui.selDay = date; render(); },
  'add-task'({ date }) {
    openModal({
      title: 'Add to calendar',
      body: `<div class="form-grid">
        ${field('title', 'Title', '', { required: true, full: true, placeholder: 'e.g. Renew DBS, Call landlord' })}
        ${field('date', 'Date', date || ui.selDay || todayISO, { type: 'date', required: true })}
        <label class="field"><span>Type</span><select name="kind"><option value="task">Task</option><option value="event">Event / appointment</option><option value="expiry">Expiry / deadline</option></select></label></div>`,
      submitLabel: 'Add',
      onSubmit(d) {
        state.cal.push({ id: uid('cal'), title: d.title, date: d.date, kind: d.kind, done: false });
        ui.selDay = d.date;
        const dd = parseD(d.date); ui.calMonth = new Date(dd.getFullYear(), dd.getMonth(), 1);
        save(); render(); toast('Added to your calendar');
      },
    });
  },
  'toggle-task'({ id }) { const t = state.cal.find(x => x.id === id); t.done = !t.done; save(); render(); },
  'del-task'({ id }) { state.cal = state.cal.filter(x => x.id !== id); save(); render(); toast('Removed'); },
  'course-tag'({ tag }) { ui.courseTag = tag; render(); },
  course({ id }) {
    const c = COURSES.find(x => x.id === id);
    state.courses[id] = Math.min(100, (state.courses[id] || 0) + 20);
    save(); render();
    toast(state.courses[id] === 100 ? `Completed “${c.title}”` : `Progress saved — ${state.courses[id]}%`);
  },
  quiz({ q, o }) { if (ui.quizChecked) return; ui.quiz[q] = +o; $('#tool-panel').innerHTML = toolPanel(); },
  'quiz-check'() { ui.quizChecked = true; $('#tool-panel').innerHTML = toolPanel(); },
  'quiz-reset'() { ui.quiz = {}; ui.quizChecked = false; $('#tool-panel').innerHTML = toolPanel(); },

  // --- events
  'events-tab'({ tab }) { ui.eventsTab = tab; render(); },
  'register-event'({ id }) {
    const e = eventById(id);
    if (state.registered.includes(id)) {
      askConfirm('Cancel registration?', `Cancel your place at “${esc(e.title)}”?`, 'Cancel my place', () => {
        state.registered = state.registered.filter(x => x !== id);
        save(); render(); toast('Registration cancelled');
      });
      return;
    }
    openModal({
      title: 'Register for event',
      body: `<b>${esc(e.title)}</b><p class="small muted">${fmt(e.date, { weekday: 'long', day: 'numeric', month: 'long' })} · ${esc(e.time)} · ${e.format === 'Online' ? 'Online' : esc(e.city)}</p>
        <p class="small">Hosted by ${esc(e.host)} · ${e.price}</p>
        <label class="check"><input type="checkbox" name="share" checked> Share my profile with the organiser so recruiters can find me at the event</label>
        <label class="check" style="margin-top:8px"><input type="checkbox" checked disabled> Add to my Denizns calendar</label>`,
      submitLabel: 'Confirm registration',
      onSubmit() { state.registered.push(id); save(); render(); toast('You’re registered — added to your calendar'); },
    });
  },

  // --- services
  'go-service'({ cat }, el, e) { e?.preventDefault(); closeModal(); go('services', cat); },
  'service-cat'({ cat }) { ui.serviceQ = ''; go('services', cat); },
  'services-home'() { go('services'); },
  enquire({ id }) {
    const p = provById(id), me = state.profile;
    const services = {
      Immigration: ['Visa extension', 'Switching visa', 'Indefinite Leave to Remain', 'British citizenship', 'Dependant / family visa', 'Other'],
      Recruitment: ['Find a sponsored role', 'CV review', 'Interview coaching'],
      Mortgage: ['Mortgage in principle', 'First-time buyer mortgage', 'Remortgage'],
      Insurance: ['Life insurance', 'Income protection', 'Home insurance', 'Car insurance'],
      Banking: ['Open a current account', 'Build credit history'],
      'Tax & Accounting': ['Tax code check', 'Self-assessment', 'Tax refund'],
      Accommodation: ['Find a rental', 'Right to Rent help'],
      Qualifications: ['NMC registration', 'OSCE preparation', 'ECCTIS statement'],
    }[p.cat];
    openModal({
      title: `Request a callback`,
      body: `<p style="margin-top:0"><b>${esc(p.name)}</b> <span class="chip ok">✓ ${esc(p.regulated)}</span></p>
        <div class="form-grid">
          ${selectField('service', 'What do you need help with?', services, services[0], { full: true })}
          <label class="field"><span>Contact me by</span><select name="via"><option>Phone</option><option>Email</option><option>WhatsApp</option></select></label>
          <label class="field"><span>Best time</span><select name="when"><option>Morning</option><option>Afternoon</option><option>Evening</option></select></label>
          ${field('msg', 'Anything they should know? (optional)', '', { type: 'textarea', full: true })}
          <label class="check full"><input type="checkbox" name="consent" required> I consent to Denizns sharing my name, ${esc(me.email)}, ${esc(me.phone)} and relevant profile details with ${esc(p.name)} for this enquiry only.</label>
        </div>`,
      submitLabel: 'Send request',
      onSubmit(d) {
        state.enquiries.push({ id: uid('q'), providerId: id, service: d.service, date: todayISO, status: 'Sent' });
        save(); render(); toast(`Request sent — ${p.name} will be in touch within 2 working days`);
      },
    });
  },

  // --- support
  'sel-ticket'({ id }) { ui.ticket = id; render(); },
  'new-ticket'({ category }) {
    openModal({
      title: 'Raise a support ticket',
      body: `<div class="form-grid">
        ${selectField('category', 'Category', TICKET_CATS, category || TICKET_CATS[0])}
        ${selectField('priority', 'Priority', ['Normal', 'Urgent'], 'Normal')}
        ${field('subject', 'Subject', '', { required: true, full: true, placeholder: 'Briefly describe your issue' })}
        ${field('desc', 'Details', '', { type: 'textarea', required: true, full: true, placeholder: 'Tell us what happened and what you need' })}
        <label class="field full"><span>Attachment (optional)</span><input type="file" name="file"></label></div>`,
      submitLabel: 'Submit ticket',
      onSubmit(d) {
        const id = 'DZ-' + (1043 + state.tickets.length);
        const now = `${todayISO} ${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;
        state.tickets.unshift({
          id, subject: d.subject, category: d.category, priority: d.priority, status: 'Open', created: todayISO,
          thread: [
            { from: 'me', at: now, text: d.desc },
            { from: 'Denizns Support (auto-reply)', at: now, text: `Thanks — we've received ticket ${id}. A member of the team will reply within ${d.priority === 'Urgent' ? '4 hours' : '1 working day'}.` },
          ],
        });
        ui.ticket = id;
        save(); go('support'); toast(`Ticket ${id} created`);
      },
    });
  },
  'resolve-ticket'({ id }) { state.tickets.find(t => t.id === id).status = 'Resolved'; save(); render(); toast('Ticket resolved'); },
  'reopen-ticket'({ id }) { state.tickets.find(t => t.id === id).status = 'Open'; save(); render(); },

  // --- shell
  'toggle-sidebar'() {
    sidebarCollapsed = !sidebarCollapsed;
    try { localStorage.setItem('denizns-sidebar', sidebarCollapsed ? 'collapsed' : 'open'); } catch (e) { /* ignore */ }
    document.body.classList.toggle('collapsed', sidebarCollapsed);
  },
  'go-support'() { go('support'); },
  'back-to-top'() {
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('#app').focus({ preventScroll: true });
  },

  // --- notifications
  'toggle-notifs'() {
    if (!$('#notif-pop').hidden) return closePops();
    closePops();
    const list = notifications();
    const fresh = new Set(unseenNotifs().map(n => n.key));
    const look = { interview: ['calendar', 'teal', 'Applications'], expiry: ['clock', 'peach', 'Reminder'], ticket: ['mail', 'sky', 'Support'] };
    $('#notif-pop').innerHTML = `
      <div class="hpop-head"><b>Notifications</b><span class="small muted">${list.length ? `${list.length} item${list.length === 1 ? '' : 's'}` : ''}</span></div>
      <div class="hpop-body">${list.length ? list.map(n => {
        const [ic, tint, label] = look[n.kind];
        return `<a class="np-item ${fresh.has(n.key) ? 'new' : ''}" href="#/${n.go}">${tintIcon(ic, tint, 18)}<span><span class="np-text">${esc(n.text)}</span><small>${label}${fresh.has(n.key) ? ' · New' : ''}</small></span></a>`;
      }).join('') : `<div class="empty small">${icon('inbox', 28)}<p>You're all caught up.</p></div>`}</div>
      <a class="hpop-foot" href="#/tools/calendar">Open my calendar ${icon('arrowRight', 14)}</a>`;
    openPop('notif-pop', 'bell');
    state.seenNotifs = [...new Set([...(state.seenNotifs || []), ...list.map(n => n.key)])];
    save();
    renderNavBadge();
  },
  'toggle-user'() {
    if (!$('#user-pop').hidden) return closePops();
    closePops();
    const p = state.profile;
    $('#user-pop').innerHTML = `
      <div class="um-head"><span class="avatar">${initials(p.name)}</span><div><b>${esc(p.name)}</b><small>${esc(p.email)}</small></div></div>
      <div class="um-list" role="menu">
        <a role="menuitem" href="#/profile">${icon('user', 18)} My profile</a>
        <a role="menuitem" href="#/jobs" data-action="jobs-tab" data-tab="saved">${icon('star', 18)} Saved jobs</a>
        <a role="menuitem" href="#/jobs" data-action="jobs-tab" data-tab="applied">${icon('send', 18)} My applications</a>
        <a role="menuitem" href="#/support">${icon('lifebuoy', 18)} Help &amp; support</a>
        <a role="menuitem" href="https://denizns.co.uk" target="_blank" rel="noopener">${icon('globe', 18)} Visit denizns.co.uk</a>
        ${designMenu()}
        <hr>
        <button type="button" role="menuitem" data-action="reset">${icon('rotate', 18)} Reset demo data</button>
      </div>`;
    openPop('user-pop', 'user-chip');
  },
};

// ---- delegated events
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'INPUT' && el.type === 'checkbox' && !['toggle-task', 'toggle-open'].includes(el.dataset.action)) return;
  const fn = actions[el.dataset.action];
  if (!fn) return;
  if (el.tagName === 'A' && el.dataset.action !== 'close-modal') e.preventDefault();
  fn(el.dataset, el, e);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closePops(true); } });
// Close header dropdowns on an outside click. Uses the event's original path, because opening
// the notifications re-renders the bell and detaches the clicked icon from the page.
document.addEventListener('click', e => {
  if (!e.composedPath().some(n => n.classList && n.classList.contains('hpop-wrap'))) closePops();
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.filter) {
    ui.jobFilters[t.dataset.filter] = t.type === 'checkbox' ? t.checked : t.value;
    renderJobResults();
  } else if (t.dataset.efilter) {
    ui.eventFilters[t.dataset.efilter] = t.value;
    $('#event-grid').innerHTML = eventCards();
  } else if (t.hasAttribute('data-sfilter')) {
    ui.serviceQ = t.value;
    const pos = t.selectionStart;
    render();
    const s = $('[data-sfilter]'); s.focus(); s.setSelectionRange(pos, pos);
  } else if (t.dataset.tax) {
    const k = t.dataset.tax;
    ui.tax[k] = k === 'period' || k === 'code' ? t.value : parseFloat(t.value) || 0;
    $('#tax-result').innerHTML = taxResultHTML();
  } else if (t.dataset.visa) {
    const k = t.dataset.visa;
    ui.visa[k] = t.value;
    if (t.type === 'radio') $('#tool-panel').innerHTML = toolPanel();
    else $('#visa-result').innerHTML = visaResultHTML();
  }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.actionChange === 'ilr-start' && t.value) {
    state.profile.visa.start = t.value; save();
    $('#tool-panel').innerHTML = toolPanel();
  }
});

document.addEventListener('submit', e => {
  if (e.target.id !== 'reply-form') return;
  e.preventDefault();
  const text = new FormData(e.target).get('text').trim();
  if (!text) return;
  const t = state.tickets.find(x => x.id === (ui.ticket || state.tickets[0].id));
  t.thread.push({ from: 'me', at: `${todayISO} ${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`, text });
  if (t.status === 'Awaiting you') t.status = 'Open';
  save(); render(); toast('Reply sent');
});

ui.selDay = todayISO;
render();
