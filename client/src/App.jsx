import { useCallback, useEffect, useMemo, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const emptyForm = { title: '', description: '', priority: 'Medium', status: 'Open', labels: '', dueDate: '' };
const initials = (text) => text.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const error = new Error(body.error || 'Request failed. Please try again.');
    error.details = body.details || {};
    throw error;
  }
  return response.status === 204 ? null : response.json();
}

function App() {
  const [issues, setIssues] = useState([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All issues');
  const [priorityFilter, setPriorityFilter] = useState('All priorities');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const loadIssues = useCallback(async () => {
    setError('');
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (statusFilter !== 'All issues') params.set('status', statusFilter);
    if (priorityFilter !== 'All priorities') params.set('priority', priorityFilter);
    try { const data = await request(`/issues?${params}`); setIssues(data.issues); }
    catch (err) { setError(err.message); }
  }, [query, statusFilter, priorityFilter]);

  useEffect(() => { const timer = setTimeout(loadIssues, 180); return () => clearTimeout(timer); }, [loadIssues]);

  const stats = useMemo(() => ({ total: issues.length, open: issues.filter((item) => item.status === 'Open').length, progress: issues.filter((item) => item.status === 'In Progress').length, resolved: issues.filter((item) => item.status === 'Resolved').length }), [issues]);
  const openCreate = () => { setError(''); setFieldErrors({}); setForm(emptyForm); setModal({ mode: 'create' }); };
  const openEdit = (issue) => { setError(''); setFieldErrors({}); setForm({ ...issue, dueDate: issue.dueDate ? issue.dueDate.slice(0, 10) : '', labels: issue.labels.join(', ') }); setModal({ mode: 'edit', issue }); };
  const updateField = (key, value) => { setForm((current) => ({ ...current, [key]: value })); setFieldErrors((current) => ({ ...current, [key]: undefined })); };
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setFieldErrors({});
    const payload = { title: form.title, description: form.description, priority: form.priority, status: form.status, labels: form.labels.split(',').map((label) => label.trim()).filter(Boolean), dueDate: form.dueDate || null };
    try {
      if (modal.mode === 'create') await request('/issues', { method: 'POST', body: JSON.stringify(payload) });
      else await request(`/issues/${modal.issue._id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      setModal(null); await loadIssues();
    } catch (err) { setError(err.message); setFieldErrors(err.details || {}); }
    finally { setBusy(false); }
  };
  const remove = async (issue) => {
    if (!window.confirm(`Delete “${issue.title}”? This cannot be undone.`)) return;
    try { await request(`/issues/${issue._id}`, { method: 'DELETE' }); await loadIssues(); }
    catch (err) { setError(err.message); }
  };
  const updateStatus = async (issue, status) => {
    try { await request(`/issues/${issue._id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); await loadIssues(); }
    catch (err) { setError(err.message); }
  };

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">b</span><span>bugnest</span></div>
      <div className="workspace"><span className="workspace-icon">S</span><span><strong>Studio Team</strong><small>Free workspace</small></span><span className="chevron">⌄</span></div>
      <p className="nav-label">WORKSPACE</p>
      <button className="nav-item active"><span>▦</span>Issues <span className="nav-count">{stats.total}</span></button>
      <button className="nav-item" onClick={() => { setStatusFilter('All issues'); setPriorityFilter('All priorities'); setQuery(''); }}><span>◷</span>Activity</button>
      <p className="nav-label project-label">YOUR PROJECTS</p>
      <button className="project-item"><i className="dot purple" />Platform</button>
      <button className="project-item"><i className="dot yellow" />Website</button>
      <button className="project-item"><i className="dot green" />Mobile app</button>
      <div className="sidebar-bottom"><div className="avatar">BM</div><div><strong>Bhavadharani</strong><small>Personal workspace</small></div><span className="more">···</span></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>Issues</strong></div><div className="top-actions"><span className="help">? <span>Help center</span></span><div className="avatar small">BM</div></div></header>
      <section className="content">
        <div className="page-heading"><div><div className="eyebrow">STUDIO TEAM <span>·</span> PLATFORM</div><h1>Issues <span className="heading-count">{stats.total}</span></h1><p>Track work, spot blockers, and keep your team moving.</p></div><button className="primary-button" onClick={openCreate}><span>＋</span> New issue</button></div>
        <div className="stats-grid">
          <div className="stat-card"><div className="stat-top"><span>Total issues</span><span className="stat-icon violet">▦</span></div><strong>{stats.total}</strong><small>Across your workspace</small></div>
          <div className="stat-card"><div className="stat-top"><span>Open</span><span className="stat-icon blue">◷</span></div><strong>{stats.open}</strong><small>Ready to be picked up</small></div>
          <div className="stat-card"><div className="stat-top"><span>In progress</span><span className="stat-icon amber">↗</span></div><strong>{stats.progress}</strong><small>Currently being worked on</small></div>
          <div className="stat-card"><div className="stat-top"><span>Resolved</span><span className="stat-icon green">✓</span></div><strong>{stats.resolved}</strong><small>Completed issues</small></div>
        </div>
        <div className="list-toolbar"><div className="list-title"><h2>All issues</h2><span>{issues.length} results</span></div><div className="filters"><label className="searchbox"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search issues..." /></label><select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option>All issues</option><option>Open</option><option>In Progress</option><option>Resolved</option></select><select aria-label="Filter by priority" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}><option>All priorities</option><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></select></div></div>
        {error && <div className="alert" role="alert"><span>!</span>{error}<button onClick={loadIssues}>Retry</button></div>}
        <div className="issue-table-wrap"><table><thead><tr><th>ISSUE</th><th>STATUS</th><th>PRIORITY</th><th>LABELS</th><th>UPDATED</th><th /></tr></thead><tbody>
          {issues.map((issue) => <tr key={issue._id}>
            <td><div className="issue-title"><span className={`issue-symbol ${issue.status === 'Resolved' ? 'done' : issue.priority === 'Critical' ? 'critical' : ''}`}>{issue.status === 'Resolved' ? '✓' : '○'}</span><div><strong>{issue.title}</strong><small>{issue.description || 'No description'}</small></div></div></td>
            <td><select className={`status-pill status-${issue.status.toLowerCase().replace(' ', '-')}`} aria-label={`Status for ${issue.title}`} value={issue.status} onChange={(e) => updateStatus(issue, e.target.value)}><option>Open</option><option>In Progress</option><option>Resolved</option></select></td>
            <td><span className={`priority priority-${issue.priority.toLowerCase()}`}><i />{issue.priority}</span></td>
            <td><div className="labels">{issue.labels.length ? issue.labels.slice(0, 2).map((label) => <span key={label} className="label">{label}</span>) : <span className="muted">—</span>}{issue.labels.length > 2 && <span className="label">+{issue.labels.length - 2}</span>}</div></td>
            <td><span className="date">{new Date(issue.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></td>
            <td><div className="row-actions"><button title="Edit issue" aria-label={`Edit ${issue.title}`} onClick={() => openEdit(issue)}>✎</button><button title="Delete issue" aria-label={`Delete ${issue.title}`} onClick={() => remove(issue)}>×</button></div></td>
          </tr>)}
          {!issues.length && <tr><td colSpan="6"><div className="empty-state"><span className="empty-icon">⌕</span><strong>{error ? 'Issues could not be loaded' : 'Nothing on your plate'}</strong><p>{error ? 'Check that the API and MongoDB are running, then retry.' : query || statusFilter !== 'All issues' || priorityFilter !== 'All priorities' ? 'Try adjusting your search or filters.' : 'Create your first issue to get the ball rolling.'}</p>{!error && <button className="text-button" onClick={openCreate}>＋ Create an issue</button>}</div></td></tr>}
        </tbody></table></div>
        <footer className="table-footer"><span>Showing <strong>{issues.length ? 1 : 0}–{issues.length}</strong> of <strong>{issues.length}</strong> issues</span><span className="keyboard-hint"><kbd>⌘</kbd> <kbd>K</kbd> Quick search</span></footer>
      </section>
    </main>

    {modal && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setModal(null)}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><span className="eyebrow">ISSUE DETAILS</span><h2 id="modal-title">{modal.mode === 'create' ? 'Create an issue' : 'Edit issue'}</h2></div><button className="close-button" aria-label="Close" onClick={() => setModal(null)}>×</button></div><form onSubmit={submit}><label className={`field-label ${fieldErrors.title ? 'has-error' : ''}`}>Title <span>*</span><input autoFocus required minLength="3" maxLength="120" value={form.title} aria-invalid={Boolean(fieldErrors.title)} aria-describedby={fieldErrors.title ? 'title-error' : undefined} onChange={(e) => updateField('title', e.target.value)} placeholder="e.g. Login page returns a 500 error" />{fieldErrors.title && <small className="field-error" id="title-error" role="alert">{fieldErrors.title}</small>}</label><label className={`field-label ${fieldErrors.description ? 'has-error' : ''}`}>Description<textarea maxLength="2000" rows="4" value={form.description} aria-invalid={Boolean(fieldErrors.description)} aria-describedby={fieldErrors.description ? 'description-error' : undefined} onChange={(e) => updateField('description', e.target.value)} placeholder="Add details to help your team understand the issue..." />{fieldErrors.description && <small className="field-error" id="description-error" role="alert">{fieldErrors.description}</small>}</label><div className="field-row"><label className={`field-label ${fieldErrors.status ? 'has-error' : ''}`}>Status<select value={form.status} aria-invalid={Boolean(fieldErrors.status)} onChange={(e) => updateField('status', e.target.value)}><option>Open</option><option>In Progress</option><option>Resolved</option></select>{fieldErrors.status && <small className="field-error" role="alert">{fieldErrors.status}</small>}</label><label className={`field-label ${fieldErrors.priority ? 'has-error' : ''}`}>Priority<select value={form.priority} aria-invalid={Boolean(fieldErrors.priority)} onChange={(e) => updateField('priority', e.target.value)}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select>{fieldErrors.priority && <small className="field-error" role="alert">{fieldErrors.priority}</small>}</label></div><div className="field-row"><label className={`field-label ${fieldErrors.labels ? 'has-error' : ''}`}>Labels<input value={form.labels} aria-invalid={Boolean(fieldErrors.labels)} onChange={(e) => updateField('labels', e.target.value)} placeholder="frontend, bug (comma separated)" />{fieldErrors.labels && <small className="field-error" role="alert">{fieldErrors.labels}</small>}</label><label className={`field-label ${fieldErrors.dueDate ? 'has-error' : ''}`}>Due date<input type="date" value={form.dueDate} aria-invalid={Boolean(fieldErrors.dueDate)} onChange={(e) => updateField('dueDate', e.target.value)} />{fieldErrors.dueDate && <small className="field-error" role="alert">{fieldErrors.dueDate}</small>}</label></div>{error && !Object.values(fieldErrors).some(Boolean) && <div className="inline-error" role="alert">{error}</div>}{Object.values(fieldErrors).some(Boolean) && <div className="inline-error" role="alert">Please fix the highlighted fields.</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? 'Saving…' : modal.mode === 'create' ? 'Create issue' : 'Save changes'}</button></div></form></section></div>}
  </div>;
}

export default App;
