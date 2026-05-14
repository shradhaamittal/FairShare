import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderOpen, ArrowRight, Users } from 'lucide-react';
import { showGroups } from '../api/groups';
import CreateGroupModal from '../components/CreateGroupModal';

export default function GroupsPage() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const loadGroups = () => {
    showGroups()
      .then((res) => setGroups(res.data?.data || []))
      .catch(() => setGroups([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadGroups(); }, []);

  return (
    <div className="animate-fade-in">
      <div className="page-header flex justify-between items-center">
        <div>
          <h1>Groups</h1>
          <p>Manage your expense groups with friends and family</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} /> New Group
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
          <div className="spinner spinner-lg" />
        </div>
      ) : groups.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <FolderOpen size={56} />
            <h3>No groups yet</h3>
            <p>Create a group and invite friends to start tracking shared expenses</p>
            <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
              <Plus size={14} /> Create your first group
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
          {groups.map((g) => (
            <div key={g._id} className="group-card" onClick={() => navigate(`/groups/${g._id}`)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '14px' }}>
                <div className="avatar avatar-lg">{g?.name?.slice(0, 2)?.toUpperCase() || '?'}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="font-semibold" style={{ fontSize: '1rem', marginBottom: '2px' }}>{g.name}</div>
                  <div className="text-sm text-muted truncate">{g.description || 'No description'}</div>
                  
                </div>
                <ArrowRight size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              </div>

              <div className="divider" style={{ marginBottom: '12px' }} />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} className="text-sm text-muted">
                  <Users size={14} /> {g.members?.length || 0} members
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span className="text-sm text-muted">{g.expenses?.length || 0} expenses</span>
                  <span className="badge badge-purple">Active</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && <CreateGroupModal onClose={() => { setShowCreate(false); loadGroups(); }} />}
    </div>
  );
}
