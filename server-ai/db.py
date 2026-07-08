import json
from urllib.parse import urlparse
import pg8000.dbapi
from config import settings


def _dsn():
    u = urlparse(settings.POSTGRES_DSN)
    return dict(user=u.username, password=u.password, host=u.hostname or "localhost",
                port=u.port or 5432, database=(u.path or "/").lstrip("/"))


def conn():
    return pg8000.dbapi.connect(**_dsn())


def _dicts(cur):
    cols = [c[0] for c in cur.description]
    return [dict(zip(cols, row)) for row in cur.fetchall()]


def _job(d):
    d = dict(d); d["skills"] = json.loads(d.get("skills") or "[]"); return d


def init():
    c = conn(); cur = c.cursor()
    cur.execute("""CREATE TABLE IF NOT EXISTS jobs (
      id SERIAL PRIMARY KEY, title TEXT, description TEXT, company TEXT,
      lat DOUBLE PRECISION, lng DOUBLE PRECISION, salary_lo INTEGER, salary_hi INTEGER,
      mode TEXT, skills TEXT, masco TEXT, created_at TIMESTAMP DEFAULT now());""")
    cur.execute("""CREATE TABLE IF NOT EXISTS seekers (
      id SERIAL PRIMARY KEY, name TEXT, skills TEXT, years INTEGER,
      salary_expectation INTEGER, lat DOUBLE PRECISION, lng DOUBLE PRECISION, profile_text TEXT);""")
    c.commit(); cur.close(); c.close()


def add_job(j: dict) -> int:
    c = conn(); cur = c.cursor()
    cur.execute("""INSERT INTO jobs (title,description,company,lat,lng,salary_lo,salary_hi,mode,skills,masco)
      VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id""",
      (j.get("title"), j.get("description", ""), j.get("company", ""), j.get("lat", 3.14), j.get("lng", 101.69),
       j.get("salary_lo", 0), j.get("salary_hi", 0), j.get("mode", "Hibrid"),
       json.dumps(j.get("skills", [])), j.get("masco", "")))
    jid = cur.fetchone()[0]; c.commit(); cur.close(); c.close(); return jid


def add_seeker(s: dict) -> int:
    c = conn(); cur = c.cursor()
    cur.execute("""INSERT INTO seekers (name,skills,years,salary_expectation,lat,lng,profile_text)
      VALUES (%s,%s,%s,%s,%s,%s,%s) RETURNING id""",
      (s.get("name", "Calon"), json.dumps(s.get("skills", [])), s.get("years", 0),
       s.get("salary_expectation", 0), s.get("lat", 3.14), s.get("lng", 101.69), s.get("profile_text", "")))
    sid = cur.fetchone()[0]; c.commit(); cur.close(); c.close(); return sid


def all_jobs():
    c = conn(); cur = c.cursor(); cur.execute("SELECT * FROM jobs ORDER BY id")
    rows = _dicts(cur); cur.close(); c.close(); return [_job(r) for r in rows]


def all_seekers():
    c = conn(); cur = c.cursor(); cur.execute("SELECT * FROM seekers ORDER BY id")
    rows = _dicts(cur); cur.close(); c.close(); return [_job(r) for r in rows]


def get_job(jid):
    c = conn(); cur = c.cursor(); cur.execute("SELECT * FROM jobs WHERE id=%s", (jid,))
    rows = _dicts(cur); cur.close(); c.close(); return _job(rows[0]) if rows else None


def get_seeker(sid):
    c = conn(); cur = c.cursor(); cur.execute("SELECT * FROM seekers WHERE id=%s", (sid,))
    rows = _dicts(cur); cur.close(); c.close(); return _job(rows[0]) if rows else None
