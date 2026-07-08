from config import settings

_nlp = None
def _model():
    global _nlp
    if _nlp is None:
        import spacy
        _nlp = spacy.load(settings.SPACY_MODEL)   # xx_ent_wiki_sm (multilingual)
    return _nlp

def ner_hints(text: str) -> dict:
    """spaCy NER over the résumé text -> candidate entities (hints for the LLM)."""
    doc = _model()(text[:20000])          # cap length for speed
    orgs, locs, persons = [], [], []
    for ent in doc.ents:
        lbl = ent.label_.upper()
        if lbl == "ORG": orgs.append(ent.text)
        elif lbl in ("LOC", "GPE"): locs.append(ent.text)
        elif lbl in ("PER", "PERSON"): persons.append(ent.text)
    dedupe = lambda xs: list(dict.fromkeys(x.strip() for x in xs if x.strip()))[:15]
    return {"organisations": dedupe(orgs), "locations": dedupe(locs), "persons": dedupe(persons)}

def hints_text(h: dict) -> str:
    """Format the NER hints as a short block to append to the LLM prompt."""
    if not h: return ""
    parts = []
    if h.get("organisations"): parts.append("Organisasi/majikan dikesan: " + ", ".join(h["organisations"]))
    if h.get("locations"): parts.append("Lokasi dikesan: " + ", ".join(h["locations"]))
    if h.get("persons"): parts.append("Nama dikesan: " + ", ".join(h["persons"]))
    if not parts: return ""
    return ("\n\nPETUNJUK NER (spaCy) — gunakan sebagai bantuan sahaja, sahkan dengan teks resume:\n"
            + "\n".join(parts))
