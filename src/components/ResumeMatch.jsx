// src/components/ResumeMatch.jsx
// ---------------------------------------------------------------------------
// "Resume skill match" card, shown on the Progress Tracker page under the
// student's chosen career.
//
// Props
//   career     - the chosen career object (from storage)
//   analysis   - the saved result for this career, or null
//   onAnalysed - function(analysis): called with a new result; the parent
//                (Progress.jsx) saves it with the student's career goal
//   onRemove   - function(): called when the student deletes the result
//
// Give this component key={career.id} so it starts fresh when the career
// changes.
//
// Flow: choose a file (or paste text) -> read it in the browser
//   (services/resumeAnalyzer.js) -> match the career's skills -> show matched
//   skills, missing skills and YouTube / Udemy / Coursera search links for
//   each missing skill.
//
// Privacy: the resume is read on this device and is never uploaded or
// stored. Only the result (file name, date, percentage and skill lists) is
// saved.
// ---------------------------------------------------------------------------

import { useMemo, useRef, useState } from 'react';
import { Upload, FileText, Check, X, ExternalLink, RefreshCw, Trash2, ShieldCheck } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { getResumeSkillsForCareer } from '../data/resumeSkills';
import {
  extractTextFromFile,
  analyzeResume,
  buildCourseLinks,
  getMatchLevel,
  ACCEPTED_FILE_TYPES,
  MAX_FILE_BYTES,
  MIN_TEXT_CHARS,
} from '../services/resumeAnalyzer';
import { formatDateTime } from '../services/appointments';
import { Card, Button, Alert, Badge, Tabs, Textarea, TagList, ScoreCircle } from './ui';

const INPUT_TABS = [
  { id: 'upload', label: 'Upload file', icon: Upload },
  { id: 'paste', label: 'Paste text', icon: FileText },
];

export default function ResumeMatch({ career, analysis, onAnalysed, onRemove }) {
  const toast = useToast();
  const fileInput = useRef(null);

  // Only a result made for THIS career counts.
  const hasResult = Boolean(analysis) && analysis.careerId === career.id;

  const [showForm, setShowForm] = useState(!hasResult);
  const [inputTab, setInputTab] = useState('upload');
  const [pasteText, setPasteText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  // The skills that will be checked for this career.
  const checked = useMemo(() => getResumeSkillsForCareer(career), [career]);

  const formVisible = showForm || !hasResult;
  const maxMb = MAX_FILE_BYTES / (1024 * 1024);

  // ---------- Analysing ----------

  // Matches the text and hands the result to the parent.
  const finish = (text, details) => {
    const result = analyzeResume(text, career, details);
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    onAnalysed(result.analysis);
    setShowForm(false);
    setPasteText('');
    setError('');
    toast.success(`Resume checked: ${result.analysis.matchPercent}% of the skills were found.`);
  };

  const handleFile = async (file) => {
    if (!file) return;
    setError('');
    setBusy(true);
    const read = await extractTextFromFile(file);
    if (!read.success) {
      setBusy(false);
      setError(read.error);
      return;
    }
    finish(read.text, { fileName: file.name, source: 'file' });
  };

  const handleFileChange = (event) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = ''; // lets the student pick the same file again later
    handleFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    if (busy) return;
    const file = event.dataTransfer.files && event.dataTransfer.files[0];
    handleFile(file);
  };

  const handleAnalyseText = () => {
    if (pasteText.trim().length < MIN_TEXT_CHARS) {
      setError('Please paste at least a few lines of your resume.');
      return;
    }
    setError('');
    setBusy(true);
    finish(pasteText, { fileName: 'Pasted text', source: 'text' });
  };

  const handleRemove = () => {
    onRemove();
    setShowForm(true);
    setError('');
    toast.info('Resume result removed.');
  };

  const dropStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '1.75rem 1rem',
    textAlign: 'center',
    border: `2px dashed ${dragging ? 'var(--primary)' : 'var(--border-strong)'}`,
    borderRadius: 'var(--radius)',
    background: dragging ? 'var(--primary-light)' : 'var(--surface-2, #f8f9fd)',
    transition: 'all 0.15s ease',
  };

  // ---------- Pieces used by both views ----------

  const privacyNote = (
    <p className="text-small text-muted" style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-start' }}>
      <ShieldCheck size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
      <span>
        Your resume is read in your browser only. It is not uploaded or stored; only the results are saved.
      </span>
    </p>
  );

  const broadNotice = (mode) =>
    mode === 'broad' && (
      <Alert variant="info" className="mb-2">
        This career does not have a detailed skill list yet, so only its general skills are checked. The results
        will be less specific.
      </Alert>
    );

  // ---------- View 1: choose a file or paste text ----------

  if (formVisible) {
    return (
      <Card title="Resume skill match" subtitle={`See how your resume lines up with ${career.title}`}>
        {privacyNote}
        {broadNotice(checked.mode)}

        <div className="career-section-title" style={{ marginTop: 0 }}>
          Skills we will look for ({checked.skills.length})
        </div>
        <TagList items={checked.skills.map((skill) => skill.label)} />

        <div className="mt-2">
          <Tabs
            tabs={INPUT_TABS}
            active={inputTab}
            onChange={(id) => {
              setInputTab(id);
              setError('');
            }}
          />
        </div>

        {error && (
          <Alert variant="danger" className="mb-2">
            {error}
          </Alert>
        )}

        {inputTab === 'upload' ? (
          <div
            style={dropStyle}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            {busy ? (
              <>
                <div className="spinner" />
                <div className="fw-600">Reading your resume...</div>
              </>
            ) : (
              <>
                <Upload size={30} aria-hidden="true" className="text-primary" />
                <div className="fw-600">Drag and drop your resume here</div>
                <div className="text-small text-muted">PDF, DOCX or TXT, up to {maxMb} MB</div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={FileText}
                  className="mt-1"
                  onClick={() => fileInput.current && fileInput.current.click()}
                >
                  Choose file
                </Button>
              </>
            )}
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPTED_FILE_TYPES}
              className="sr-only"
              onChange={handleFileChange}
              aria-label="Choose your resume file"
              tabIndex={-1}
            />
          </div>
        ) : (
          <div>
            <Textarea
              label="Resume text"
              placeholder="Paste the text of your resume here, including your skills, projects and experience."
              value={pasteText}
              onChange={(event) => {
                setPasteText(event.target.value);
                setError('');
              }}
              style={{ minHeight: 200 }}
              hint={`${pasteText.length} characters`}
            />
            <Button icon={Check} onClick={handleAnalyseText} disabled={busy}>
              {busy ? 'Checking...' : 'Check my skills'}
            </Button>
          </div>
        )}

        {hasResult && (
          <div className="mt-2">
            <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>
              Cancel and show my last result
            </Button>
          </div>
        )}
      </Card>
    );
  }

  // ---------- View 2: results ----------

  const level = getMatchLevel(analysis.matchPercent);
  const matchedCount = analysis.matched.length;

  return (
    <div className="flex flex-col gap-2">
      <Card
        title="Resume skill match"
        subtitle={`${analysis.fileName || 'Your resume'} · checked ${formatDateTime(analysis.analysedAt)}`}
        actions={
          <>
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => setShowForm(true)}>
              Check another resume
            </Button>
            <Button variant="ghost" size="sm" icon={Trash2} onClick={handleRemove}>
              Remove result
            </Button>
          </>
        }
      >
        {privacyNote}
        {broadNotice(analysis.mode)}

        <div className="flex items-center gap-3 flex-wrap">
          <ScoreCircle value={analysis.matchPercent} label="match" />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div className="flex items-center gap-1 flex-wrap mb-1">
              <h3 className="mb-0">
                {matchedCount} of {analysis.totalSkills} skills found
              </h3>
              <Badge variant={level.variant}>{level.label}</Badge>
            </div>
            <p className="text-muted mb-0">
              {analysis.missing.length === 0
                ? `Your resume shows every skill we looked for in ${career.title}.`
                : `${analysis.missing.length} skill${analysis.missing.length === 1 ? ' is' : 's are'} not visible in your resume yet. Learn them, then add them to your resume with a project or certificate.`}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid-2">
        {/* ---------- Matched ---------- */}
        <Card title={`Matched skills (${matchedCount})`} subtitle="Found in your resume">
          {matchedCount === 0 ? (
            <p className="text-muted text-small mb-0">None of the skills for this career were found in your resume.</p>
          ) : (
            analysis.matched.map((skill) => (
              <div key={skill.id} className="list-row" style={{ alignItems: 'flex-start' }}>
                <div className="flex items-center gap-1">
                  <Check size={16} aria-hidden="true" className="text-success" />
                  <span className="fw-600">{skill.label}</span>
                </div>
                <div style={{ maxWidth: '55%' }}>
                  <TagList items={skill.evidence} variant="match" />
                </div>
              </div>
            ))
          )}
        </Card>

        {/* ---------- Missing ---------- */}
        <Card title={`Missing skills (${analysis.missing.length})`} subtitle="Not found in your resume">
          {analysis.missing.length === 0 ? (
            <p className="text-muted text-small mb-0">Nothing is missing. Great work!</p>
          ) : (
            analysis.missing.map((skill) => (
              <div key={skill.id} className="list-row" style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <div className="flex items-center gap-1" style={{ minWidth: 170 }}>
                  <X size={16} aria-hidden="true" className="text-danger" />
                  <span className="fw-600">{skill.label}</span>
                </div>
                <div className="flex gap-1 flex-wrap">
                  {buildCourseLinks(skill.search).map((link) => (
                    <a
                      key={link.provider}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                      aria-label={`Search ${link.provider} for ${skill.label} courses (opens in a new tab)`}
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      {link.provider}
                    </a>
                  ))}
                </div>
              </div>
            ))
          )}
        </Card>
      </div>

      <Alert variant="info">
        Matching looks for keywords in your resume, so it is a guide and not a verdict: a skill written in different
        words may be missed. The course buttons open live searches on YouTube, Udemy and Coursera. They are search
        results, not recommended courses, so check ratings and reviews before you choose one.
      </Alert>
    </div>
  );
}