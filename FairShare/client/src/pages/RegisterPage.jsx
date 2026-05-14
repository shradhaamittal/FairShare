import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SplitSquareVertical, Eye, EyeOff, Camera } from 'lucide-react';
import toast from 'react-hot-toast';
import { registerUser, verifyEmail } from '../api/auth';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef();
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '' });
  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // OTP state
  const [showOtp, setShowOtp] = useState(false);
  const [otp, setOtp] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatar(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { name, username, email, password } = form;
    if (!name || !username || !email || !password) return toast.error('All fields are required');
    if (password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('name', name);
      fd.append('username', username.toLowerCase());
      fd.append('email', email);
      fd.append('password', password);
      if (avatar) fd.append('profilePicture', avatar);

      const res = await registerUser(fd);
      setRegisteredEmail(res.data?.data?.email || email);
      toast.success(res.data?.message || 'Verification email sent! Please check your inbox.');
      setShowOtp(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp || otp.length < 6) return toast.error('Please enter a valid 6-digit code');
    setLoading(true);
    try {
      const res = await verifyEmail({ email: registeredEmail, otp });
      login(res.data?.data);
      toast.success('Account verified! Welcome to FairShare 🎉');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  if (showOtp) {
    return (
      <div className="auth-bg">
        <div className="auth-card animate-fade-in" style={{ textAlign: 'center' }}>
          <div className="auth-logo" style={{ justifyContent: 'center' }}>
            <div className="auth-logo-icon">
              <SplitSquareVertical size={22} color="#fff" />
            </div>
            <span>FairShare</span>
          </div>
          <h1 className="auth-title">Verify your email</h1>
          <p className="auth-subtitle">We sent a 6-digit code to <strong>{registeredEmail}</strong></p>
          
          <form className="auth-form" onSubmit={handleVerifyOtp} style={{ marginTop: '30px' }}>
            <div className="form-group">
              <input 
                className="form-input" 
                placeholder="Enter 6-digit OTP" 
                value={otp} 
                onChange={(e) => setOtp(e.target.value)}
                style={{ textAlign: 'center', fontSize: '1.2rem', letterSpacing: '4px', fontWeight: 'bold' }}
                maxLength={6}
              />
            </div>
            <button className="btn btn-primary btn-lg w-full" type="submit" disabled={loading || otp.length !== 6}>
              {loading ? <><div className="spinner" /> Verifying…</> : 'Verify & Login'}
            </button>
          </form>
          <button type="button" className="btn btn-ghost" style={{ marginTop: '20px' }} onClick={() => setShowOtp(false)}>
            Back to Registration
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-bg">
      <div className="auth-card animate-fade-in">
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <SplitSquareVertical size={22} color="#fff" />
          </div>
          <span>FairShare</span>
        </div>
        <span style={{ color: 'red', fontSize: '12px' }}>For the development purpose the OTP is bypassed! Ask admin for the otp</span>

        <h1 className="auth-title">Create account</h1>
        <p className="auth-subtitle">Start splitting bills the smart way</p>

        {/* Avatar picker */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
          <div style={{ position: 'relative', cursor: 'pointer' }} onClick={() => fileRef.current.click()}>
            {avatarPreview
              ? <img src={avatarPreview} alt="avatar" className="avatar avatar-xl" />
              : (
                <div className="avatar avatar-xl" style={{ background: 'var(--bg-card)', border: '2px dashed var(--border)' }}>
                  <Camera size={24} color="var(--text-muted)" />
                </div>
              )
            }
            <div style={{ position: 'absolute', bottom: 0, right: 0, width: '24px', height: '24px', background: 'var(--accent)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.4)' }}>
              <Camera size={12} color="#fff" />
            </div>
            <input ref={fileRef} type="file" accept="image/*" onChange={onFileChange} style={{ display: 'none' }} />
          </div>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" name="name" placeholder="Harsh Vardhan" value={form.name} onChange={onChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input className="form-input" name="username" placeholder="harsh79" value={form.username} onChange={onChange} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" name="email" type="email" placeholder="harsh@example.com" value={form.email} onChange={onChange} />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-input"
                name="password"
                type={showPw ? 'text' : 'password'}
                placeholder="Min. 6 characters"
                value={form.password}
                onChange={onChange}
                style={{ paddingRight: '42px' }}
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', color: 'var(--text-muted)' }}
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button className="btn btn-primary btn-lg w-full" type="submit" disabled={loading} style={{ marginTop: '8px' }}>
            {loading ? <><div className="spinner" /> Creating account…</> : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account?{' '}
          <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
