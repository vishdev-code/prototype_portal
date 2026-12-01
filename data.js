// Sample data for the Denizns migrant portal prototype.
// Everything here is illustrative — replace with API calls when the backend exists.

const TODAY = new Date('2026-10-07T09:00:00');

const SEED_PROFILE = {
  name: 'Priya Nair',
  headline: 'Healthcare Assistant · Aspiring Registered Nurse (NMC)',
  location: 'Leicester, East Midlands',
  nationality: 'Indian',
  visa: { type: 'Health and Care Worker visa', expiry: '2027-03-14', start: '2024-03-15' },
  email: 'priya.nair@example.com',
  phone: '+44 7700 900123',
  openTo: ['Senior Care roles', 'Nursing (pending NMC)', 'Visa sponsorship'],
  about:
    'Compassionate healthcare professional with 6 years of experience across hospital and residential care settings in India and the UK. Currently working towards NMC registration (CBT passed, OSCE booked). Passionate about dementia care and person-centred support.',
  experience: [
    { id: 'x1', title: 'Healthcare Assistant', org: 'Willow Bank Care Home', place: 'Leicester', from: '2024-04', to: '', desc: 'Personal care for 28 residents, medication rounds support, care-plan updates on PCS.' },
    { id: 'x2', title: 'Staff Nurse', org: 'Amrita Hospital', place: 'Kochi, India', from: '2019-06', to: '2024-02', desc: 'General medical ward, 30 beds. Mentored 12 student nurses.' },
  ],
  education: [
    { id: 'e1', school: 'Kerala University of Health Sciences', degree: 'BSc Nursing', from: '2015', to: '2019' },
  ],
  certifications: [
    { id: 'c1', name: 'Care Certificate', issuer: 'Skills for Care', issued: '2024-05', expiry: '' },
    { id: 'c2', name: 'IELTS Academic — Overall 7.5', issuer: 'British Council', issued: '2023-08', expiry: '2025-08' },
    { id: 'c3', name: 'Enhanced DBS (Update Service)', issuer: 'DBS', issued: '2024-03', expiry: '2026-11-30' },
    { id: 'c4', name: 'Moving & Handling', issuer: 'Willow Bank Training', issued: '2025-11', expiry: '2026-11-15' },
  ],
  skills: ['Dementia care', 'Medication administration', 'Care planning', 'Infection control', 'Wound care', 'Electronic care records (PCS)'],
  languages: ['English — Fluent', 'Malayalam — Native', 'Hindi — Conversational'],
};

const JOBS = [
  { id: 'j1', title: 'Senior Care Assistant', company: 'Oakleigh Care Group', location: 'Leicester', sector: 'Healthcare', type: 'Full-time', salary: '£27,500 – £29,000', sponsor: true, posted: 1, tags: ['Dementia', 'Nights available'], desc: 'Lead a small team of care assistants on a 40-bed dementia unit. NVQ Level 3 desirable.' },
  { id: 'j2', title: 'Band 5 Staff Nurse (OSCE support)', company: 'University Hospitals of Leicester NHS Trust', location: 'Leicester', sector: 'Healthcare', type: 'Full-time', salary: '£31,049 – £37,796', sponsor: true, posted: 3, tags: ['NHS', 'OSCE support', 'Relocation'], desc: 'Internationally educated nurses welcome. Full OSCE preparation programme and pastoral support. NMC PIN required within 12 weeks of start.' },
  { id: 'j3', title: 'Warehouse Operative', company: 'Northline Logistics', location: 'Nottingham', sector: 'Logistics', type: 'Shift work', salary: '£12.60 / hour', sponsor: false, posted: 2, tags: ['Immediate start', 'Weekly pay'], desc: 'Picking and packing across rotating shifts. Weekly pay and overtime available.' },
  { id: 'j4', title: 'Junior Software Developer', company: 'Brightpath Digital', location: 'Birmingham', sector: 'Technology', type: 'Hybrid', salary: '£38,000 – £45,000', sponsor: true, posted: 5, tags: ['Graduate scheme', 'TypeScript'], desc: 'Join a product team building public-sector services with modern web tooling.' },
  { id: 'j5', title: 'Mental Health Support Worker', company: 'Haven Supported Living', location: 'Derby', sector: 'Healthcare', type: 'Part-time', salary: '£13.10 / hour', sponsor: false, posted: 6, tags: ['Flexible hours'], desc: 'Support adults with complex mental health needs to live independently. Full training provided.' },
  { id: 'j6', title: 'Accounts Assistant', company: 'Carter & Moss Accountants', location: 'London', sector: 'Finance', type: 'Full-time', salary: '£30,000 – £34,000', sponsor: false, posted: 4, tags: ['AAT study support'], desc: 'Purchase ledger, bank reconciliations and VAT returns for SME clients.' },
  { id: 'j7', title: 'Registered Nurse — Nights', company: 'Meadowview Nursing Home', location: 'Leicester', sector: 'Healthcare', type: 'Full-time', salary: '£42,000', sponsor: true, posted: 0, tags: ['Nights', '£2k welcome bonus'], desc: 'Clinical lead on nights for a 60-bed nursing home. Must hold active NMC PIN.' },
  { id: 'j8', title: 'Data Analyst', company: 'Vantage Insurance', location: 'Manchester', sector: 'Technology', type: 'Hybrid', salary: '£42,000 – £50,000', sponsor: true, posted: 8, tags: ['SQL', 'Power BI'], desc: 'Turn claims data into insight for the underwriting team.' },
  { id: 'j9', title: 'Chef de Partie', company: 'The Saffron Room', location: 'London', sector: 'Hospitality', type: 'Full-time', salary: '£31,000', sponsor: false, posted: 10, tags: ['Indian cuisine'], desc: 'Run a section in a busy fine-dining kitchen with a seasonal menu.' },
  { id: 'j10', title: 'Phlebotomist', company: 'Clearline Diagnostics', location: 'Leicester', sector: 'Healthcare', type: 'Full-time', salary: '£24,500', sponsor: false, posted: 2, tags: ['Training provided'], desc: 'Community clinic phlebotomy. Healthcare background preferred; full training given.' },
  { id: 'j11', title: 'Civil Engineer', company: 'Harrow & Lane', location: 'Leeds', sector: 'Engineering', type: 'Full-time', salary: '£46,000 – £55,000', sponsor: true, posted: 12, tags: ['Chartership support'], desc: 'Highways and drainage design. ICE chartership pathway supported.' },
  { id: 'j12', title: 'Customer Service Advisor (Hindi/Urdu)', company: 'Sterling Telecom', location: 'Remote (UK)', sector: 'Customer Service', type: 'Remote', salary: '£24,000', sponsor: false, posted: 1, tags: ['Bilingual'], desc: 'Support customers by phone and chat. Fluency in Hindi or Urdu required.' },
];

const SEED_SAVED = ['j2', 'j7'];
const SEED_APPLIED = [
  { jobId: 'j1', date: '2026-09-28', status: 'Interview', note: 'Interview on 14 Oct, 10:30 — bring DBS + RTW share code' },
  { jobId: 'j10', date: '2026-09-20', status: 'Under review', note: '' },
];

const EVENTS = [
  { id: 'v1', title: 'Healthcare Careers Fair — East Midlands', date: '2026-10-17', time: '10:00 – 15:00', city: 'Nottingham', format: 'In person', type: 'Career fair', host: 'NHS Jobs & Denizns', price: 'Free', desc: '40+ NHS trusts and care providers recruiting, with on-the-spot interviews and sponsorship advice desks.' },
  { id: 'v2', title: 'OSCE Preparation Masterclass', date: '2026-10-22', time: '18:00 – 20:00', city: 'Online', format: 'Online', type: 'Workshop', host: 'Nurse Bridge UK', price: 'Free', desc: 'Walk-through of the six OSCE stations with mock scenarios and examiner tips.' },
  { id: 'v3', title: 'Migrant Professionals Networking Night', date: '2026-10-29', time: '18:30 – 21:00', city: 'London', format: 'In person', type: 'Networking', host: 'Denizns Community', price: 'Free', desc: 'Meet mentors and peers who have navigated UK careers. Speed-mentoring sessions included.' },
  { id: 'v4', title: 'Understanding Your Payslip & Tax Code', date: '2026-11-04', time: '13:00 – 14:00', city: 'Online', format: 'Online', type: 'Webinar', host: 'Clearview Accountants', price: 'Free', desc: 'Emergency tax codes, P60s, refunds and self-assessment basics for new arrivals.' },
  { id: 'v5', title: 'Tech Talent Meetup: Breaking into UK Tech', date: '2026-11-12', time: '18:00 – 20:30', city: 'Birmingham', format: 'In person', type: 'Networking', host: 'Brightpath Digital', price: 'Free', desc: 'Panel with hiring managers on CVs, interviews and sponsorship in the UK tech sector.' },
  { id: 'v6', title: 'First-Time Buyer Mortgage Clinic for Visa Holders', date: '2026-11-18', time: '19:00 – 20:00', city: 'Online', format: 'Online', type: 'Webinar', host: 'HomeKey Mortgages', price: 'Free', desc: 'Which lenders accept limited-leave applicants, deposit expectations and credit history tips.' },
  { id: 'v7', title: 'CV & Interview Bootcamp', date: '2026-11-21', time: '10:00 – 16:00', city: 'Manchester', format: 'In person', type: 'Workshop', host: 'Denizns Careers', price: '£15', desc: 'A full-day hands-on workshop: rewrite your CV for UK employers and practise competency interviews.' },
  { id: 'v8', title: 'Scotland Jobs & Skills Expo', date: '2026-12-03', time: '10:00 – 16:00', city: 'Glasgow', format: 'In person', type: 'Career fair', host: 'Skills Development Scotland', price: 'Free', desc: 'Employers across energy, health and engineering, plus free skills assessments.' },
];

const SERVICE_CATEGORIES = [
  { key: 'Immigration', icon: '🛂', blurb: 'Visas, extensions, ILR, citizenship, dependants' },
  { key: 'Recruitment', icon: '🤝', blurb: 'Agencies that place and sponsor candidates' },
  { key: 'Mortgage', icon: '🏠', blurb: 'Brokers who work with visa holders' },
  { key: 'Insurance', icon: '🛡️', blurb: 'Life, income protection, home and car cover' },
  { key: 'Banking', icon: '🏦', blurb: 'Accounts you can open without UK credit history' },
  { key: 'Tax & Accounting', icon: '🧾', blurb: 'Self-assessment, refunds, tax codes' },
  { key: 'Accommodation', icon: '🔑', blurb: 'Lettings agents and room finders' },
  { key: 'Qualifications', icon: '🎓', blurb: 'ECCTIS, NMC, credential recognition' },
];

const PROVIDERS = [
  { id: 'p1', name: 'Meridian Immigration Advisory', cat: 'Immigration', rating: 4.9, reviews: 412, regulated: 'IAA regulated (Level 3)', area: 'UK-wide', offer: 'Free 15-min eligibility call', desc: 'Skilled Worker, Health & Care, ILR, family and citizenship applications.' },
  { id: 'p2', name: 'Kestrel Law LLP', cat: 'Immigration', rating: 4.7, reviews: 188, regulated: 'SRA regulated', area: 'London & remote', offer: 'Fixed-fee ILR packages', desc: 'Complex cases, refusals and appeals, sponsor licence compliance.' },
  { id: 'p3', name: 'CareFirst Recruitment', cat: 'Recruitment', rating: 4.6, reviews: 254, regulated: 'REC member', area: 'Midlands & North', offer: 'Sponsored roles available', desc: 'Healthcare and social care placements, including sponsored roles.' },
  { id: 'p4', name: 'TechBridge Talent', cat: 'Recruitment', rating: 4.5, reviews: 97, regulated: 'REC member', area: 'UK-wide', offer: 'Free CV review', desc: 'Tech and data roles with sponsor-licensed employers.' },
  { id: 'p5', name: 'HomeKey Mortgages', cat: 'Mortgage', rating: 4.8, reviews: 321, regulated: 'FCA authorised', area: 'UK-wide', offer: 'No broker fee for Denizns members', desc: 'Specialists in mortgages for visa holders with 1+ year of UK residency.' },
  { id: 'p6', name: 'Northstar Protect', cat: 'Insurance', rating: 4.4, reviews: 143, regulated: 'FCA authorised', area: 'UK-wide', offer: 'Compare 12 insurers', desc: 'Life, income protection and critical illness cover.' },
  { id: 'p7', name: 'Lumen Bank', cat: 'Banking', rating: 4.3, reviews: 802, regulated: 'PRA & FCA', area: 'App-based', offer: 'Open with passport + eVisa', desc: 'Current account in minutes, no proof of address needed to start.' },
  { id: 'p8', name: 'Clearview Accountants', cat: 'Tax & Accounting', rating: 4.7, reviews: 211, regulated: 'ACCA', area: 'Remote', offer: 'Free tax-code check', desc: 'Self-assessment, overseas income, tax refunds for new arrivals.' },
  { id: 'p9', name: 'NestFinder Lettings', cat: 'Accommodation', rating: 4.2, reviews: 76, regulated: 'Propertymark', area: 'Midlands', offer: 'Guarantor-free options', desc: 'Rentals for new arrivals, with help on referencing and Right to Rent.' },
  { id: 'p10', name: 'Nurse Bridge UK', cat: 'Qualifications', rating: 4.8, reviews: 356, regulated: 'Training provider', area: 'Online & Leicester', offer: '10% off OSCE prep', desc: 'NMC registration journey: CBT, OSCE and revalidation support.' },
];

const COURSES = [
  { id: 'k1', title: 'OSCE Readiness: The Six Stations', provider: 'Nurse Bridge UK', hours: 12, level: 'Intermediate', progress: 45, tag: 'Healthcare' },
  { id: 'k2', title: 'Life in the UK Test — Full Prep', provider: 'Denizns Learning', hours: 6, level: 'Beginner', progress: 80, tag: 'Settlement' },
  { id: 'k3', title: 'Writing a UK-Style CV', provider: 'Denizns Careers', hours: 2, level: 'Beginner', progress: 100, tag: 'Careers' },
  { id: 'k4', title: 'Dementia Care Level 2', provider: 'Skills for Care', hours: 10, level: 'Intermediate', progress: 0, tag: 'Healthcare' },
  { id: 'k5', title: 'Excel for the Workplace', provider: 'Open Skills UK', hours: 8, level: 'Beginner', progress: 0, tag: 'Digital' },
  { id: 'k6', title: 'Competency-Based Interviews (STAR)', provider: 'Denizns Careers', hours: 3, level: 'Beginner', progress: 20, tag: 'Careers' },
];

// Calendar seed items. kind: event | task | expiry
const SEED_CAL = [
  { id: 'cal1', date: '2026-10-09', title: 'Upload updated payslips', kind: 'task', done: false },
  { id: 'cal2', date: '2026-10-14', title: 'Interview — Oakleigh Care Group', kind: 'event' },
  { id: 'cal3', date: '2026-10-21', title: 'Right to Work share code expires', kind: 'expiry' },
  { id: 'cal4', date: '2026-10-24', title: 'OSCE exam — Leicester test centre', kind: 'event' },
  { id: 'cal5', date: '2026-10-30', title: 'Book Life in the UK test', kind: 'task', done: false },
  { id: 'cal9', date: '2026-10-12', title: 'Call HomeKey re: mortgage in principle', kind: 'task', done: true },
];

const SEED_TICKETS = [
  {
    id: 'DZ-1042', subject: 'Cannot upload my eVisa share code PDF', category: 'Technical issue', priority: 'Normal', status: 'Awaiting you', created: '2026-10-02',
    thread: [
      { from: 'me', at: '2026-10-02 14:12', text: 'The upload button spins and never finishes when I add my share code PDF.' },
      { from: 'Denizns Support (Sam)', at: '2026-10-03 09:40', text: 'Thanks Priya — could you tell us the file size and which browser you are using? Files over 10MB are currently rejected.' },
    ],
  },
  {
    id: 'DZ-0987', subject: 'Provider did not call back about mortgage', category: 'Service provider', priority: 'Normal', status: 'Resolved', created: '2026-09-11',
    thread: [
      { from: 'me', at: '2026-09-11 18:01', text: 'I requested a callback from HomeKey a week ago but nobody has contacted me.' },
      { from: 'Denizns Support (Leah)', at: '2026-09-12 10:15', text: 'We have escalated this with HomeKey — an adviser will call you within 24 hours.' },
      { from: 'me', at: '2026-09-13 12:30', text: 'They called, thank you!' },
    ],
  },
];

const FAQS = [
  { q: 'Is Denizns a recruiter or an immigration adviser?', a: 'Neither — Denizns is a neutral platform. We connect you with verified, regulated providers and never favour one provider over another. Your details are only shared with a provider when you choose to contact them.' },
  { q: 'How do I prove my right to work with my eVisa?', a: 'Generate a share code on GOV.UK ("Prove your right to work") and give it, with your date of birth, to the employer. Share codes for right-to-work checks are valid for 90 days. You can store the expiry date in your calendar under Tools & Skills.' },
  { q: 'Will my profile be visible to employers?', a: 'Only if you switch on "Open to opportunities" in your profile. You can choose which sections are visible.' },
  { q: 'How quickly will support reply?', a: 'We aim to respond within 1 working day, and within 4 hours for tickets marked Urgent.' },
];
