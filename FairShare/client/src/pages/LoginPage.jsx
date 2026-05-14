import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SplitSquareVertical, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { loginUser, verifyEmail, resendOtp } from '../api/auth';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  // OTP Verification State
  const [showOtp, setShowOtp] = useState(false);
  const [otp, setOtp] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.password) return toast.error('All fields are required');
    setLoading(true);
    try {
      const res = await loginUser(form);
      login(res.data?.data);
      
      toast.success('Welcome back! 🎉');
      navigate('/');
    } catch (err) {
      if (err.response?.status === 403 && err.response?.data?.message?.includes("verify your email")) {
        // User is correct but unverified. Switch to OTP screen.
        setUnverifiedEmail(form.username.includes('@') ? form.username : form.username + " (Username)");
        
        // Auto-trigger a resend so they have a fresh code, but only if they used email
        if (form.username.includes('@')) {
            await handleResendOtp(form.username);
        } else {
            toast.error("Please login with your Email instead of Username to resend the code.");
        }
        setShowOtp(true);
      } else {
        toast.error(err.response?.data?.message || 'Invalid credentials');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otp || otp.length < 6) return toast.error('Please enter a valid 6-digit code');
    setLoading(true);
    try {
      const res = await verifyEmail({ email: unverifiedEmail, otp });
      login(res.data?.data);
      toast.success('Account verified! Welcome to FairShare 🎉');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async (emailToUse = unverifiedEmail) => {
    if (resendCooldown > 0) return;
    try {
        await resendOtp({ email: emailToUse });
        toast.success("A fresh verification code was sent!");
        setResendCooldown(30);
        const timer = setInterval(() => {
            setResendCooldown((prev) => {
                if (prev <= 1) clearInterval(timer);
                return prev - 1;
            });
        }, 1000);
    } catch (error) {
        toast.error(error.response?.data?.message || "Failed to resend code");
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
          <p className="auth-subtitle">Please enter the 6-digit code sent to your email.</p>
          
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
          
          <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button 
                type="button" 
                className="btn btn-secondary" 
                disabled={resendCooldown > 0 || !unverifiedEmail.includes('@')}
                onClick={() => handleResendOtp()}
            >
                {resendCooldown > 0 ? `Resend Code (${resendCooldown}s)` : 'Resend Code'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setShowOtp(false)}>
              Back to Login
            </button>
          </div>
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
        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-subtitle">Sign in to manage your shared expenses</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username or Email</label>
            <input
              className="form-input"
              name="username"
              placeholder="your_username"
              value={form.username}
              onChange={onChange}
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-input"
                name="password"
                type={showPw ? 'text' : 'password'}
                placeholder="••••••••"
                value={form.password}
                onChange={onChange}
                autoComplete="current-password"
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
            {loading ? <><div className="spinner" /> Signing in…</> : 'Sign In'}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account?{' '}
          <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}
