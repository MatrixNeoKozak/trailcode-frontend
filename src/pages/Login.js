import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';

function Login() {
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is already logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) navigate('/');
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) navigate('/');
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleGoogleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: 'https://trailcode-frontend.vercel.app'
      }
    });
  };

  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          SF<span>Rank</span>
        </div>
      </nav>

      <div className="hero">
        <h1>Welcome to <span>TrailCode</span></h1>
        <p style={{ color: '#aaaaaa', marginBottom: '40px' }}>
          Sign in to track your progress and compete on the leaderboard
        </p>
        <button className="btn-connect" onClick={handleGoogleLogin}>
          🔵 Continue with Google
        </button>
      </div>
    </div>
  );
}

export default Login;