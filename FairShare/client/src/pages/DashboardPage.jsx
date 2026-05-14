import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, TrendingDown, Users, FolderOpen, Plus, ScanLine, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { showGroups } from '../api/groups';
import { getDashboardStats } from '../api/auth';
import CreateGroupModal from '../components/CreateGroupModal';
import ActivityFeed from '../components/ActivityFeed';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [stats, setStats] = useState({ totalOwedToYou: 0, youOweOthers: 0 });
  

  const loadGroups = () => {
    showGroups()
      .then((res) => setGroups(res.data?.data || []))
      .catch(() => setGroups([]))
      .finally(() => setLoadingGroups(false));
  };
  
  const loadStats = () => {
    getDashboardStats()
      .then((res) => setStats(res.data?.data || { totalOwedToYou: 0, youOweOthers: 0 }))
      .catch(console.error);
  };

  useEffect(() => { 
    loadGroups(); 
    loadStats();
  }, []);

  const greetTime = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1>{greetTime()}, {user?.name?.split(' ')[0]} 👋</h1>
          <p>Here's your expense overview at a glance</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-ghost" onClick={() => navigate('/groups')}>
            <ScanLine size={16} /> Scan Bill
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> New Group
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Owed to You</div>
          <div className="stat-value text-green">₹{(stats?.totalOwedToYou || 0).toFixed(2)}</div>
          <div className="stat-sub flex items-center gap-1"><TrendingUp size={12} style={{ color: 'var(--green)' }} /> across all groups</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">You Owe Others</div>
          <div className="stat-value text-red">₹{(stats?.youOweOthers || 0).toFixed(2)}</div>
          <div className="stat-sub flex items-center gap-1"><TrendingDown size={12} style={{ color: 'var(--red)' }} /> pending settlement</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Your Groups</div>
          <div className="stat-value text-accent">{groups.length}</div>
          <div className="stat-sub flex items-center gap-1"><FolderOpen size={12} style={{ color: 'var(--accent-light)' }} /> active groups</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Friends</div>
          <div className="stat-value">{user?.friends?.length || 0}</div>
          <div className="stat-sub flex items-center gap-1"><Users size={12} /> connected</div>
        </div>
      </div>

      {/* Main Content Layout: Groups + Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '24px', alignItems: 'flex-start' }}>
        
        {/* Left Column: Recent Groups */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h2 className="text-lg font-semibold">Recent Groups</h2>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/groups')}>
              View all <ArrowRight size={14} />
            </button>
          </div>

          {loadingGroups ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
              <div className="spinner spinner-lg" />
            </div>
          ) : groups.length === 0 ? (
            <div className="card" style={{ padding: '0' }}>
              <div className="empty-state">
                <FolderOpen size={48} />
                <h3>No groups yet</h3>
                <p>Create a group to start splitting expenses with friends</p>
                <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
                  <Plus size={14} /> Create Group
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
              {groups.slice(0, 6).map((group) => (
                <GroupCard key={group._id} group={group} onClick={() => navigate(`/groups/${group._id}`)} />
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Activity Feed */}
        <div style={{ position: 'sticky', top: '24px' }}>
          <ActivityFeed />
        </div>
        
      </div>

      {showCreate && <CreateGroupModal onClose={() => { setShowCreate(false); loadGroups(); }} />}
    </div>
  );
}

function GroupCard({ group, onClick }) {
  const initials = group?.name?.slice(0, 2)?.toUpperCase() || '?';
  return (
    <div className="group-card" onClick={onClick}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
        <div className="avatar avatar-md">{initials}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="font-semibold truncate">{group.name}</div>
          <div className="text-sm text-muted">{group.members?.length || 0} members</div>
        </div>
        <ArrowRight size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="text-xs text-muted">{group.expenses?.length || 0} expenses</span>
        <span className="badge badge-purple">Active</span>
      </div>
    </div>
  );
}
