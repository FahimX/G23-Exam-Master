# FDNY G-23 Exam Master

**Practice. Learn. Pass.**

A responsive, offline-capable study platform for the FDNY G-23 Certificate of Fitness exam, built with vanilla JavaScript, HTML5 and CSS3.

[**Launch the study app →**](https://fahimx.github.io/G23-Exam-Master/) · [Report an issue](https://github.com/FahimX/G23-Exam-Master/issues) · [Developer](https://github.com/FahimX)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Responsive](https://img.shields.io/badge/Responsive-Desktop%20%7C%20Mobile-555)
![Dependencies](https://img.shields.io/badge/Runtime%20dependencies-0-brightgreen)

> **Disclaimer:** This is an independent G-23 examination preparation simulator. It is not affiliated with or endorsed by FDNY. Practice questions are independently created from publicly available study materials. Use the current official FDNY materials as the authoritative reference; practice scores do not guarantee exam results.

## About

G-23 Exam Master helps learners prepare for the Certificate of Fitness covering LPG/CNG use at outdoor events and mobile cooking. It combines timed examinations, adaptive learning, explanations, flashcards and progress tracking in one browser-based application. No account, API key, database or npm installation is required.

## Exam simulation

| Setting | Value |
| --- | --- |
| Questions | 25 multiple-choice questions |
| Time limit | 38 minutes |
| Passing threshold | 70% (at least 18/25 correct) |
| Scoring | Unanswered questions count as incorrect |
| Timer | Automatically submits at expiration |

The simulator uses the exam format documented in the project's study materials. Confirm current requirements with [FDNY Certificate of Fitness resources](https://www.nyc.gov/site/fdny/business/all-certifications/certificates-of-fitness.page).

## Study modes

| Mode | Features |
| --- | --- |
| Mock Examination | Randomized questions and choices, countdown, review flags, navigator, score and topic breakdown |
| Instant Practice | Adaptive questions, immediate feedback, explanations, source references, streaks and bookmarks |
| Must Know | High-priority safety, emergency and numerical topics |
| Mistakes Only | Review missed questions; two correct attempts are required for mastery |
| Topic Practice | 12 topics with unanswered, incorrect, difficult and bookmarked filters |
| 1-Hour Prep | Four timed stages: 10 / 20 / 20 / 10 minutes |
| Numerical Challenge | Distances, clearances, capacities and other numerical requirements |
| Flashcards | Flip, shuffle, track known cards and review difficult cards |
| Cheat Sheet | Compact, printable study reference |

## Desktop and mobile experience

- Responsive desktop, tablet and phone layouts.
- Swipeable mobile navigation and larger touch targets.
- Compact dashboard, full-width study cards and single-column mobile mock exams.
- Mobile-friendly question controls, flashcards, topic statistics and scrollable tables.
- Dark and light themes with keyboard shortcuts for desktop users.
- Browser-local progress, bookmarks, scores, mistake history and flashcard status.

Progress is stored using localStorage on the current browser and origin. It is not synchronized between devices. The in-app question report feature also stores reports locally; use GitHub Issues to send feedback to the maintainer.

## Quick start

### Use the hosted application

Open [fahimx.github.io/G23-Exam-Master/](https://fahimx.github.io/G23-Exam-Master/) in a modern browser.

### Run locally on Windows

Clone the repository in PowerShell:

```powershell
cd $HOME
git clone https://github.com/FahimX/G23-Exam-Master.git
cd G23-Exam-Master
Start-Process .\index.html
```

Alternatively, download the repository using **Code → Download ZIP**, extract it and open `index.html`. The bundled data provides a local-file fallback.

### Run with a local web server

From the project directory, with Python installed:

```powershell
py -m http.server 8000
```

On macOS or Linux, use `python3 -m http.server 8000`. Visit `http://localhost:8000`. Press Ctrl+C to stop the server.

## Technology and architecture

| Component | Responsibility |
| --- | --- |
| HTML5 | Application shell and navigation |
| CSS3 | Responsive layouts, themes and print styles |
| Vanilla JavaScript | Exam engine, adaptive practice and dashboard |
| JSON | Questions, flashcards, study guide and source references |
| localStorage | Browser-local progress and preferences |
| Python | Question-bank validation |
| GitHub Pages | Static website hosting |

```text
G23-Exam-Master/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── app.js
│   ├── exam.js
│   ├── practice.js
│   ├── analytics.js
│   └── storage.js
├── data/
│   ├── questions.json
│   ├── flashcards.json
│   ├── study-guide.json
│   ├── sources.json
│   └── bundle.js
└── tests/
    └── validate_bank.py
```

## Quality checks

Run the included question-bank validator from the repository root:

```powershell
py tests/validate_bank.py
```

On macOS or Linux, use `python3 tests/validate_bank.py`.

The validator checks duplicate questions and IDs, four unique choices per question, answer indexes, explanations, source references and unrelated terminology. It does not independently verify the accuracy of every regulatory statement.

For interface changes, manually check dashboard navigation, timed exams, feedback, theme switching, saved progress and printing at desktop and mobile widths.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| 1–4 | Select an answer |
| Enter | Confirm / next question |
| Left / Right arrows | Previous / next question |
| F | Flag a mock exam question |

## Deployment

GitHub Pages can serve the project without a build step. In repository **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.

## Feedback and contributions

Report bugs, mobile layout issues or question corrections in [GitHub Issues](https://github.com/FahimX/G23-Exam-Master/issues). For question corrections, include the question ID and relevant official source reference. Never include private information or actual confidential exam questions.

## Developer

**Shahariar Fahim — SFahim Dev Studio**

Computer Systems Technology student and aspiring full-stack developer building practical web applications, interactive learning platforms and accessible educational tools. G-23 Exam Master was inspired by a personal certification preparation journey.

- [GitHub — FahimX](https://github.com/FahimX)
- [GitHub — ShahariarFahimDev](https://github.com/shahariarfahimdev)
- [LinkedIn — Shahariar Fahim](https://www.linkedin.com/in/shahariarfahimdev/)
- [Live project](https://fahimx.github.io/G23-Exam-Master/)

---

**SFahim Dev Studio** · Independent study software · Built for accessible, self-paced G-23 exam preparation.
