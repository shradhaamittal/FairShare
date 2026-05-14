import { useState, useRef, useEffect } from 'react';
import { Search, UserPlus, Users, Check, UserX, Mail, CheckCircle, XCircle, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { searchUsers, sendFriendRequest, getFriends, getPendingRequests, respondToRequest, inviteUnregistered } from '../api/auth';
import { useAuth } from '../context/AuthContext';

export default function FriendsPage() {
  const { user } = useAuth();
  const [friends, setFriends] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [addingId, setAddingId] = useState(null);
  const [actingId, setActingId] = useState(null); 
  const [invitingEmail, setInvitingEmail] = useState(false);
  const [invitedEmails, setInvitedEmails] = useState([]);
  const searchTimer = useRef(null);

  const loadData = () => {
    getFriends()
      .then((res) => setFriends(res.data?.data || []))
      .catch(() => setFriends([]));
    
    getPendingRequests()
      .then((res) => setPendingRequests(res.data?.data || []))
      .catch(() => setPendingRequests([]));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSearch = (val) => {
    setQuery(val);
    clearTimeout(searchTimer.current);
    if (!val.trim()) { setResults([]); return; }
    setSearching(true);
    searchTimer.current = setTimeout(async () => {
      try {
        const res = await searchUsers(val);
        const found = (res.data?.data || []).filter((u) => u.username !== user?.username);
        setResults(found);
      } catch { setResults([]); }
      finally { setSearching(false); }
    }, 350);
  };

  const handleSendRequest = async (friendUsername, friendId) => {
    setAddingId(friendId);
    try {
      await sendFriendRequest(friendId);
      toast.success(`Friend request sent to ${friendUsername}! ✉️`);
      // Update local visually to prevent spam clicks
      setResults((prev) => prev.map(r => r._id === friendId ? { ...r, requested: true } : r));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send request');
    } finally {
      setAddingId(null);
    }
  };

  const handleResponse = async (requestId, action) => {
    setActingId(requestId);
    try {
      await respondToRequest(requestId, action);
      toast.success(`Request ${action}ed!`);
      loadData(); // Refresh both friends and pending lists
    } catch (err) {
      toast.error(err.response?.data?.message || `Could not ${action} request`);
    } finally {
      setActingId(null);
    }
  };

  const handleInviteUnregistered = async (email) => {
    setInvitingEmail(true);
    try {
      await inviteUnregistered(email);
      toast.success(`Invitation email sent to ${email}! 🚀`);
      setInvitedEmails(prev => [...prev, email]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send invitation');
    } finally {
      setInvitingEmail(false);
    }
  };

  const isEmail = (str) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str);

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1>Friends</h1>
        <p>Search and add friends to split expenses with</p>
      </div>

      {/* Search */}
      <div style={{ marginBottom: '28px', maxWidth: '480px' }}>
        <div className="search-wrapper" style={{ position: 'relative' }}>
          <Search size={16} />
          <input
            className="form-input search-input"
            placeholder="Search by username or email…"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            autoComplete="off"
          />
          {(results.length > 0 || searching) && (
            <div className="search-results">
              {searching && (
                <div style={{ padding: '12px 14px', color: 'var(--text-muted)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div className="spinner" style={{ width: '14px', height: '14px' }} /> Searching…
                </div>
              )}
              {results.map((r) => (
                <div key={r.username} className="search-result-item" style={{ justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className="avatar avatar-sm">{r?.username?.[0]?.toUpperCase() || '?'}</div>
                    <span>{r.username}</span>
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleSendRequest(r.username, r._id)}
                    disabled={addingId === r._id || r.requested || friends.some(f => f._id === r._id)}
                  >
                    {addingId === r._id
                      ? <div className="spinner" style={{ width: '12px', height: '12px' }} />
                      : friends.some(f => f._id === r._id) 
                        ? <><Check size={13} /> Friends</>
                        : r.requested
                          ? <><Check size={13} /> Sent</>
                          : <><Mail size={13} /> Invite</>}
                  </button>
                </div>
              ))}
              {!searching && results.length === 0 && query && (
                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', textAlign: 'center' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <UserX size={16} /> No users found for "{query}"
                  </div>
                  {isEmail(query) && (
                    <div style={{ marginTop: '4px', padding: '12px', background: 'var(--bg-lighter)', borderRadius: '8px', border: '1px dashed var(--border)', width: '100%' }}>
                      <p style={{ fontSize: '0.85rem', marginBottom: '8px' }}>They aren't on FairShare yet. Send them an invite!</p>
                      <button 
                        className="btn btn-primary btn-sm" 
                        style={{ width: '100%', justifyContent: 'center' }}
                        onClick={() => handleInviteUnregistered(query)}
                        disabled={invitingEmail || invitedEmails.includes(query)}
                      >
                        {invitingEmail 
                          ? <div className="spinner" style={{ width: '14px', height: '14px' }} /> 
                          : invitedEmails.includes(query) 
                            ? <><Check size={14} /> Invite Sent</>
                            : <><Send size={14} /> Send Email Invite</>}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <div style={{ marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <h2 className="text-lg font-semibold text-accent-light">Pending Requests</h2>
            <span className="badge badge-accent">{pendingRequests.length}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '560px' }}>
            {pendingRequests.map((req) => {
              const sender = req.sender;
              const name = sender.name || sender.username;
              return (
                <div key={req._id} className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '14px', borderLeft: '4px solid var(--accent)' }}>
                  {sender.profilePicture
                    ? <img src={sender.profilePicture} alt={name} className="avatar avatar-md" />
                    : <div className="avatar avatar-md">{name?.[0]?.toUpperCase() || '?'}</div>}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="font-semibold truncate">{name} <span style={{fontWeight: 400, color: 'var(--text-muted)'}}>wants to be friends</span></div>
                    <div className="text-sm text-muted">@{sender.username}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      className="btn btn-success btn-sm" 
                      onClick={() => handleResponse(req._id, 'accept')}
                      disabled={actingId === req._id}
                    >
                      {actingId === req._id ? <div className="spinner" style={{ width:'12px', height:'12px' }}/> : <CheckCircle size={14} />} Accept
                    </button>
                    <button 
                      className="btn btn-ghost btn-sm" 
                      onClick={() => handleResponse(req._id, 'reject')}
                      disabled={actingId === req._id}
                    >
                      <XCircle size={14} style={{ color: 'var(--red)' }} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Friends list */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <h2 className="text-lg font-semibold">My Friends</h2>
          <span className="badge badge-purple">{friends.length}</span>
        </div>

        {friends.length === 0 ? (
          <div className="card" style={{ maxWidth: '480px' }}>
            <div className="empty-state">
              <Users size={48} />
              <h3>No friends yet</h3>
              <p>Search for friends by username to start splitting expenses together</p>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '560px' }}>
            {friends.map((f) => {
              const name = f.name || f.username || f;
              const username = f.username || f;
              return (
                <div key={f._id || f} className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                  {f.profilePicture
                    ? <img src={f.profilePicture} alt={name} className="avatar avatar-md" />
                    : <div className="avatar avatar-md">{name?.[0]?.toUpperCase() || '?'}</div>}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="font-semibold truncate">{name}</div>
                    <div className="text-sm text-muted">@{username}</div>
                  </div>
                  <span className="badge badge-green" style={{ gap: '4px', display: 'flex', alignItems: 'center' }}>
                    <Check size={10} /> Friends
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
