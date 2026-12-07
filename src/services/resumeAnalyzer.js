// src/services/resumeAnalyzer.js
// ---------------------------------------------------------------------------
// Resume skill matching for PathWise. Everything runs in the browser: the
// resume is read on this device and is never uploaded anywhere.
//
//   1. extractTextFromFile()  - reads PDF, DOCX or TXT files into plain text
//   2. analyzeResume()        - matches the career's skills against the text
//   3. buildCourseLinks()     - YouTube / Udemy / Coursera search links
//   4. getMatchLevel()        - label and Badge colour for a match percentage
//
// The skills and keywords for each career live in data/resumeSkills.js.
//
// Only the RESULT of the analysis is meant to be saved (see ResumeMatch.jsx):
// file name, date, match percentage, matched and missing skills. The resume
// text itself is never stored.
//
// Matching is by keywords, so it is a guide, not a verdict: a skill written
// in unusual words can be missed, and a skill that is only mentioned in
// passing can be counted.
// ---------------------------------------------------------------------------

import { getResumeSkillsForCareer } from '../data/resumeSkills';

// ---------- Limits and file types ----------

export const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PDF_PAGES = 12; // a resume is a few pages; this stops huge files
export const MIN_TEXT_CHARS = 80; // less than this is not a usable resume
export const MAX_TEXT_CHARS = 100000; // longer text is cut off before matching
export const ACCEPTED_FILE_TYPES = '.pdf,.docx,.txt'; // for <input accept="...">

const SUPPORTED_EXTENSIONS = ['pdf', 'docx', 'txt'];

const fail = (error) => ({ success: false, error });

const getExtension = (fileName) => {
  const match = /\.([a-z0-9]+)$/i.exec(fileName || '');
  return match ? match[1].toLowerCase() : '';
};

// ---------- 1. Reading files ----------

// Tidies text from a file or from the paste box so keywords can be found.
const cleanText = (raw) =>
  String(raw || '')
    .normalize('NFKC') // turns ligatures such as "ﬁ" into normal letters
    .replace(/\u00ad/g, '') // soft hyphens
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\r/g, '\n')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();

// PDF: pdfjs-dist is loaded only when a PDF is chosen, so it does not slow
// down the rest of the app.
//
// Two details that matter:
//   - The LEGACY build is used because the standard build relies on very new
//     browser features (such as Map.getOrInsertComputed) that many browsers
//     do not have yet, which makes PDF reading fail.
//   - A document is closed with loadingTask.destroy(). PDFDocumentProxy has no
//     destroy() method in pdfjs-dist 6, and cleanup must never throw away text
//     that was already read.
const readPdf = async (file) => {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const worker = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });

  try {
    const pdf = await loadingTask.promise;
    const pages = [];
    const pageCount = Math.min(pdf.numPages, MAX_PDF_PAGES);
    for (let number = 1; number <= pageCount; number += 1) {
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();
      pages.push(
        content.items
          .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : ''))
          .join('')
      );
      page.cleanup();
    }
    return pages.join('\n');
  } finally {
    try {
      await loadingTask.destroy();
    } catch (cleanupError) {
      console.warn('PathWise: could not close the PDF after reading it', cleanupError);
    }
  }
};

// DOCX: mammoth reads the text out of the Word file.
const readDocx = async (file) => {
  const module = await import('mammoth/mammoth.browser.js');
  const mammoth = module.default || module;
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return result.value;
};

// Reading must never leave the spinner running forever.
const READ_TIMEOUT_MS = 45000;

const withTimeout = (promise, milliseconds) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('READ_TIMEOUT')), milliseconds);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });

// Reads a File object chosen by the student.
// Returns { success: true, text } or { success: false, error }.
export const extractTextFromFile = async (file) => {
  if (!file) return fail('Please choose a file.');

  const extension = getExtension(file.name);
  if (extension === 'doc') {
    return fail('Old .doc files are not supported. Please save your resume as .docx or PDF and try again.');
  }
  if (!SUPPORTED_EXTENSIONS.includes(extension)) {
    return fail('Please upload a PDF, DOCX or TXT file.');
  }
  if (file.size === 0) return fail('This file is empty.');
  if (file.size > MAX_FILE_BYTES) {
    return fail(`This file is larger than ${MAX_FILE_BYTES / (1024 * 1024)} MB. Please upload a smaller file.`);
  }

  try {
    let text;
    if (extension === 'pdf') text = await withTimeout(readPdf(file), READ_TIMEOUT_MS);
    else if (extension === 'docx') text = await withTimeout(readDocx(file), READ_TIMEOUT_MS);
    else text = await file.text();

    const cleaned = cleanText(text);
    if (cleaned.length < MIN_TEXT_CHARS) {
      return fail(
        extension === 'pdf'
          ? 'We could not find enough text in this PDF. It may be a scanned image. Please upload a text-based PDF (exported from Word or Google Docs), or paste your resume text instead.'
          : 'We could not find enough text in this file. Please check it, or paste your resume text instead.'
      );
    }
    return { success: true, text: cleaned };
  } catch (error) {
    console.error('PathWise: could not read the resume file', error);
    if (error && error.name === 'PasswordException') {
      return fail('This PDF is password protected. Please remove the password and try again.');
    }
    if (error && error.message === 'READ_TIMEOUT') {
      return fail('Reading this file took too long. Please try a smaller file, or paste your resume text instead.');
    }
    const reason = error && error.message ? ` (${String(error.message).slice(0, 140)})` : '';
    return fail(`We could not read this file${reason}. Please check that it is not damaged, or paste your resume text instead.`);
  }
};

// ---------- 2. Matching ----------

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A keyword counts only as a whole word or phrase, so "java" does not match
// "javascript" and "sql" does not match "mysql" (MySQL has its own keyword).
// The characters + # may be part of a word (C++, C#).
const keywordPattern = (keyword) =>
  new RegExp(`(?:^|[^a-z0-9+#])${escapeRegExp(keyword)}(?![a-z0-9+#])`);

// Finds which of the given skills appear in the text.
// skills: [{ id, label, keywords, search }]
// Returns { matched: [{ id, label, evidence }], missing: [{ id, label, search }] }
// "evidence" lists the keywords that were found in the resume.
export const findSkillsInText = (text, skills) => {
  const haystack = cleanText(text).slice(0, MAX_TEXT_CHARS).toLowerCase().replace(/\s+/g, ' ');
  const matched = [];
  const missing = [];

  skills.forEach((skill) => {
    const found = (skill.keywords || []).filter((keyword) => keywordPattern(keyword).test(haystack));
    if (found.length > 0) {
      matched.push({ id: skill.id, label: skill.label, evidence: found.slice(0, 4) });
    } else {
      missing.push({ id: skill.id, label: skill.label, search: skill.search || skill.label });
    }
  });

  return { matched, missing };
};

// Analyses resume text for one career.
//   text    - the resume text (from extractTextFromFile or the paste box)
//   career  - a career object from storage (needs id and requiredSkills)
//   details - { fileName, source } where source is 'file' or 'text'
// Returns { success: true, analysis } or { success: false, error }.
// The analysis object is what gets saved; it never contains the resume text.
export const analyzeResume = (text, career, details = {}) => {
  if (!career) return fail('Please choose a career first.');

  const { mode, skills } = getResumeSkillsForCareer(career);
  if (skills.length === 0) {
    return fail('This career has no skills to check yet. Please ask the administrator to add some.');
  }

  const cleaned = cleanText(text);
  if (cleaned.length < MIN_TEXT_CHARS) {
    return fail('Please add a little more of your resume. At least a few lines are needed.');
  }

  const { matched, missing } = findSkillsInText(cleaned, skills);

  return {
    success: true,
    analysis: {
      careerId: career.id,
      fileName: details.fileName || '',
      source: details.source || 'file',
      analysedAt: new Date().toISOString(),
      mode, // 'detailed' or 'broad' (see data/resumeSkills.js)
      totalSkills: skills.length,
      matchPercent: Math.round((matched.length / skills.length) * 100),
      matched,
      missing,
    },
  };
};

// ---------- 3. Course links ----------

// Search links, not hand-picked courses: a frontend-only app cannot call the
// YouTube, Udemy or Coursera APIs, and these links always open live results.
// `search` is the skill text, for example "Machine learning".
export const buildCourseLinks = (search) => {
  const term = String(search || '').trim();
  return [
    {
      provider: 'YouTube',
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${term} tutorial for beginners`)}`,
    },
    {
      provider: 'Udemy',
      url: `https://www.udemy.com/courses/search/?q=${encodeURIComponent(term)}`,
    },
    {
      provider: 'Coursera',
      url: `https://www.coursera.org/search?query=${encodeURIComponent(term)}`,
    },
  ];
};

// ---------- 4. Labels ----------

// Label and Badge variant (see Badge in components/ui.jsx) for a match percentage.
export const getMatchLevel = (percent) => {
  if (percent >= 75) return { label: 'Strong match', variant: 'success' };
  if (percent >= 50) return { label: 'Good start', variant: 'primary' };
  if (percent >= 25) return { label: 'Needs work', variant: 'warning' };
  return { label: 'Early stage', variant: 'neutral' };
};