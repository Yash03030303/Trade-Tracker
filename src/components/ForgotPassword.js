// src/components/ForgotPassword.js
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { sendPasswordReset } from '../services/authService';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email) {
      setError('Please enter your email address');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordReset(email);
      setSuccess(true);
    } catch (err) {
      switch (err.code) {
        case 'auth/user-not-found':
          setError('No account found with this email address');
          break;
        case 'auth/invalid-email':
          setError('Invalid email address');
          break;
        case 'auth/too-many-requests':
          setError('Too many attempts. Please try again later');
          break;
        default:
          setError('Failed to send reset email. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={authPageStyle}>
      <div style={blobStyle1} />
      <div style={blobStyle2} />

      <div style={authContainerStyle}>
        {/* Logo */}
        <div style={logoWrapStyle}>
          <div style={logoIconStyle}>📈</div>
          <div>
            <h1 style={logoTitleStyle}>Trading Tracker</h1>
            <p style={logoSubStyle}>Professional trade management</p>
          </div>
        </div>

        {/* Card */}
        <div style={cardStyle}>
          <div style={cardHeaderStyle}>
            <div style={iconCircleStyle}>🔑</div>
            <h2 style={cardTitleStyle}>Reset Password</h2>
            <p style={cardSubStyle}>
              Enter your email and we'll send you a link to reset your password
            </p>
          </div>

          {/* Error */}
          {error && (
            <div style={errorBoxStyle}>
              <span>⚠️</span> {error}
            </div>
          )}

          {/* Success state */}
          {success ? (
            <div>
              <div style={successBoxStyle}>
                <span style={{ fontSize: '1.5rem' }}>📬</span>
                <div>
                  <p style={successTitleStyle}>Check your inbox</p>
                  <p style={successSubStyle}>
                    A reset link has been sent to <strong>{email}</strong>.
                    Check your spam folder if you don't see it.
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setSuccess(false); setEmail(''); }}
                style={ghostBtnStyle}
              >
                Send again with a different email
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div style={fieldGroupStyle}>
                <label style={labelStyle}>Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  required
                  style={inputStyle}
                  onFocus={e => { e.target.style.borderColor = '#8EB69B'; e.target.style.boxShadow = '0 0 0 3px rgba(142,182,155,0.25)'; }}
                  onBlur={e => { e.target.style.borderColor = 'rgba(142,182,155,0.2)'; e.target.style.boxShadow = 'none'; }}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{ ...submitBtnStyle, opacity: loading ? 0.7 : 1 }}
                onMouseEnter={e => { if (!loading) { e.target.style.transform = 'translateY(-2px)'; e.target.style.boxShadow = '0 8px 25px rgba(142,182,155,0.4)'; }}}
                onMouseLeave={e => { e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 4px 15px rgba(142,182,155,0.3)'; }}
              >
                {loading ? (
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                    <span style={spinnerStyle} /> Sending...
                  </span>
                ) : 'Send Reset Link →'}
              </button>
            </form>
          )}

          <div style={dividerStyle}>
            <Link to="/login" style={linkStyle}>← Back to Sign In</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─── Styles (green theme, matches Login.js) ─── */
const authPageStyle = {
  minHeight: '100vh',
  background: 'linear-gradient(135deg, #051F20 0%, #0B2B26 50%, #051F20 100%)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: '40px 16px', position: 'relative', overflow: 'hidden',
};

const blobStyle1 = {
  position: 'absolute', top: '-20%', right: '-10%',
  width: '500px', height: '500px', borderRadius: '50%',
  background: 'radial-gradient(circle, rgba(142,182,155,0.15) 0%, transparent 70%)',
  pointerEvents: 'none',
};

const blobStyle2 = {
  position: 'absolute', bottom: '-20%', left: '-10%',
  width: '400px', height: '400px', borderRadius: '50%',
  background: 'radial-gradient(circle, rgba(35,83,71,0.25) 0%, transparent 70%)',
  pointerEvents: 'none',
};

const authContainerStyle = {
  width: '100%', maxWidth: '420px', position: 'relative', zIndex: 1,
};

const logoWrapStyle = {
  display: 'flex', alignItems: 'center', gap: '14px',
  justifyContent: 'center', marginBottom: '32px',
};

const logoIconStyle = {
  width: '52px', height: '52px', borderRadius: '16px',
  background: 'linear-gradient(135deg, #235347, #8EB69B)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  fontSize: '1.6rem', boxShadow: '0 0 25px rgba(142,182,155,0.4)', flexShrink: 0,
};

const logoTitleStyle = {
  margin: 0, fontSize: '1.3rem', fontWeight: '800',
  color: '#f1f5f9', fontFamily: 'Inter, sans-serif', letterSpacing: '-0.3px',
};

const logoSubStyle = {
  margin: 0, fontSize: '0.78rem', color: '#64748b', fontFamily: 'Inter, sans-serif',
};

const cardStyle = {
  background: 'rgba(11, 43, 38, 0.85)',
  backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
  border: '1px solid rgba(142, 182, 155, 0.15)',
  borderRadius: '20px', padding: '36px 32px',
  boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
};

const cardHeaderStyle = { marginBottom: '28px', textAlign: 'center' };

const iconCircleStyle = {
  width: '56px', height: '56px', borderRadius: '16px',
  background: 'rgba(142,182,155,0.1)',
  border: '1px solid rgba(142,182,155,0.2)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  fontSize: '1.5rem', margin: '0 auto 16px',
};

const cardTitleStyle = {
  fontSize: '1.5rem', fontWeight: '800', color: '#f1f5f9',
  margin: '0 0 8px', fontFamily: 'Inter, sans-serif',
};

const cardSubStyle = {
  color: '#64748b', fontSize: '0.88rem', margin: 0,
  fontFamily: 'Inter, sans-serif', lineHeight: '1.5',
};

const errorBoxStyle = {
  background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
  borderRadius: '10px', color: '#fca5a5', padding: '10px 14px',
  fontSize: '0.85rem', marginBottom: '20px',
  display: 'flex', alignItems: 'center', gap: '8px',
  fontFamily: 'Inter, sans-serif',
};

const successBoxStyle = {
  background: 'rgba(142,182,155,0.1)', border: '1px solid rgba(142,182,155,0.3)',
  borderRadius: '12px', padding: '16px',
  display: 'flex', alignItems: 'flex-start', gap: '14px',
  marginBottom: '20px',
};

const successTitleStyle = {
  margin: '0 0 4px', fontWeight: '700', color: '#DAF1DE',
  fontFamily: 'Inter, sans-serif', fontSize: '0.95rem',
};

const successSubStyle = {
  margin: 0, color: '#94a3b8', fontSize: '0.84rem',
  fontFamily: 'Inter, sans-serif', lineHeight: '1.5',
};

const ghostBtnStyle = {
  width: '100%', padding: '11px',
  background: 'transparent',
  border: '1px solid rgba(142,182,155,0.3)',
  borderRadius: '12px', color: '#8EB69B',
  fontSize: '0.88rem', fontWeight: '600',
  cursor: 'pointer', fontFamily: 'Inter, sans-serif',
  transition: 'border-color 0.2s, background 0.2s',
};

const fieldGroupStyle = { marginBottom: '18px' };

const labelStyle = {
  display: 'block', fontWeight: '600', fontSize: '0.8rem',
  color: '#94a3b8', marginBottom: '8px', fontFamily: 'Inter, sans-serif',
  textTransform: 'uppercase', letterSpacing: '0.5px',
};

const inputStyle = {
  width: '100%', padding: '12px 16px',
  background: 'rgba(5, 31, 32, 0.8)',
  border: '1px solid rgba(142, 182, 155, 0.2)',
  borderRadius: '10px', color: '#DAF1DE',
  fontSize: '0.9rem', fontFamily: 'Inter, sans-serif',
  outline: 'none', transition: 'border-color 0.2s, box-shadow 0.2s',
};

const submitBtnStyle = {
  width: '100%', padding: '13px',
  background: 'linear-gradient(135deg, #235347, #8EB69B)',
  border: 'none', borderRadius: '12px',
  color: '#DAF1DE', fontSize: '0.95rem', fontWeight: '700',
  cursor: 'pointer', fontFamily: 'Inter, sans-serif',
  transition: 'transform 0.2s, box-shadow 0.2s',
  boxShadow: '0 4px 15px rgba(142, 182, 155, 0.3)',
  letterSpacing: '0.3px', marginTop: '8px',
};

const spinnerStyle = {
  display: 'inline-block', width: '16px', height: '16px',
  border: '2px solid rgba(255,255,255,0.3)',
  borderTopColor: 'white', borderRadius: '50%',
  animation: 'spin 0.8s linear infinite',
};

const dividerStyle = {
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  marginTop: '24px', fontFamily: 'Inter, sans-serif',
};

const linkStyle = {
  color: '#8EB69B', fontWeight: '600', textDecoration: 'none',
  fontSize: '0.88rem', transition: 'color 0.2s',
};

export default ForgotPassword;
