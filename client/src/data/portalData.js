/* =========================================================================
   Static demo data extracted verbatim from the original portal <script>.
   (job listings, companies, candidates, MASCO map, career pathways, skill
   banks, salary benchmarks). Imported by ../engine/portalEngine.js and the
   Express mock API. Replace with real API calls when wiring the backend.
   ========================================================================= */

export const COMPANIES = [
  { name:'Maybank Berhad', initial:'M', color:'bg-yellow-50 text-yellow-600', rating:4.6, sector:'Perbankan', culture:'Keseimbangan kerja-hidup baik, peluang kemajuan tinggi' },
  { name:'Petronas Digital', initial:'P', color:'bg-emerald-50 text-emerald-600', rating:4.7, sector:'Tenaga', culture:'Budaya inovasi, latihan teknikal premium' },
  { name:'Grab Malaysia', initial:'G', color:'bg-green-50 text-green-600', rating:4.4, sector:'Teknologi', culture:'Pantas, fleksibel, mesra hibrid' },
  { name:'CIMB Group', initial:'C', color:'bg-red-50 text-red-600', rating:4.3, sector:'Perbankan', culture:'Pembangunan kepimpinan kukuh' },
  { name:'AirAsia Group', initial:'A', color:'bg-rose-50 text-rose-600', rating:4.2, sector:'Penerbangan', culture:'Dinamik, mengutamakan bakat muda' },
  { name:'Tenaga Nasional (TNB)', initial:'T', color:'bg-blue-50 text-blue-600', rating:4.5, sector:'Utiliti', culture:'Stabil, faedah pekerja menyeluruh' }
];

export const JOBS = [
  { id:1, title:'Data Analyst', company:'Maybank Berhad', loc:'Kuala Lumpur', dist:3.2, type:'Penuh Masa', mode:'Hibrid', salaryLo:4500, salaryHi:6500, masco:'2511', skills:['Python','SQL','Data Visualization','Excel'], score:94, days:2 },
  { id:2, title:'Junior Data Scientist', company:'Grab Malaysia', loc:'KL Sentral', dist:6.4, type:'Penuh Masa', mode:'Hibrid', salaryLo:5000, salaryHi:7500, masco:'2120', skills:['Python','Machine Learning','SQL','Statistics'], score:88, days:1 },
  { id:3, title:'Business Intelligence Analyst', company:'Petronas Digital', loc:'Kuala Lumpur', dist:5.1, type:'Penuh Masa', mode:'Pejabat', salaryLo:4800, salaryHi:7000, masco:'2511', skills:['SQL','Power BI','Data Modelling','Stakeholder Mgmt'], score:82, days:5 },
  { id:4, title:'Data Engineer (Associate)', company:'AirAsia Group', loc:'Sepang, Selangor', dist:28, type:'Penuh Masa', mode:'Pejabat', salaryLo:5500, salaryHi:8000, masco:'2512', skills:['Python','Cloud','ETL','Spark'], score:76, days:9 },
  { id:5, title:'Pegawai Kewangan', company:'CIMB Group', loc:'Petaling Jaya', dist:9.0, type:'Penuh Masa', mode:'Pejabat', salaryLo:4000, salaryHi:6000, masco:'2411', skills:['Financial Reporting','Excel','Audit','SQL'], score:71, days:14 },
  { id:6, title:'Customer Success Executive', company:'Shopee Malaysia', loc:'Kuala Lumpur', dist:4.3, type:'Penuh Masa', mode:'Hibrid', salaryLo:3500, salaryHi:5000, masco:'4222', skills:['Communication','CRM','Problem Solving'], score:64, days:3 },
  { id:7, title:'Cybersecurity Analyst', company:'Tenaga Nasional (TNB)', loc:'Bangsar, KL', dist:6.0, type:'Penuh Masa', mode:'Pejabat', salaryLo:6000, salaryHi:9000, masco:'2529', skills:['SIEM','Network Security','Python','Incident Response'], score:58, days:6 },
  { id:8, title:'Mechanical Engineer', company:'Sime Darby', loc:'Shah Alam, Selangor', dist:18, type:'Penuh Masa', mode:'Pejabat', salaryLo:4200, salaryHi:6800, masco:'2144', skills:['AutoCAD','Maintenance','Project Mgmt'], score:49, days:20 }
];

export const CANDIDATES = [
  { name:'Nurul Aina binti Hassan', initial:'NA', exp:'4 tahun', loc:'Kuala Lumpur', edu:'Ijazah Perakaunan', skills:['Financial Reporting','Excel','SQL','Taxation'], score:92, gaps:['Pendedahan ERP terhad'] },
  { name:'Lim Wei Sheng', initial:'LW', exp:'3 tahun', loc:'Petaling Jaya', edu:'Ijazah Kewangan', skills:['Financial Analysis','Power BI','Budgeting'], score:85, gaps:['Pengalaman kepimpinan terhad'] },
  { name:'Rajesh a/l Kumar', initial:'RK', exp:'5 tahun', loc:'Cyberjaya', edu:'ACCA (Sebahagian)', skills:['Audit','IFRS','ERP Systems','Excel'], score:79, gaps:['Tiada sijil ACCA penuh'] },
  { name:'Siti Khadijah binti Omar', initial:'SK', exp:'2 tahun', loc:'Kuala Lumpur', edu:'Diploma Perakaunan', skills:['Bookkeeping','Excel','SQL'], score:68, gaps:['Pengalaman <3 tahun','Tiada ijazah'] }
];

export const MASCO_MAP = {
  'finance executive':[{code:'2411',label:'Accountant'},{code:'2413',label:'Financial Analyst'},{code:'3313',label:'Finance Officer'}],
  'software engineer':[{code:'2512',label:'Software Developer'},{code:'2511',label:'Systems Analyst'},{code:'2513',label:'Web Developer'}],
  'data analyst':[{code:'2511',label:'Systems Analyst'},{code:'2120',label:'Data Scientist'},{code:'2421',label:'Business Analyst'}],
  'nurse':[{code:'2221',label:'Registered Nurse'},{code:'3221',label:'Assistant Nurse'}],
  'marketing executive':[{code:'2431',label:'Marketing Professional'},{code:'1221',label:'Sales & Marketing Manager'}],
  'default':[{code:'2421',label:'Business / Management Analyst'},{code:'3339',label:'Business Services Agent'}]
};

export const PATHWAYS = {
  'akaun':{ goal:'Pengurus Akaun', stages:[
      {lvl:'Permulaan',role:'Akauntan Junior',sal:'RM 3,000 – RM 4,000'},
      {lvl:'Pertengahan',role:'Akauntan Kanan',sal:'RM 5,000 – RM 8,000'},
      {lvl:'Lanjutan',role:'Pengurus Akaun',sal:'RM 10,000 – RM 15,000+'}],
    skills:['Financial Reporting','Budgeting','Leadership','ERP Systems','Taxation'],
    train:['Sijil Profesional Perakaunan — AKM','ACCA Pathway','Power BI for Finance'], demand:'Tinggi', vac:1240 },
  'software':{ goal:'Software Engineer', stages:[
      {lvl:'Permulaan',role:'Junior Developer',sal:'RM 3,500 – RM 5,000'},
      {lvl:'Pertengahan',role:'Software Engineer',sal:'RM 6,000 – RM 9,000'},
      {lvl:'Lanjutan',role:'Tech Lead / Architect',sal:'RM 12,000 – RM 18,000+'}],
    skills:['Java / Python','System Design','Cloud (AWS/Azure)','CI/CD','Databases'],
    train:['Full-Stack Bootcamp — MDEC','AWS Certified Developer','Agile & Scrum'], demand:'Sangat Tinggi', vac:3180 },
  'data':{ goal:'Data Scientist', stages:[
      {lvl:'Permulaan',role:'Data Analyst',sal:'RM 4,000 – RM 6,000'},
      {lvl:'Pertengahan',role:'Data Scientist',sal:'RM 7,000 – RM 11,000'},
      {lvl:'Lanjutan',role:'Lead Data Scientist',sal:'RM 13,000 – RM 20,000+'}],
    skills:['Python','Machine Learning','SQL','Statistics','MLOps'],
    train:['Data Science Professional — Coursera','Google ML Crash Course','Power BI / Tableau'], demand:'Sangat Tinggi', vac:2070 },
  'jururawat':{ goal:'Ketua Jururawat', stages:[
      {lvl:'Permulaan',role:'Jururawat Berdaftar',sal:'RM 2,800 – RM 3,800'},
      {lvl:'Pertengahan',role:'Jururawat Kanan',sal:'RM 4,000 – RM 5,500'},
      {lvl:'Lanjutan',role:'Ketua Jururawat',sal:'RM 6,000 – RM 9,000'}],
    skills:['Patient Care','Clinical Procedures','Emergency Response','Leadership'],
    train:['Post-Basic Critical Care','Diploma Kejururawatan Lanjutan','Sijil ACLS'], demand:'Tinggi', vac:980 },
  'default':{ goal:'matlamat anda', stages:[
      {lvl:'Permulaan',role:'Peranan Kemasukan',sal:'RM 3,000 – RM 4,500'},
      {lvl:'Pertengahan',role:'Eksekutif / Kanan',sal:'RM 5,000 – RM 8,000'},
      {lvl:'Lanjutan',role:'Pengurus / Ketua',sal:'RM 9,000 – RM 15,000+'}],
    skills:['Kemahiran Teras Industri','Komunikasi','Kepimpinan','Pengurusan Projek'],
    train:['Program Sijil Berkaitan','Latihan Kepimpinan','Kursus Digital'], demand:'Sederhana', vac:540 }
};

export const SAMPLE_CV = `AHMAD FARIS BIN ABDULLAH
Kuala Lumpur | ahmad.faris@email.com | 012-3456789

RINGKASAN
Graduan Sains Komputer dengan 2 tahun pengalaman dalam analisis data dan
pelaporan perniagaan. Mahir Python, SQL dan visualisasi data.

PENGALAMAN
Data Analyst — Fintech Startup Sdn Bhd (2024–2026)
- Membina papan pemuka analitik menggunakan Power BI
- Automasi laporan dengan Python (pandas)
- Analisis SQL ke atas pangkalan data 2 juta rekod

PENDIDIKAN
Ijazah Sarjana Muda Sains Komputer — Universiti Malaya (2020–2024)

KEMAHIRAN
Python, SQL, Data Visualization, Excel, Statistics, Power BI`;

export const PROFILE_SKILLS = ['python','sql','data analysis','data visualization','excel','statistics'];
export const SKILL_BANK = ['Python','SQL','Excel','Power BI','Data Visualization','Statistics','Machine Learning','Java','JavaScript','Cloud','AWS','Communication','Leadership','Financial Reporting','Budgeting','ERP Systems','Audit','Project Management','AutoCAD','CRM','Taxation','Pandas'];
export const CAT_SKILLS = {
  finance:['Financial Reporting','Budgeting','Excel','ERP Systems','Taxation'],
  data:['Python','SQL','Data Visualization','Statistics','Power BI'],
  software:['Java / Python','System Design','Cloud (AWS/Azure)','CI/CD','Databases'],
  nurse:['Patient Care','Clinical Procedures','Emergency Response','Documentation'],
  marketing:['Digital Marketing','SEO','Content Strategy','Analytics'],
  default:['Communication','Problem Solving','Teamwork','Time Management','Adaptability']
};
export const SAL_BENCH = {
  finance:{ levels:[['Permulaan','RM 3,000 – 4,000'],['Pertengahan','RM 5,000 – 7,000'],['Kanan','RM 8,000+']], midLow:5000 },
  data:{ levels:[['Permulaan','RM 4,000 – 6,000'],['Pertengahan','RM 7,000 – 11,000'],['Kanan','RM 13,000+']], midLow:7000 },
  software:{ levels:[['Permulaan','RM 3,500 – 5,000'],['Pertengahan','RM 6,000 – 9,000'],['Kanan','RM 12,000+']], midLow:6000 },
  nurse:{ levels:[['Permulaan','RM 2,800 – 3,800'],['Pertengahan','RM 4,000 – 5,500'],['Kanan','RM 6,000+']], midLow:4000 },
  marketing:{ levels:[['Permulaan','RM 3,000 – 4,500'],['Pertengahan','RM 5,000 – 7,500'],['Kanan','RM 9,000+']], midLow:5000 },
  default:{ levels:[['Permulaan','RM 2,800 – 4,000'],['Pertengahan','RM 4,500 – 6,500'],['Kanan','RM 7,500+']], midLow:4500 }
};
