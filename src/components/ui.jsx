// src/components/ui.jsx
// ---------------------------------------------------------------------------
// Reusable UI components for PathWise. All styling comes from index.css.
//
// Import only what a page needs, for example:
//   import { Button, Card, Badge, Input } from '../components/ui';
//
// Contents:
//   Buttons ........ Button
//   Layout ......... Card, StatCard, PageHeader
//   Labels ......... Badge, TagList, ChipGroup, Avatar
//   Form fields .... Input, Select, Textarea, Checkbox, SearchInput
//   Data ........... DataTable, ProgressBar, ScoreCircle, Timeline, InfoGrid, InfoItem
//   Feedback ....... Alert, EmptyState, LoadingBox
//   Overlays ....... Modal, ConfirmDialog
//   Navigation ..... Tabs
// ---------------------------------------------------------------------------

import { useEffect, useId } from 'react';
import { Link } from 'react-router-dom';
import { Inbox, Info, CheckCircle2, AlertTriangle, XCircle, X, Search } from 'lucide-react';

// Joins class names, ignoring empty values.
const cx = (...names) => names.filter(Boolean).join(' ');

// ---------- Buttons ----------

// variant: primary | secondary | success | danger | ghost
// size: sm | md | lg
// icon: a lucide-react component (for example Plus)
// to: if given, the button is rendered as a router <Link>
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  block = false,
  to,
  type = 'button',
  className = '',
  ...rest
}) {
  const classes = cx(
    'btn',
    `btn-${variant}`,
    size === 'sm' && 'btn-sm',
    size === 'lg' && 'btn-lg',
    block && 'btn-block',
    className
  );
  const content = (
    <>
      {Icon && <Icon size={size === 'sm' ? 15 : 18} aria-hidden="true" />}
      {children}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...rest}>
        {content}
      </Link>
    );
  }
  return (
    <button type={type} className={classes} {...rest}>
      {content}
    </button>
  );
}

// ---------- Layout ----------

// A white panel. title/subtitle/actions create a header row, footer a footer row.
// padded={false} removes the body padding (useful for tables).
export function Card({
  title,
  subtitle,
  actions,
  footer,
  hover = false,
  padded = true,
  className = '',
  bodyClassName = '',
  children,
}) {
  return (
    <section className={cx('card', hover && 'card-hover', className)}>
      {(title || actions) && (
        <div className="card-header">
          <div>
            {title && <h3 className="card-title">{title}</h3>}
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-1 flex-wrap">{actions}</div>}
        </div>
      )}
      {padded ? <div className={cx('card-body', bodyClassName)}>{children}</div> : children}
      {footer && <div className="card-footer">{footer}</div>}
    </section>
  );
}

// A dashboard number card.
// icon: lucide component. tone: primary | success | warning | danger | info | accent
export function StatCard({ icon: Icon, label, value, hint, tone = 'primary' }) {
  return (
    <div className="card stat-card">
      {Icon && (
        <div className={cx('stat-icon', tone !== 'primary' && `tone-${tone}`)}>
          <Icon size={24} aria-hidden="true" />
        </div>
      )}
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
    </div>
  );
}

// The title row at the top of every page. `actions` holds buttons.
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

// ---------- Labels ----------

// variant: primary | success | warning | danger | info | neutral
export function Badge({ children, variant = 'neutral', className = '' }) {
  return <span className={cx('badge', `badge-${variant}`, className)}>{children}</span>;
}

// A row of small tags. items: array of strings.
// variant: '' (plain) | 'match' (green) | 'missing' (amber)
export function TagList({ items = [], variant = '' }) {
  if (items.length === 0) return null;
  return (
    <div className="tag-list">
      {items.map((item) => (
        <span key={item} className={cx('tag', variant && `tag-${variant}`)}>
          {item}
        </span>
      ))}
    </div>
  );
}

// Selectable chips (used for interests and skills).
// options: [{ id, label }]   selected: array of ids   onToggle(id)
export function ChipGroup({ options, selected = [], onToggle }) {
  return (
    <div className="chip-group">
      {options.map((option) => {
        const isSelected = selected.includes(option.id);
        return (
          <button
            key={option.id}
            type="button"
            className={cx('chip', isSelected && 'chip-selected')}
            onClick={() => onToggle(option.id)}
            aria-pressed={isSelected}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

// Initials of a name inside a coloured circle. size: '' | 'lg'
export function Avatar({ name = '', size = '' }) {
  const initials =
    String(name)
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?';
  return (
    <div className={cx('avatar', size === 'lg' && 'avatar-lg')} aria-hidden="true">
      {initials}
    </div>
  );
}

// ---------- Form fields ----------
// Each field shows its own label, hint and error message and links the label
// to the input, so pages only pass props.

function Field({ id, label, required, error, hint, children }) {
  return (
    <div className="form-group">
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
          {required && <span className="required">*</span>}
        </label>
      )}
      {children}
      {error && <div className="form-error">{error}</div>}
      {!error && hint && <div className="form-hint">{hint}</div>}
    </div>
  );
}

export function Input({ label, error, hint, required, id, className = '', ...rest }) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  return (
    <Field id={fieldId} label={label} required={required} error={error} hint={hint}>
      <input
        id={fieldId}
        className={cx('form-input', error && 'is-invalid', className)}
        aria-invalid={Boolean(error)}
        {...rest}
      />
    </Field>
  );
}

// options: array of strings, or array of { value, label }
// placeholder: text of the empty first option (leave out for no empty option)
export function Select({
  label,
  error,
  hint,
  required,
  id,
  options = [],
  placeholder,
  className = '',
  ...rest
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  return (
    <Field id={fieldId} label={label} required={required} error={error} hint={hint}>
      <select
        id={fieldId}
        className={cx('form-select', error && 'is-invalid', className)}
        aria-invalid={Boolean(error)}
        {...rest}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => {
          const value = typeof option === 'object' ? option.value : option;
          const text = typeof option === 'object' ? option.label : option;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
    </Field>
  );
}

export function Textarea({ label, error, hint, required, id, className = '', ...rest }) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  return (
    <Field id={fieldId} label={label} required={required} error={error} hint={hint}>
      <textarea
        id={fieldId}
        className={cx('form-textarea', error && 'is-invalid', className)}
        aria-invalid={Boolean(error)}
        {...rest}
      />
    </Field>
  );
}

export function Checkbox({ label, className = '', ...rest }) {
  return (
    <label className={cx('form-checkbox', className)}>
      <input type="checkbox" {...rest} />
      <span>{label}</span>
    </label>
  );
}

// A search box with an icon. Used above tables.
export function SearchInput({ value, onChange, placeholder = 'Search...', ...rest }) {
  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 320 }}>
      <Search
        size={16}
        aria-hidden="true"
        style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#8b93ad' }}
      />
      <input
        type="search"
        className="form-input search-input"
        style={{ paddingLeft: 36, maxWidth: 'none' }}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        aria-label={placeholder}
        {...rest}
      />
    </div>
  );
}

// ---------- Data display ----------

// columns: [{ key, header, render?: (row) => node, className? }]
// rows: array of objects. rowKey: the field that is unique per row (default 'id').
export function DataTable({
  columns,
  rows,
  rowKey = 'id',
  emptyTitle = 'Nothing to show yet',
  emptyMessage = '',
  emptyIcon,
}) {
  if (!rows || rows.length === 0) {
    return <EmptyState icon={emptyIcon} title={emptyTitle} message={emptyMessage} />;
  }
  return (
    <div className="table-wrapper">
      <table className="table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={column.className}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row[rowKey] !== undefined ? row[rowKey] : index}>
              {columns.map((column) => (
                <td key={column.key} className={column.className}>
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// A horizontal bar. value is 0-100.
// tone: '' (purple gradient) | success | warning | danger
// label shows on the left, and the percentage on the right when showValue is true.
export function ProgressBar({ value = 0, label, tone = '', showValue = true, size = '' }) {
  const percent = Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
  return (
    <div className={cx('progress', size === 'sm' && 'progress-sm')}>
      {(label || showValue) && (
        <div className="progress-top">
          <span>{label}</span>
          {showValue && <span>{percent}%</span>}
        </div>
      )}
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
      >
        <div className={cx('progress-fill', tone && `tone-${tone}`)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

// A circular score meter. value is 0-100.
export function ScoreCircle({ value = 0, label = 'score' }) {
  const percent = Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
  return (
    <div className="score-circle" style={{ '--score-deg': `${percent * 3.6}deg` }}>
      <span className="score-circle-value">{percent}%</span>
      <span className="score-circle-label">{label}</span>
    </div>
  );
}

// A vertical history list. items: [{ title, time, note }]
export function Timeline({ items = [] }) {
  return (
    <ul className="timeline">
      {items.map((item, index) => (
        <li key={`${item.title}-${index}`} className="timeline-item">
          <span className="timeline-dot" />
          <div className="fw-600">{item.title}</div>
          {item.time && <div className="timeline-time">{item.time}</div>}
          {item.note && <div className="text-small text-muted">{item.note}</div>}
        </li>
      ))}
    </ul>
  );
}

// A two-column grid of InfoItem labels and values.
export function InfoGrid({ children }) {
  return <div className="info-grid">{children}</div>;
}

export function InfoItem({ label, children }) {
  return (
    <div>
      <div className="info-label">{label}</div>
      <div className="info-value">{children || '-'}</div>
    </div>
  );
}

// ---------- Feedback ----------

const ALERT_ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
};

// variant: info | success | warning | danger
export function Alert({ variant = 'info', children, className = '' }) {
  const Icon = ALERT_ICONS[variant] || Info;
  return (
    <div className={cx('alert', `alert-${variant}`, className)} role="alert">
      <Icon size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
      <div>{children}</div>
    </div>
  );
}

// Shown in place of a list or table that has no items.
// icon: lucide component. action: a node such as a <Button>.
export function EmptyState({ icon: Icon = Inbox, title, message, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon size={28} aria-hidden="true" />
      </div>
      {title && <h3>{title}</h3>}
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export function LoadingBox({ message = 'Loading...' }) {
  return (
    <div className="loading-box">
      <div className="spinner" />
      <span>{message}</span>
    </div>
  );
}

// ---------- Overlays ----------

// size: '' (default width) | 'lg'
// footer: a node, usually buttons. Closes on Escape or a click on the dark overlay.
export function Modal({ isOpen, onClose, title, size = '', footer, children }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={cx('modal', size === 'lg' && 'modal-lg')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

// A yes/no question in a modal. confirmVariant: danger | primary | success
export function ConfirmDialog({
  isOpen,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmVariant = 'danger',
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="mb-0">{message}</p>
    </Modal>
  );
}

// ---------- Navigation ----------

// tabs: [{ id, label, icon?, count? }]   active: id of the open tab   onChange(id)
export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active === tab.id}
            className={cx('tab', active === tab.id && 'tab-active')}
            onClick={() => onChange(tab.id)}
          >
            {Icon && <Icon size={16} aria-hidden="true" />}
            {tab.label}
            {tab.count !== undefined && <span className="badge badge-neutral">{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}