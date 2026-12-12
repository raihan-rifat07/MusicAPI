// Update banner (dismissible) + blocking min-version modal.
// Mounted once in App; state lives in useUpdateCheck's shared store.

import Icon from '../../components/Icon';
import { APP_VERSION } from '../../lib/config';
import {
  dismissUpdate, installUpdate, useLaunchUpdateCheck, useUpdateState,
} from './useUpdateCheck';
import './update.css';

/** Release notes are Markdown; show them as tidy plain text. */
function cleanNotes(notes: string): string {
  return notes
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export default function UpdateBanner() {
  useLaunchUpdateCheck();
  const { status, update, dismissed, installing, progress } =
    useUpdateState();

  if (!update || (status !== 'available' && status !== 'blocked')) {
    return null;
  }
  const blocked = status === 'blocked';
  if (!blocked && dismissed) return null;

  const notes = cleanNotes(update.notes);
  const card = (
    <div className={`update-card${blocked ? ' update-card-blocking' : ''}`}
      role={blocked ? 'alertdialog' : 'status'}
      aria-label={blocked ? 'Update required' : 'Update available'}>
      <span className="update-icon" aria-hidden="true">
        <Icon name="download" size={20} />
      </span>
      <div className="update-body">
        <strong className="update-title">
          {blocked
            ? 'Update required'
            : `MusicAPI ${update.version} is available`}
        </strong>
        <span className="update-sub">
          {blocked
            ? `Version ${APP_VERSION} is no longer supported. `
              + `Update to ${update.version} to keep listening.`
            : `You are on ${APP_VERSION}.`}
        </span>
        {notes && <p className="update-notes">{notes}</p>}
        {installing && (
          <span className="update-progress" aria-live="polite">
            <span className="update-progress-bar"
              style={{ width: `${progress ?? 0}%` }} />
          </span>
        )}
      </div>
      <div className="update-actions">
        <button className="btn-primary update-btn"
          disabled={installing}
          onClick={() => void installUpdate()}>
          {installing
            ? progress != null ? `Updating ${progress}%` : 'Updating…'
            : 'Update now'}
        </button>
        {!blocked && (
          <button className="update-dismiss" aria-label="Dismiss update"
            onClick={dismissUpdate}>
            <Icon name="x" size={16} />
          </button>
        )}
      </div>
    </div>
  );

  if (blocked) {
    return <div className="update-blocking-backdrop">{card}</div>;
  }
  return <div className="update-banner-wrap">{card}</div>;
}
