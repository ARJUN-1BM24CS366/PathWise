# PathWise – Career Guidance Management System

**SIH Problem Statement:** SIH1666 – Develop Effective Career Counselling and Guidance Programs in Schools/Colleges
**Project type:** Object-Oriented Modelling and Design (OOMD) academic project

PathWise helps students find suitable careers using their academic marks, interests, skills, aptitude and personality, and connects them with counsellors for one-to-one guidance. It is a **frontend-only React application**: there is no backend, API or database. All data is stored in the browser's `localStorage`.

> **Demonstration only.** Login is simulated with React Context and `localStorage`. Passwords are stored in plain text in the browser. This is **not production-secure authentication** and must never be used with real passwords.

## Technology

- React 19 with Vite (JavaScript / JSX), HTML5 and CSS3
- React Router DOM (routing and role-based route guards)
- React Context API (authentication and toast notifications)
- Browser `localStorage` (all data)
- Lucide React (icons) and Recharts (dashboard charts)
- Mermaid.js (renders the UML diagrams inside the app)

## Getting started

```bash
cd ~/OOM_AAT
npm install
npm run dev
```

Open the address shown in the terminal (usually `http://localhost:5173`).

Other commands:

```bash
npm run build     # production build
npm run preview   # preview the production build
```

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Student | student@gmail.com | student123 |
| Counsellor | counsellor@gmail.com | counsellor123 |
| Administrator | admin@gmail.com | admin123 |

Extra demo accounts: `priya@gmail.com` / `student123` (a student who has already completed the assessment), `rohan@gmail.com` / `student123`, and `karan@gmail.com` / `counsellor123` (a second counsellor).

New students can register on the **Register** page.

## Features by role

**Student:** register and log in, manage personal details, enter marks, interests and skills, take the aptitude and personality assessment, view results with charts, get ranked career recommendations with explanations, explore careers, courses and colleges, view counsellor profiles, book and track appointments, read counselling history, and track career preparation milestones.

**Counsellor:** log in, manage a professional profile and available days, view registered students with their profiles, assessment results and recommendations, approve or reject appointment requests, run counselling sessions (schedule, start, complete), write private or shared counselling notes, and follow student progress.

**Administrator:** view the statistics dashboard, manage students and counsellors (add, edit, activate or deactivate, delete), manage careers and courses (including the weights used by the recommendation engine), view and manage all appointments, and reset the demo data.

**All roles:** notifications and the **System Design / UML Diagrams** page.

## Career recommendation engine

The engine (`src/services/recommendationEngine.js`) scores the careers using only the student's saved data. Nothing is random: the same data always gives the same percentages.

For every career, five component scores (0 to 100) are combined:

| Component | Weight | How it is calculated |
|---|---|---|
| Academic marks | 30% | Weighted average of the student's marks using the career's subject weights |
| Aptitude | 25% | Weighted average of the four aptitude scores using the career's aptitude weights |
| Personality | 15% | Weighted average of the five trait scores using the career's personality weights |
| Interests | 15% | Share of the career's interests that the student selected |
| Skills | 15% | Share of the career's required skills that the student has |

If a component has no data yet (for example, the assessment has not been taken), it is left out and the remaining weights are scaled up to 100%. Each recommendation also shows a plain-English explanation, the matching and missing skills, areas to improve and suggested courses.

Assessment scoring: an aptitude score is the percentage of correct answers in that area; a personality score is `(average answer - 1) / 4 × 100` for each trait.

## Appointment lifecycle

`Requested → Pending → Approved → Scheduled → In Progress → Completed`

A request can also end as **Rejected** (from Pending) or **Cancelled** (from Requested, Pending, Approved or Scheduled). Rejected, Completed and Cancelled are final. The rules live in `src/services/appointments.js` and are the same rules drawn in the state diagram.

## Project structure

```
OOM_AAT/
├── README.md
├── uml/                          # UML source files (Mermaid)
│   ├── class-diagram.mmd
│   ├── use-case-diagram.mmd
│   ├── activity-diagram.mmd
│   ├── sequence-diagram.mmd
│   └── state-diagram.mmd
└── src/
    ├── main.jsx                  # entry point and providers
    ├── App.jsx                   # all routes
    ├── index.css                 # design system
    ├── context/                  # AuthContext, ToastContext
    ├── data/                     # careers, questions, demo data
    ├── services/                 # storage, appointments, recommendationEngine
    ├── components/               # ui, DashboardLayout, ProtectedRoute, MermaidDiagram
    └── pages/
        ├── LandingPage, LoginPage, RegisterPage, UmlDiagramsPage
        ├── student/              # 7 pages
        ├── counsellor/           # 4 pages
        └── admin/                # 4 pages
```

Rule of thumb: **only `services/storage.js` touches `localStorage`**. Pages call the services, and the services call `storage.js`.

## UML diagrams

The five diagrams (class, use case, activity, sequence and state) are stored as Mermaid text in the `uml/` folder and rendered by the app on the **System Design / UML Diagrams** page. The page imports the same files with Vite's `?raw` import, so the files and the diagrams on screen can never differ. Each diagram can be zoomed, scrolled and downloaded as SVG. The `.mmd` files must contain only the diagram text (no ``` lines).

## localStorage keys

| Key | Contents |
|---|---|
| `pathwise_seed_version` | Version of the seeded demo data |
| `pathwise_users` | Students, counsellors and the admin |
| `pathwise_profiles` | Student profiles (marks, interests, skills) |
| `pathwise_assessment_results` | Every assessment attempt |
| `pathwise_appointments` | Appointments with their status history |
| `pathwise_sessions` | Counselling sessions |
| `pathwise_notes` | Counselling notes |
| `pathwise_notifications` | Notifications for all users |
| `pathwise_progress` | Career preparation progress |
| `pathwise_careers` | Career catalogue (editable by the Admin) |
| `pathwise_courses` | Course catalogue (editable by the Admin) |
| `pathwise_colleges` | College list |
| `pathwise_current_user` | Id of the logged-in user |

To start over, log in as the Admin and use **Reset demo data** on the dashboard, or clear the site data in your browser.

## Testing checklist

1. Run `npm install` and `npm run dev`, then open the app. The landing page should load with no errors in the browser console (F12).
2. Log in with each demo account. Each role should land on its own dashboard and see only its own sidebar. Try opening `/admin` as a student: you should be sent back to `/student`.
3. Register a new student, then open Profile and complete the details, marks, interests and skills.
4. Log in as `student@gmail.com`, open Assessment, answer every question and submit. Try submitting with a question blank first: it should be highlighted.
5. Open Recommendations. The percentages should change after the assessment, and each career should show an explanation.
6. Book an appointment with Dr. Meera Iyer on a Monday, Wednesday or Friday. A Tuesday should be rejected with a clear message.
7. Log in as `counsellor@gmail.com`: the request should appear under Requests & Sessions. Approve it, schedule it, start the session, add a note (shared and private), then complete it.
8. Log back in as the student: the status, the notification and the shared note (Counselling History) should be there. The private note must not be visible.
9. Log in as `admin@gmail.com`: check the statistics, add a counsellor, deactivate a student (that student should no longer be able to log in), add a career and see it in the student's Explore page.
10. Open **System Design / UML Diagrams** and check all five tabs. Try zoom, fit width and download.
11. Refresh the browser at any point: you should stay logged in and all data should still be there.
12. Check the browser console for errors.

## Troubleshooting

- **Blank page or an import error:** make sure every file in the structure above exists and has content. An empty page file causes an "export default" error.
- **A diagram says it could not be drawn:** open the matching file in `uml/` and check that it contains only Mermaid text, with no ``` lines.
- **A diagram says the source file is empty:** add the Mermaid text to that file in `uml/`.
- **Data looks wrong after changing the seed data:** use **Reset demo data** on the Admin dashboard.
- **Port already in use:** Vite will offer the next free port; use the address it prints.

## Limitations

PathWise is a demonstration. Authentication is simulated, data exists only in one browser and is not shared between devices, and the college information is indicative only.