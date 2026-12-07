# FDNY G-23 Exam Master

**Practice. Learn. Pass.**

> **Disclaimer:** Independent G-23 examination preparation simulator. Not affiliated with or endorsed by FDNY. Questions are independently created from publicly available study materials.

## Overview
**FDNY G-23 Exam Master** is a lightweight, offline-capable, zero-dependency HTML5/CSS3/JavaScript preparation simulator exclusively focused on the **FDNY G-23 Certificate of Fitness (Use of LPG/CNG at Outdoor Events and Mobile Cooking)**.

### Verified Official Exam Format
- **Questions:** 25 multiple-choice questions
- **Time Limit:** 38 minutes
- **Passing Score:** 70% (minimum 18/25 correct)
- **Location:** FDNY Headquarters, 9 MetroTech Center, Brooklyn, NY (Flatbush Ave entrance)

### Included Modes & Features
1. **Mode 1 — Realistic Mock Examination:** 25 randomized questions, randomized choices, 38-minute countdown timer, question navigator, flag for review, unanswered counter, confirmation dialog, auto-submit on timeout, and full topic breakdown + source review.
2. **Mode 2 — Instant Feedback Practice:** Primary adaptive study mode with color-coded feedback, explanations for all 4 choices, official page citations, accuracy, streak, bookmark, and question reporting.
3. **Mode 3 — Must Know Before Your Exam:** High-priority safety, numerical, emergency, and commonly confused G-23 questions.
4. **Mode 4 — Mistakes Only:** Automatically saves missed questions and requires **2 correct answers on separate attempts** to mark a question mastered.
5. **Mode 5 — Topic-Based Practice:** 12 G-23 topics with filters (All, Unanswered, Incorrect, Difficult, Bookmarked).
6. **Mode 6 — Emergency One-Hour Preparation:** Timed 10m / 20m / 20m / 10m crash study plan with adaptive recommendations.
7. **Mode 7 — Numerical Requirements Challenge:** Dedicated drill for every verified distance, clearance, capacity, temperature, pressure, and extinguisher rating.
8. **Mode 8 — Interactive Flashcards:** 60 flip cards with Shuffle, Know It / Still Learning tracking, and Difficult Cards Only filter.
9. **Final Exam Printable Cheat Sheet:** Compact print-ready reference (`window.print()`).

## Quick Local Launch
### Option A — Instant Double-Click (No Server Needed)
Unzip `G23-Exam-Master.zip` and double-click `index.html`. (Includes `data/bundle.js` automatic fallback so it works offline even under `file://`.)

### Option B — Local HTTP Server (Recommended)
```bash
cd G23-Exam-Master
python3 -m http.server 8000
```
Open `http://localhost:8000` in your browser.

## GitHub Pages Deployment
1. Create a new GitHub repository (e.g., `G23-Exam-Master`).
2. Push the contents of `G23-Exam-Master/` to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: FDNY G-23 Exam Master"
   git branch -M main
   git remote add origin https://github.com/<your-username>/G23-Exam-Master.git
   git push -u origin main
   ```
3. In GitHub, go to **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
5. Your site will be live at `https://<your-username>.github.io/G23-Exam-Master/`.

## Running Automated QA Tests
```bash
python3 tests/validate_bank.py
```

## Keyboard Controls
- `1`, `2`, `3`, `4`: Select answer
- `Enter`: Confirm / Next question
- `←` / `→`: Previous / Next question
- `F`: Flag question for review (Mock Exam)
