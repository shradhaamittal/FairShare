import { useRef, useState } from 'react';
import { Camera, Mail, User, AtSign, Edit3, Save, X, Shield, Phone, Link2, Unlink } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { updateProfile, linkWhatsApp, unlinkWhatsApp } from '../api/auth';

export default function ProfilePage() {
  const { user, login } = useAuth();
  const fileRef = useRef();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [whatsappSaving, setWhatsappSaving] = useState(false);
  const [newPhoneNumber, setNewPhoneNumber] = useState('');

  const handleLinkWhatsApp = async () => {
    if (!newPhoneNumber) return toast.error("Please enter a phone number");
    setWhatsappSaving(true);
    try {
      const res = await linkWhatsApp(newPhoneNumber);
      login({ ...user, phoneNumber: res.data.data.phoneNumber, whatsappLinked: res.data.data.whatsappLinked });
      toast.success(res.data.message);
      setEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to link WhatsApp');
    } finally {
      setWhatsappSaving(false);
    }
  };

  const handleUnlinkWhatsApp = async () => {
    if(!confirm("Are you sure you want to unlink your WhatsApp number? You will no longer be able to log expenses via chat.")) return;
    
    setWhatsappSaving(true);
    try {
      const res = await unlinkWhatsApp();
      login({ ...user, phoneNumber: undefined, whatsappLinked: false });
      setNewPhoneNumber('');
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to unlink WhatsApp');
    } finally {
      setWhatsappSaving(false);
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('email', form.email);
      
      const file = fileRef.current?.files?.[0];
      if (file) {
        fd.append('profilePicture', file);
      }

      const res = await updateProfile(fd);
      // Update global context with the freshly updated DB user
      login(res.data.data); 
      toast.success('Profile updated!');
      setEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const avatarSrc = avatarPreview || user?.profilePicture;
  const initials = user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  return (
    <div className="animate-fade-in" style={{ maxWidth: '640px' }}>
      <div className="page-header">
        <h1>Profile</h1>
        <p>Manage your personal information</p>
      </div>

      {/* Avatar + name hero */}
      <div className="card card-lg" style={{ padding: '36px', textAlign: 'center', marginBottom: '20px', position: 'relative', overflow: 'visible' }}>
        {/* Edit toggle */}
        <div style={{ position: 'absolute', top: '20px', right: '20px' }}>
          {editing ? (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn-icon" onClick={() => setEditing(false)} title="Cancel"><X size={15} /></button>
              <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
                {saving ? <div className="spinner" style={{ width: '14px', height: '14px' }} /> : <><Save size={13} /> Save</>}
              </button>
            </div>
          ) : (
            <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>
              <Edit3 size={13} /> Edit
            </button>
          )}
        </div>

        {/* Avatar */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            {avatarSrc
              ? <img src={avatarSrc} alt="Avatar" className="avatar avatar-xl" />
              : (
                <div className="avatar avatar-xl" style={{ fontSize: '2rem' }}>{initials}</div>
              )}
            {editing && (
              <button
                type="button"
                onClick={() => fileRef.current.click()}
                style={{ position: 'absolute', bottom: 0, right: 0, width: '28px', height: '28px', background: 'var(--accent)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.4)' }}
              >
                <Camera size={13} color="#fff" />
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatarChange} style={{ display: 'none' }} />
          </div>
        </div>

        {editing ? (
          <input
            className="form-input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            style={{ textAlign: 'center', fontSize: '1.2rem', fontWeight: 700, maxWidth: '280px', margin: '0 auto 8px' }}
          />
        ) : (
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '4px' }}>{user?.name}</h2>
        )}

        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>@{user?.username}</div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--border)' }}>
          <div style={{ textAlign: 'center' }}>
            <div className="font-bold text-xl">{user?.groups?.length || 0}</div>
            <div className="text-xs text-muted">Groups</div>
          </div>
          <div className="divider-v" style={{ height: '36px' }} />
          <div style={{ textAlign: 'center' }}>
            <div className="font-bold text-xl">{user?.friends?.length || 0}</div>
            <div className="text-xs text-muted">Friends</div>
          </div>
        </div>
      </div>

      {/* Details */}
      <div className="card card-lg" style={{ padding: '24px' }}>
        <h3 className="font-semibold" style={{ marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Shield size={16} style={{ color: 'var(--accent-light)' }} /> Account Details
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <InfoRow icon={<User size={15} />} label="Full Name">
            {editing
              ? <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ maxWidth: '280px' }} />
              : <span className="font-medium">{user?.name}</span>}
          </InfoRow>

          <div className="divider" />

          <InfoRow icon={<AtSign size={15} />} label="Username">
            <span className="font-medium">@{user?.username}</span>
            <span className="badge badge-yellow" style={{ marginLeft: '8px', fontSize: '0.68rem' }}>Cannot change</span>
          </InfoRow>

          <div className="divider" />

          <InfoRow icon={<Mail size={15} />} label="Email">
            {editing
              ? <input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ maxWidth: '280px' }} />
              : <span className="font-medium">{user?.email}</span>}
          </InfoRow>

          <div className="divider" />

          <InfoRow icon={<Phone size={15} />} label="WhatsApp Number">
            {editing && !user?.whatsappLinked ? (
               <div style={{ display: 'flex', gap: '8px', maxWidth: '280px' }}>
                  <input className="form-input" type="tel" placeholder="+91XXXXXXXXXX" value={newPhoneNumber} onChange={(e) => setNewPhoneNumber(e.target.value)} />
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleLinkWhatsApp} disabled={whatsappSaving}>
                    {whatsappSaving ? <div className="spinner" style={{width: '12px', height: '12px'}} /> : <><Link2 size={13}/> Link</>}
                  </button>
               </div>
            ) : (
               <span className="font-medium">
                 {user?.whatsappLinked ? (
                     <div style={{ display: 'flex', alignItems: 'center', gap: '8px'}}>
                       <span>{user.phoneNumber}</span>
                       <span className="badge badge-green" style={{ fontSize: '0.68rem' }}>Linked</span>
                       {editing && (
                          <button type="button" className="btn btn-ghost btn-sm" onClick={handleUnlinkWhatsApp} disabled={whatsappSaving} style={{ color: 'var(--danger)' }}>
                             {whatsappSaving ? <div className="spinner" style={{width: '12px', height: '12px'}} /> : <><Unlink size={13}/> Unlink</>}
                          </button>
                       )}
                     </div>
                 ) : (
                     <span className="text-muted italic">Not linked</span>
                 )}
               </span>
            )}
            {!editing && !user?.whatsappLinked && (
              <span className="badge badge-indigo" style={{ marginLeft: '8px', fontSize: '0.68rem', cursor: 'pointer' }} onClick={() => setEditing(true)}>Link now</span>
            )}
          </InfoRow>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon, label, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
      <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'var(--bg-card)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-light)', flexShrink: 0 }}>
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <div className="text-xs text-muted" style={{ marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>{label}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>{children}</div>
      </div>
    </div>
  );
}
