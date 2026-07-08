/* CommonJS mock data for the Express API. Mirrors client/src/data/portalData.js.
   Replace with a real datastore / AI-service calls when wiring the backend. */

const JOBS = [
  { id:1, title:'Data Analyst', company:'Maybank Berhad', loc:'Kuala Lumpur', dist:3.2, type:'Penuh Masa', mode:'Hibrid', salaryLo:4500, salaryHi:6500, masco:'2511', skills:['Python','SQL','Data Visualization','Excel'], score:94 },
  { id:2, title:'Junior Data Scientist', company:'Grab Malaysia', loc:'KL Sentral', dist:6.4, type:'Penuh Masa', mode:'Hibrid', salaryLo:5000, salaryHi:7500, masco:'2120', skills:['Python','Machine Learning','SQL','Statistics'], score:88 },
  { id:3, title:'Business Intelligence Analyst', company:'Petronas Digital', loc:'Kuala Lumpur', dist:5.1, type:'Penuh Masa', mode:'Pejabat', salaryLo:4800, salaryHi:7000, masco:'2511', skills:['SQL','Power BI','Data Modelling','Stakeholder Mgmt'], score:82 },
  { id:4, title:'Data Engineer (Associate)', company:'AirAsia Group', loc:'Sepang, Selangor', dist:28, type:'Penuh Masa', mode:'Pejabat', salaryLo:5500, salaryHi:8000, masco:'2512', skills:['Python','Cloud','ETL','Spark'], score:76 },
  { id:5, title:'Pegawai Kewangan', company:'CIMB Group', loc:'Petaling Jaya', dist:9.0, type:'Penuh Masa', mode:'Pejabat', salaryLo:4000, salaryHi:6000, masco:'2411', skills:['Financial Reporting','Excel','Audit','SQL'], score:71 },
  { id:6, title:'Customer Success Executive', company:'Shopee Malaysia', loc:'Kuala Lumpur', dist:4.3, type:'Penuh Masa', mode:'Hibrid', salaryLo:3500, salaryHi:5000, masco:'4222', skills:['Communication','CRM','Problem Solving'], score:64 },
  { id:7, title:'Cybersecurity Analyst', company:'Tenaga Nasional (TNB)', loc:'Bangsar, KL', dist:6.0, type:'Penuh Masa', mode:'Pejabat', salaryLo:6000, salaryHi:9000, masco:'2529', skills:['SIEM','Network Security','Python','Incident Response'], score:58 },
  { id:8, title:'Mechanical Engineer', company:'Sime Darby', loc:'Shah Alam, Selangor', dist:18, type:'Penuh Masa', mode:'Pejabat', salaryLo:4200, salaryHi:6800, masco:'2144', skills:['AutoCAD','Maintenance','Project Mgmt'], score:49 }
];

const COMPANIES = [
  { name:'Maybank Berhad', initial:'M', color:'bg-yellow-50 text-yellow-600', rating:4.6, sector:'Perbankan', culture:'Keseimbangan kerja-hidup baik, peluang kemajuan tinggi' },
  { name:'Petronas Digital', initial:'P', color:'bg-emerald-50 text-emerald-600', rating:4.7, sector:'Tenaga', culture:'Budaya inovasi, latihan teknikal premium' },
  { name:'Grab Malaysia', initial:'G', color:'bg-green-50 text-green-600', rating:4.4, sector:'Teknologi', culture:'Pantas, fleksibel, mesra hibrid' },
  { name:'CIMB Group', initial:'C', color:'bg-red-50 text-red-600', rating:4.3, sector:'Perbankan', culture:'Pembangunan kepimpinan kukuh' },
  { name:'AirAsia Group', initial:'A', color:'bg-rose-50 text-rose-600', rating:4.2, sector:'Penerbangan', culture:'Dinamik, mengutamakan bakat muda' },
  { name:'Tenaga Nasional (TNB)', initial:'T', color:'bg-blue-50 text-blue-600', rating:4.5, sector:'Utiliti', culture:'Stabil, faedah pekerja menyeluruh' }
];

module.exports = { JOBS, COMPANIES };
