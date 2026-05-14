import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, FolderOpen, User, LogOut, SplitSquareVertical, BarChart2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { logoutUser } from '../api/auth';
import toast from 'react-hot-toast';
import NotificationDropdown from './NotificationDropdown';

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/groups', icon: FolderOpen, label: 'Groups' },
  { to: '/friends', icon: Users, label: 'Friends' },
  { to: '/stats', icon: BarChart2, label: 'Statistics' },
  { to: '/profile', icon: User, label: 'Profile' },
];

function AvatarIcon({ user, size = 'md' }) {
  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';
  return user?.profilePicture
    ? <img src={user.profilePicture} alt={user.name} className={`avatar avatar-${size}`} />
    : <div className={`avatar avatar-${size}`}>{initials}</div>;
}

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (_) { /* ignore */ }
    logout();
    navigate('/login');
    toast.success('Logged out successfully');
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="sidebar-logo-icon">
            <SplitSquareVertical size={18} color="#fff" />
          </div>
          <span>FairShare</span>
        </div>
        <NotificationDropdown />
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Menu</div>
        {NAV.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div className="sidebar-user">
        <AvatarIcon user={user} size="sm" />
        <div className="sidebar-user-info">
          <div className="name truncate">{user?.name || 'User'}</div>
          <div className="username truncate">@{user?.username || ''}</div>
        </div>
        <button className="btn-icon" onClick={handleLogout} title="Logout">
          <LogOut size={15} />
        </button>
      </div>
    </aside>
  );
}

export { AvatarIcon };
