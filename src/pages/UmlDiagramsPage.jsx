// src/pages/UmlDiagramsPage.jsx
// ---------------------------------------------------------------------------
// System Design / UML Diagrams page (route "/system-design").
//
// Shows the five UML diagrams of PathWise in tabs. The diagram text lives in
// the uml/ folder and is imported with Vite's ?raw suffix, so the diagrams
// shown here are exactly the files stored in uml/ (one source of truth).
// Rendering is done by components/MermaidDiagram.jsx.
//
// Available to every logged-in role (see App.jsx and DashboardLayout.jsx).
// ---------------------------------------------------------------------------

import { useState } from 'react';
import { Boxes, Users, Workflow, ArrowRightLeft, CircleDot, ServerOff } from 'lucide-react';
import { PageHeader, Card, Tabs, Alert, Badge } from '../components/ui';
import MermaidDiagram from '../components/MermaidDiagram';

import classSource from '../../uml/class-diagram.mmd?raw';
import useCaseSource from '../../uml/use-case-diagram.mmd?raw';
import activitySource from '../../uml/activity-diagram.mmd?raw';
import sequenceSource from '../../uml/sequence-diagram.mmd?raw';
import stateSource from '../../uml/state-diagram.mmd?raw';

const DIAGRAMS = [
  {
    id: 'class',
    label: 'Class',
    icon: Boxes,
    title: 'Class Diagram',
    file: 'uml/class-diagram.mmd',
    source: classSource,
    description:
      'The static structure of PathWise: the 15 main classes with their attributes and methods, and how they are related. User is the abstract parent of Student, Counsellor and Admin. The attribute names match the objects that the app stores in localStorage.',
    legend: [
      { label: 'Inheritance: hollow triangle', variant: 'primary' },
      { label: 'Composition: filled diamond', variant: 'danger' },
      { label: 'Aggregation: hollow diamond', variant: 'info' },
      { label: 'Association: solid arrow', variant: 'neutral' },
      { label: 'Dependency: dashed arrow', variant: 'warning' },
      { label: 'Numbers such as 1 and 0..* show multiplicity', variant: 'success' },
    ],
    traces: [
      'Attributes of User, StudentProfile, Appointment, CounsellingSession, CounsellingNote and Notification match the records saved by services/storage.js.',
      'The role values (student, counsellor, admin) are the ones used by AuthContext.jsx and the route guards.',
      'Composition is enforced in the app: deleteUser() in storage.js removes a student with their profile, and deleting an appointment on the Admin page removes its session and notes.',
      'Career and Course (with subject, aptitude and personality weights) are the lists managed on the Admin "Careers & Courses" page.',
      'CareerRecommendation is calculated by services/recommendationEngine.js and is not stored.',
    ],
  },
  {
    id: 'usecase',
    label: 'Use Case',
    icon: Users,
    title: 'Use Case Diagram',
    file: 'uml/use-case-diagram.mmd',
    source: useCaseSource,
    description:
      'What each of the three actors (Student, Counsellor and Administrator) can do in PathWise. Shared functions such as logging in and viewing notifications are available to everyone. Dashed arrows show include and extend relationships between use cases.',
    legend: [
      { label: 'Dark box: actor', variant: 'primary' },
      { label: 'Oval: use case', variant: 'neutral' },
      { label: 'Solid line: actor takes part', variant: 'info' },
      { label: 'Dashed arrow «include»: always part of the base use case', variant: 'warning' },
      { label: 'Dashed arrow «extend»: optional extension of the base use case', variant: 'success' },
    ],
    traces: [
      'Each actor’s use cases correspond to the sidebar items in components/DashboardLayout.jsx.',
      'The routes behind them are defined in App.jsx and protected by components/ProtectedRoute.jsx.',
      'Book Counselling Appointment includes Check Counsellor Availability: bookAppointment() in services/appointments.js checks available days and free slots.',
      'View Career Recommendations includes Calculate Career Suitability: the page calls services/recommendationEngine.js.',
    ],
  },
  {
    id: 'activity',
    label: 'Activity',
    icon: Workflow,
    title: 'Activity Diagram',
    file: 'uml/activity-diagram.mmd',
    source: activitySource,
    description:
      'The complete career guidance workflow of a student, from login to career guidance, with the decisions and alternative flows: invalid login, invalid marks, unanswered questions, retaking the assessment, skipping counselling, an unavailable slot, a rejected request and a cancelled appointment.',
    legend: [
      { label: 'Blue: student activity', variant: 'primary' },
      { label: 'Purple: counsellor activity', variant: 'info' },
      { label: 'Grey: system activity', variant: 'neutral' },
      { label: 'Yellow diamond: decision', variant: 'warning' },
      { label: 'Dark circle: start and end', variant: 'success' },
    ],
    traces: [
      'Login checks follow login() in context/AuthContext.jsx (wrong password and deactivated account).',
      'Marks validation (0 to 100) and the profile steps are on pages/student/StudentProfile.jsx.',
      'The assessment checks for unanswered questions before submitting (pages/student/Assessment.jsx).',
      'Booking, rejection and cancellation follow the rules in services/appointments.js.',
    ],
  },
  {
    id: 'sequence',
    label: 'Sequence',
    icon: ArrowRightLeft,
    title: 'Sequence Diagram',
    file: 'uml/sequence-diagram.mmd',
    source: sequenceSource,
    description:
      'The assessment and career recommendation process in time order. It shows how the Student, the React UI, the Auth Context, the Assessment Component, the Recommendation Service and localStorage exchange messages from opening the assessment to seeing the recommendations. Every participant runs in the browser; there is no server.',
    legend: [
      { label: 'Vertical lines: participants (lifelines)', variant: 'primary' },
      { label: 'Solid arrows: calls, read top to bottom', variant: 'neutral' },
      { label: 'Dashed arrows: returned results', variant: 'info' },
    ],
    traces: [
      'The session check uses useAuth() from context/AuthContext.jsx, which reads the saved login from localStorage.',
      'The assessment page is pages/student/Assessment.jsx, which calls submitAssessment() in services/recommendationEngine.js.',
      'Results and profile data are read and saved through services/storage.js (the only file that touches localStorage).',
      'The ranked careers are produced by getRecommendationsForStudent() and shown on pages/student/Recommendations.jsx.',
    ],
  },
  {
    id: 'state',
    label: 'State',
    icon: CircleDot,
    title: 'State Diagram: Appointment Lifecycle',
    file: 'uml/state-diagram.mmd',
    source: stateSource,
    description:
      'The life of an appointment: Requested, Pending, Approved, Rejected, Scheduled, In Progress, Completed and Cancelled, with every valid transition. Rejected, Completed and Cancelled are final states.',
    legend: [
      { label: 'Rounded boxes: states', variant: 'primary' },
      { label: 'Arrows: valid transitions, labelled with who or what triggers them', variant: 'neutral' },
      { label: 'Black dot: initial state; circled dot: final state', variant: 'success' },
    ],
    traces: [
      'The transitions are the STATUS_TRANSITIONS table in services/appointments.js; changeStatus() refuses any other move.',
      'Which role may perform each transition is defined next to it (students can only cancel).',
      'The buttons on the Student, Counsellor and Admin appointment pages come from getAvailableActions() in the same file.',
    ],
  },
];

export default function UmlDiagramsPage() {
  const [activeId, setActiveId] = useState('class');
  const diagram = DIAGRAMS.find((item) => item.id === activeId) || DIAGRAMS[0];

  const tabs = DIAGRAMS.map(({ id, label, icon }) => ({ id, label, icon }));

  return (
    <div>
      <PageHeader
        title="System Design / UML Diagrams"
        subtitle="The five UML diagrams that describe PathWise, drawn live from the source files in the uml/ folder."
      />

      <Alert variant="info" className="mb-2">
        <div className="flex items-center gap-1 flex-wrap">
          <ServerOff size={16} aria-hidden="true" />
          <span>
            PathWise is a frontend-only application. All data is kept in the browser&apos;s localStorage, so none of
            these diagrams contains a backend, API or database component.
          </span>
        </div>
      </Alert>

      <Tabs tabs={tabs} active={activeId} onChange={setActiveId} />

      <Card title={diagram.title} subtitle={`Source file: ${diagram.file}`}>
        <p className="text-muted">{diagram.description}</p>

        <div className="career-section-title" style={{ marginTop: 0 }}>
          How to read this diagram
        </div>
        <div className="tag-list mb-2">
          {diagram.legend.map((entry) => (
            <Badge key={entry.label} variant={entry.variant}>
              {entry.label}
            </Badge>
          ))}
        </div>

        <MermaidDiagram
          key={diagram.id}
          source={diagram.source}
          title={diagram.title}
          diagramKey={`${diagram.id}-diagram`}
        />
      </Card>

      <div className="mt-2">
        <Card title="Where this appears in the code" subtitle="How the diagram matches the running application">
          <ul className="course-list">
            {diagram.traces.map((trace) => (
              <li key={trace}>{trace}</li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}