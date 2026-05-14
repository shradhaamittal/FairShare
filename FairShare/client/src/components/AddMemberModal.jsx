import { useState, useEffect } from 'react';
import { X, UserPlus, Search, UserX } from 'lucide-react';
import toast from 'react-hot-toast';
import { addMemberToGroup } from '../api/groups';
import { getFriends } from '../api/auth';

export default function AddMemberModal({ groupId, currentMembers, onClose }) {
  const [query, setQuery] = useState('');
  const [addingId, setAddingId] = useState(null);
  const [friends, setFriends] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(true);

  useEffect(() => {
    getFriends()
      .then(res => setFriends(res.data?.data || []))
      .catch(() => toast.error("Could not load friends"))
      .finally(() => setLoadingFriends(false));
  }, []);

  // Filter friends who match the search AND are not already members of the group
  const memberIds = currentMembers.map(m => m._id || m);
  const addableFriends = friends.filter(friend => 
    !memberIds.includes(friend._id) && 
    (friend.username?.toLowerCase().includes(query.toLowerCase()) || friend.name?.toLowerCase().includes(query.toLowerCase()))
  );

  const handleAdd = async (friend) => {
    setAddingId(friend._id);
    try {
      await addMemberToGroup({ groupId, memberId: friend._id });
      toast.success(`${friend.name || friend.username} added to the group! 🎉`);
      onClose(); // Parent component should refresh the data
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add member');
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal animate-slide-up" style={{ maxWidth: '400px' }}>
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <UserPlus size={18} style={{ color: 'var(--accent-light)' }} /> Add Member
          </h2>
          <button className="btn-icon" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="modal-body" style={{ minHeight: '300px' }}>
          <div className="search-wrapper" style={{ position: 'relative', marginBottom: '16px' }}>
            <Search size={16} />
            <input
              className="form-input search-input"
              placeholder="Search friends…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '320px', overflowY: 'auto', paddingRight: '4px' }}>
            {loadingFriends ? (
              <div style={{ padding: '30px', textAlign: 'center' }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
            ) : addableFriends.length === 0 ? (
              <div className="empty-state" style={{ padding: '30px 0' }}>
                <UserX size={32} style={{ color: 'var(--text-muted)' }} />
                <h4 style={{ fontSize: '0.9rem', marginTop: '10px' }}>No friends found</h4>
                <p style={{ fontSize: '0.8rem' }}>Everyone available is either already in the group or hasn't matched your search.</p>
              </div>
            ) : (
              addableFriends.map(friend => {
                const name = friend.name || friend.username;
                return (
                  <div key={friend._id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px', background: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    {friend.profilePicture 
                      ? <img src={friend.profilePicture} alt={name} className="avatar avatar-sm" />
                      : <div className="avatar avatar-sm">{name?.[0]?.toUpperCase() || '?'}</div>}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="font-semibold text-sm truncate">{name}</div>
                      <div className="text-xs text-muted">@{friend.username}</div>
                    </div>
                    <button 
                      className="btn btn-primary btn-sm" 
                      onClick={() => handleAdd(friend)}
                      disabled={addingId === friend._id}
                    >
                      {addingId === friend._id
                        ? <div className="spinner" style={{ width: '12px', height: '12px' }} />
                        : 'Add'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
