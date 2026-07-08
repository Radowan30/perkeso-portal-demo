import math

# The explicit, auditable LightGBM features — exactly the spec's set.
FEATURE_ORDER = ["skill_overlap", "exp_fit", "salary_fit", "dist_fit"]


def required_years(title: str) -> int:
    t = (title or "").lower()
    if any(w in t for w in ["senior", "lead", "manager", "pengurus", "principal", "head"]): return 6
    if any(w in t for w in ["junior", "intern", "associate", "graduan", "kemasukan"]): return 1
    return 3


def haversine_km(lat1, lon1, lat2, lon2) -> float:
    p = math.pi / 180
    a = 0.5 - math.cos((lat2 - lat1) * p) / 2 + math.cos(lat1 * p) * math.cos(lat2 * p) * (1 - math.cos((lon2 - lon1) * p)) / 2
    return 2 * 6371 * math.asin(math.sqrt(max(0.0, a)))


def pair_features(job: dict, seeker: dict) -> dict:
    js = set(s.lower() for s in job.get("skills", []))
    ss = set(s.lower() for s in seeker.get("skills", []))
    skill_overlap = (len(js & ss) / len(js)) if js else 0.0
    exp_fit = min(1.0, (seeker.get("years", 0) or 0) / max(1, required_years(job.get("title", ""))))
    exp = seeker.get("salary_expectation", 0) or 0
    hi = job.get("salary_hi", 0) or 0
    salary_fit = 1.0 if (hi and exp <= hi) else (0.6 if (hi and exp <= hi * 1.2) else 0.3)
    km = haversine_km(seeker.get("lat", 3.14), seeker.get("lng", 101.69),
                      job.get("lat", 3.14), job.get("lng", 101.69))
    dist_fit = max(0.0, 1.0 - km / 50.0)  # within 50 km
    matched = [s for s in job.get("skills", []) if s.lower() in ss]
    missing = [s for s in job.get("skills", []) if s.lower() not in ss]
    feats = {"skill_overlap": round(skill_overlap, 4), "exp_fit": round(exp_fit, 4),
             "salary_fit": round(salary_fit, 4), "dist_fit": round(dist_fit, 4)}
    return {"features": feats, "vector": [feats[k] for k in FEATURE_ORDER],
            "matched": matched, "missing": missing, "distance_km": round(km, 1)}
