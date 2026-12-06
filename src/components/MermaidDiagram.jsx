// src/components/MermaidDiagram.jsx
// ---------------------------------------------------------------------------
// Renders one Mermaid diagram (SVG) inside the page.
//
// Props:
//   source     - the Mermaid text (imported from uml/*.mmd with ?raw)
//   title      - used for accessibility labels
//   diagramKey - used for the downloaded file name, e.g. "class-diagram"
//
// Features: loading / error / empty states, zoom in/out, fit to width,
// reset, horizontal and vertical scrolling for large diagrams, SVG download
// and a "show source" toggle.
//
// Give the component a `key` when the diagram changes (the UML page does)
// so every diagram starts with a clean state.
//
// Mermaid is loaded lazily the first time a diagram is shown, so it does not
// slow down the rest of the app. No network access or backend is used.
// ---------------------------------------------------------------------------

import { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2, RotateCcw, Download, Code2 } from 'lucide-react';
import { Button, Alert } from './ui';

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.2;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// ---------- Mermaid loading and rendering (shared by every diagram) ----------

let mermaidPromise = null;

// Loads Mermaid once and applies the PathWise theme.
const getMermaid = () => {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid')
      .then((module) => {
        const mermaid = module.default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'base',
          themeVariables: {
            fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
            fontSize: '15px',
            primaryColor: '#eef2ff',
            primaryBorderColor: '#4f46e5',
            primaryTextColor: '#0f1b4d',
            secondaryColor: '#f3e8ff',
            tertiaryColor: '#f8f9fd',
            lineColor: '#5b6485',
            textColor: '#111936',
            noteBkgColor: '#fef3c7',
            noteBorderColor: '#d97706',
            noteTextColor: '#78350f',
            actorBkg: '#0f1b4d',
            actorBorder: '#0f1b4d',
            actorTextColor: '#ffffff',
            signalColor: '#111936',
          },
          flowchart: { useMaxWidth: false, htmlLabels: true, curve: 'basis' },
          class: { useMaxWidth: false },
          sequence: { useMaxWidth: false, mirrorActors: false },
          state: { useMaxWidth: false },
        });
        return mermaid;
      })
      .catch((error) => {
        mermaidPromise = null; // allow a retry on the next render
        throw error;
      });
  }
  return mermaidPromise;
};

// Renders run one after another so two diagrams never render at the same time.
let renderQueue = Promise.resolve();
let renderCounter = 0;

const renderDiagram = (source) => {
  const task = async () => {
    const mermaid = await getMermaid();
    renderCounter += 1;
    const id = `pathwise-diagram-${renderCounter}`;
    try {
      const { svg } = await mermaid.render(id, source);
      return svg;
    } finally {
      // Mermaid can leave temporary elements behind when a diagram has an error.
      const leftover = document.getElementById(id);
      if (leftover) leftover.remove();
      const leftoverWrapper = document.getElementById(`d${id}`);
      if (leftoverWrapper) leftoverWrapper.remove();
    }
  };
  const result = renderQueue.then(task);
  renderQueue = result.catch(() => {});
  return result;
};

// Reads the natural width and height of the SVG from its viewBox.
const readViewBox = (svgText) => {
  const match = /viewBox="([^"]+)"/.exec(svgText);
  if (!match) return null;
  const parts = match[1].trim().split(/\s+/).map(Number);
  if (parts.length !== 4 || parts.some((value) => Number.isNaN(value)) || parts[2] <= 0 || parts[3] <= 0) {
    return null;
  }
  return { width: parts[2], height: parts[3] };
};

export default function MermaidDiagram({ source, title = 'Diagram', diagramKey = 'diagram' }) {
  const hasSource = Boolean(source && source.trim());

  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [svg, setSvg] = useState('');
  const [size, setSize] = useState(null); // { width, height } of the SVG
  const [errorMessage, setErrorMessage] = useState('');
  const [zoom, setZoom] = useState(1);
  const [showSource, setShowSource] = useState(false);

  const canvasRef = useRef(null);
  const innerRef = useRef(null);

  // Render the diagram when the component opens.
  useEffect(() => {
    if (!hasSource) return undefined;
    let cancelled = false;

    renderDiagram(source)
      .then((result) => {
        if (cancelled) return;
        const naturalSize = readViewBox(result);
        setSvg(result);
        setSize(naturalSize);
        // Start fitted to the available width (never larger than 100%).
        if (naturalSize && canvasRef.current) {
          const available = canvasRef.current.clientWidth - 40;
          setZoom(clamp(available / naturalSize.width, MIN_ZOOM, 1));
        }
        setStatus('ready');
      })
      .catch((error) => {
        if (cancelled) return;
        setErrorMessage(error && error.message ? error.message : 'The diagram could not be drawn.');
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [source, hasSource]);

  // Apply the zoom level to the rendered SVG.
  useEffect(() => {
    if (status !== 'ready' || !size || !innerRef.current) return;
    const element = innerRef.current.querySelector('svg');
    if (!element) return;
    element.removeAttribute('height');
    element.style.maxWidth = 'none';
    element.style.width = `${Math.round(size.width * zoom)}px`;
    element.style.height = 'auto';
  }, [status, svg, size, zoom]);

  // ---------- Toolbar actions ----------

  const zoomIn = () => setZoom((current) => clamp(Math.round((current + ZOOM_STEP) * 100) / 100, MIN_ZOOM, MAX_ZOOM));
  const zoomOut = () => setZoom((current) => clamp(Math.round((current - ZOOM_STEP) * 100) / 100, MIN_ZOOM, MAX_ZOOM));
  const resetZoom = () => setZoom(1);

  const fitToWidth = () => {
    if (!size || !canvasRef.current) return;
    const available = canvasRef.current.clientWidth - 40;
    setZoom(clamp(available / size.width, MIN_ZOOM, MAX_ZOOM));
  };

  const downloadSvg = () => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${diagramKey}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  // ---------- Empty source ----------

  if (!hasSource) {
    return (
      <Alert variant="warning">
        The source file for this diagram is empty. Add the Mermaid text to the matching file in the{' '}
        <strong>uml/</strong> folder and save it, and the diagram will appear here.
      </Alert>
    );
  }

  const ready = status === 'ready';

  return (
    <div>
      <div className="uml-toolbar">
        <div className="zoom-controls">
          <Button variant="secondary" size="sm" icon={ZoomOut} onClick={zoomOut} disabled={!ready || zoom <= MIN_ZOOM} aria-label="Zoom out" />
          <span className="zoom-label">{Math.round(zoom * 100)}%</span>
          <Button variant="secondary" size="sm" icon={ZoomIn} onClick={zoomIn} disabled={!ready || zoom >= MAX_ZOOM} aria-label="Zoom in" />
          <Button variant="secondary" size="sm" icon={Maximize2} onClick={fitToWidth} disabled={!ready}>
            Fit width
          </Button>
          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={resetZoom} disabled={!ready}>
            100%
          </Button>
        </div>
        <div className="flex gap-1 flex-wrap">
          <Button variant="secondary" size="sm" icon={Download} onClick={downloadSvg} disabled={!ready}>
            Download SVG
          </Button>
          <Button variant="ghost" size="sm" icon={Code2} onClick={() => setShowSource((current) => !current)}>
            {showSource ? 'Hide source' : 'Show source'}
          </Button>
        </div>
      </div>

      <div className="diagram-canvas" ref={canvasRef} role="group" aria-label={`${title} (scrollable)`}>
        {status === 'loading' && (
          <div className="diagram-state">
            <div className="spinner" style={{ margin: '0 auto 0.75rem' }} />
            Drawing diagram...
          </div>
        )}

        {status === 'error' && (
          <div className="diagram-error">
            <strong>This diagram could not be drawn.</strong>
            <div style={{ marginTop: 6 }}>{errorMessage}</div>
            <div className="text-small" style={{ marginTop: 6 }}>
              Check the Mermaid text in the matching file in the uml/ folder. Make sure the file contains only the
              diagram (no ``` lines).
            </div>
          </div>
        )}

        {ready && <div className="diagram-inner" ref={innerRef} dangerouslySetInnerHTML={{ __html: svg }} />}
      </div>

      <p className="text-small text-muted mt-1 mb-0">
        Tip: zoom in to read small text, and scroll inside the diagram to move around large diagrams.
      </p>

      {showSource && (
        <pre className="code-block mt-1" aria-label={`${title} source`}>
          {source}
        </pre>
      )}
    </div>
  );
}