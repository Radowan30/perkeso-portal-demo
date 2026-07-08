import random
import pathlib
import numpy as np
import lightgbm as lgb
from features import FEATURE_ORDER   # ["skill_overlap","exp_fit","salary_fit","dist_fit"]

random.seed(42)
_DIR = pathlib.Path(__file__).parent


def build_dataset(n_queries: int = 600, per_query: int = 8):
    """Synthetic LEARNING-TO-RANK data: `n_queries` jobseeker 'queries', each with
    `per_query` candidate jobs (a 4-feature vector). Each candidate's relevance
    grade (0..4) is graded WITHIN its group from an expert-weighted blend — because
    LambdaMART ranks candidates against each other inside a group. In production the
    groups are real jobseeker result-sets and the grades are clicks/applies."""
    X, y, groups = [], [], []
    for _ in range(n_queries):
        feats, blends = [], []
        for _ in range(per_query):
            f = [random.random() for _ in range(4)]
            blend = 0.45*f[0] + 0.20*f[1] + 0.15*f[2] + 0.20*f[3] + random.uniform(-0.03, 0.03)
            feats.append(f); blends.append(blend)
        ranks = np.argsort(np.argsort(blends))                 # 0..per_query-1 within the group
        for f, rk in zip(feats, ranks):
            X.append(f)
            y.append(int(round(rk / (per_query - 1) * 4)))     # graded relevance 0..4
        groups.append(per_query)
    return np.array(X), np.array(y), groups


def main():
    X, y, groups = build_dataset()
    ds = lgb.Dataset(X, label=y, group=groups, feature_name=list(FEATURE_ORDER))
    params = {"objective": "lambdarank", "metric": "ndcg", "eval_at": [5],
              "learning_rate": 0.05, "num_leaves": 31, "min_data_in_leaf": 20, "verbose": -1}
    bst = lgb.train(params, ds, num_boost_round=300)
    bst.save_model(str(_DIR / "match_model.txt"))
    # LambdaMART scores are RELATIVE (unbounded). Save a fixed reference distribution
    # so inference can map any raw score to a STABLE 0-100 percentile — the same
    # (job, seeker) pair always gets the same %, independent of the result set.
    np.save(str(_DIR / "match_calib.npy"), np.sort(bst.predict(X)))
    per_query = len(X) // len(groups)
    print(f"Trained LambdaMART on {len(groups)} queries × {per_query} candidates. "
          f"Features: {FEATURE_ORDER}. Saved match_model.txt + match_calib.npy")


if __name__ == "__main__":
    main()
