import db
import vectorstore, keyword_index

JOBS = [
    {"title": "Data Analyst", "company": "Maybank Berhad", "description": "Analisis data, Power BI, SQL, pelaporan perniagaan.",
     "lat": 3.157, "lng": 101.712, "salary_lo": 4500, "salary_hi": 6500, "mode": "Hibrid",
     "skills": ["Python", "SQL", "Data Visualization", "Excel"], "masco": "2511"},
    {"title": "Junior Data Scientist", "company": "Grab Malaysia", "description": "Machine learning, Python, statistik.",
     "lat": 3.134, "lng": 101.686, "salary_lo": 5000, "salary_hi": 7500, "mode": "Hibrid",
     "skills": ["Python", "Machine Learning", "SQL", "Statistics"], "masco": "2120"},
    {"title": "Pegawai Kewangan", "company": "CIMB Group", "description": "Pelaporan kewangan, audit, Excel.",
     "lat": 3.106, "lng": 101.607, "salary_lo": 4000, "salary_hi": 6000, "mode": "Pejabat",
     "skills": ["Financial Reporting", "Excel", "Audit", "SQL"], "masco": "2411"},
]
SEEKERS = [
    {"name": "Nurul Aina", "years": 4, "salary_expectation": 5500, "lat": 3.15, "lng": 101.71,
     "skills": ["Financial Reporting", "Excel", "SQL", "Taxation"], "profile_text": "Akauntan berpengalaman 4 tahun, pelaporan kewangan, Excel, SQL."},
    {"name": "Ahmad Faris", "years": 2, "salary_expectation": 5000, "lat": 3.14, "lng": 101.69,
     "skills": ["Python", "SQL", "Data Visualization", "Excel"], "profile_text": "Graduan sains komputer, Python, SQL, visualisasi data, 2 tahun."},
]


def _job_text(j):
    return f"{j['title']} {j.get('company','')} {j.get('description','')} {' '.join(j.get('skills',[]))}"

def _seeker_text(s):
    return f"{s.get('profile_text','')} {' '.join(s.get('skills',[]))}"

def run():
    db.init()
    if not db.all_jobs():
        for j in JOBS: db.add_job(j)
    if not db.all_seekers():
        for s in SEEKERS: db.add_seeker(s)
    for j in db.all_jobs():                    # dense vectors → embedded Qdrant
        vectorstore.index("jobs", j["id"], _job_text(j))
    for s in db.all_seekers():
        vectorstore.index("seekers", s["id"], _seeker_text(s))
    keyword_index.rebuild("jobs")              # BM25S keyword indexes
    keyword_index.rebuild("seekers")
