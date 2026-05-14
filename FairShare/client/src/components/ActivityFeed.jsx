import { useState, useEffect } from 'react';
import { Activity as ActivityIcon } from 'lucide-react';
import api from '../api/axios';

export default function ActivityFeed() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeed = async () => {
      try {
        const res = await api.get('/activities/feed');
        setActivities(res.data?.data || []);
      } catch (err) {
        console.error("Failed to fetch activity feed", err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeed();
  }, []);

  if (loading) {
    return (
      <div className="card" style={{ padding: '24px', textAlign: 'center' }}>
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
      <div style={{ padding: '20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <ActivityIcon size={18} className="text-accent-light" />
        <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Recent Activity</h3>
      </div>
      
      {activities.length === 0 ? (
        <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <p>No recent activity in your groups.</p>
        </div>
      ) : (
        <div style={{ padding: '0', maxHeight: '400px', overflowY: 'auto' }}>
          {activities.map((act) => {
            const actor = act.actor;
            return (
              <div 
                key={act._id} 
                style={{ 
                  padding: '16px 20px', 
                  borderBottom: '1px solid var(--border)', 
                  display: 'flex', 
                  gap: '14px',
                  alignItems: 'flex-start'
                }}
              >
                {actor?.profilePicture ? (
                  <img src={actor.profilePicture} alt={actor.name} className="avatar avatar-sm" style={{ flexShrink: 0 }} />
                ) : (
                  <div className="avatar avatar-sm" style={{ flexShrink: 0 }}>
                    {actor?.name?.[0]?.toUpperCase() || actor?.username?.[0]?.toUpperCase() || '?'}
                  </div>
                )}
                
                <div style={{ flex: 1 }}>
                  <p style={{ margin: '0 0 4px', fontSize: '0.9rem', lineHeight: '1.4' }}>
                    <strong style={{ color: 'var(--text)' }}>{actor?.name || actor?.username}</strong>{' '}
                    <span style={{ color: 'var(--text-secondary)' }}>{act.action}</span>{' '}
                    <strong style={{ color: 'var(--text)' }}>{act.targetName}</strong>
                  </p>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {new Date(act.createdAt).toLocaleDateString('en-US', { 
                      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' 
                    })}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
