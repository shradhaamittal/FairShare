import { useState, useRef } from 'react';
import { X, Search, Plus, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { createGroup } from '../api/groups';
import { searchUsers } from '../api/auth';
import { useAuth } from '../context/AuthContext';

export default function CreateGroupModal({ onClose }) {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: '', description: '' });
  const [members, setMembers] = useState([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(false);
  const searchTimer = useRef(null);

  const handleSearch = (val) => {
    setQuery(val);
    clearTimeout(searchTimer.current);
    if (!val.trim()) { setResults([]); return; }
    setSearching(true);
    searchTimer.current = setTimeout(async () => {
      try {
        const res = await searchUsers(val);
        const found = (res.data?.data || []).filter(
          (u) => u.username !== user?.username && !members.find((m) => m.username === u.username)
        );
        setResults(found);
      } catch { setResults([]); }
      finally { setSearching(false); }
    }, 350);
  };

  const addMember = (m) => {
    setMembers((prev) => [...prev, m]);
    setResults([]);
    setQuery('');
  };

  const removeMember = (username) => setMembers((prev) => prev.filter((m) => m.username !== username));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Group name is required');
    setLoading(true);
    try {
      await createGroup({
        groupName: form.name,
        description: form.description,
        members: [user?.username, ...members.map((m) => m.username)],
      });
      toast.success('Group created! 🎉');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create group');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal animate-slide-up">
        <div className="modal-header">
          <h2>Create Group</h2>
          <button className="btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Group Name *</label>
              <input
                className="form-input"
                placeholder="Trip to Goa, Apartment Rent…"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <input
                className="form-input"
                placeholder="What's this group for?"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Add Members</label>
              <div className="search-wrapper">
                <Search size={15} />
                <input
                  className="form-input search-input"
                  placeholder="Search by username…"
                  value={query}
                  onChange={(e) => handleSearch(e.target.value)}
                  autoComplete="off"
                />
                {(results.length > 0 || searching) && (
                  <div className="search-results">
                    {searching && <div style={{ padding: '12px 14px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Searching…</div>}
                    {results.map((r) => (
                      <div key={r.username} className="search-result-item" onClick={() => addMember(r)}>
                        <div className="avatar avatar-sm">{r?.username?.[0]?.toUpperCase() || '?'}</div>
                        <span>{r.username}</span>
                        <UserPlus size={14} style={{ marginLeft: 'auto', color: 'var(--accent-light)' }} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {members.length > 0 && (
              <div>
                <div className="form-label" style={{ marginBottom: '8px' }}>Members ({members.length + 1})</div>
                <div className="member-chips">
                  <div className="member-chip">
                    <div className="avatar avatar-sm">{user?.username?.[0]?.toUpperCase()}</div>
                    {user?.username} <span className="text-xs text-muted">(you)</span>
                  </div>
                  {members.map((m) => (
                    <div key={m.username} className="member-chip">
                      <div className="avatar avatar-sm">{m?.username?.[0]?.toUpperCase() || '?'}</div>
                      {m.username}
                      <button type="button" onClick={() => removeMember(m.username)}><X size={12} /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><div className="spinner" /> Creating…</> : <><Plus size={14} /> Create Group</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
