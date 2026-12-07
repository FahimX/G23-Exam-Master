#!/usr/bin/env python3
"""Automated QA Validator for FDNY G-23 Exam Master Question Bank & Data Files."""
import json, os, sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def main():
    with open(os.path.join(ROOT, "data", "questions.json")) as f:
        questions = json.load(f)
    with open(os.path.join(ROOT, "data", "flashcards.json")) as f:
        flashcards = json.load(f)
    with open(os.path.join(ROOT, "data", "study-guide.json")) as f:
        study_guide = json.load(f)
    with open(os.path.join(ROOT, "data", "sources.json")) as f:
        sources = json.load(f)

    errors = []
    seen_ids = set()
    seen_texts = set()

    # Forbidden unrelated COF-only terms
    forbidden_terms = [
        "19.5%", "three-point tie down", "200 gallons of asphalt",
        "2500 pounds", "5000 pounds", "3,400 scf", "3.400 scf",
        "locator pin", "60 inches in length", "hot-mop roofing"
    ]

    for i, q in enumerate(questions):
        qid = q.get("id", f"idx-{i}")
        if qid in seen_ids:
            errors.append(f"Duplicate ID: {qid}")
        seen_ids.add(qid)

        qtext = q.get("question", "").strip()
        norm = qtext.lower()
        if not qtext:
            errors.append(f"{qid}: Empty question text")
        if norm in seen_texts:
            errors.append(f"{qid}: Duplicate question text")
        seen_texts.add(norm)

        choices = q.get("choices", [])
        if len(choices) != 4:
            errors.append(f"{qid}: Must have exactly 4 choices")
        if len(set(c.strip().lower() for c in choices)) != 4:
            errors.append(f"{qid}: Duplicate answer choices")

        ci = q.get("correctIndex")
        if not isinstance(ci, int) or ci not in (0, 1, 2, 3):
            errors.append(f"{qid}: Invalid correctIndex {ci}")

        ce = q.get("choiceExplanations", [])
        if len(ce) != 4 or any(not str(x).strip() for x in ce):
            errors.append(f"{qid}: Invalid choiceExplanations")

        if not q.get("explanation", "").strip():
            errors.append(f"{qid}: Empty explanation")
        if not q.get("sourceDocument", "").strip() or not q.get("sourceRef", "").strip():
            errors.append(f"{qid}: Missing source reference")

        blob = (qtext + " " + " ".join(choices) + " " + q.get("explanation", "")).lower()
        for ft in forbidden_terms:
            if ft in blob:
                errors.append(f"{qid}: Contains unrelated COF term '{ft}'")

    # Summary stats
    topics = Counter(q["topic"] for q in questions)
    diffs = Counter(q["difficulty"] for q in questions)
    styles = Counter(q["style"] for q in questions)
    must_know = sum(1 for q in questions if q.get("isMustKnow"))
    numerical = sum(1 for q in questions if q.get("isNumerical"))

    print("=== FDNY G-23 EXAM MASTER — QA VALIDATION REPORT ===")
    print(f"Total Questions:      {len(questions)}")
    print(f"Unique IDs:           {len(seen_ids)}")
    print(f"Unique Questions:     {len(seen_texts)}")
    print(f"Must-Know Questions:  {must_know}")
    print(f"Numerical Questions:  {numerical}")
    print(f"Flashcards:           {len(flashcards)}")
    print(f"Cheat Sheet Sections: {len(study_guide.get('sections', []))}")
    print(f"Validation Errors:    {len(errors)}")
    print("\n--- Topic Coverage ---")
    for t, c in topics.items():
        print(f"  {t}: {c}")
    print("\n--- Difficulty Distribution ---")
    for d, c in diffs.items():
        print(f"  {d}: {c}")
    print("\n--- Question Styles ---")
    for s, c in styles.items():
        print(f"  {s}: {c}")

    if errors:
        print("\nERRORS FOUND:")
        for e in errors:
            print("  -", e)
        sys.exit(1)
    else:
        print("\nALL QA CHECKS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    main()
