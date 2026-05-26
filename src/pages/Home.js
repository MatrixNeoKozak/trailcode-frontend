import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabase';

function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo">SF<span>Rank</span></div>
        <div className="nav-links">
          <a href="#challenges">Challenges</a>
          <a href="#leaderboard">Leaderboard</a>
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <img 
                src={user.user_metadata.avatar_url} 
                alt="avatar"
                style={{ width: '32px', height: '32px', borderRadius: '50%' }}
              />
              <span style={{ color: '#aaaaaa', fontSize: '14px' }}>
                {user.user_metadata.full_name}
              </span>
              <button className="btn-login" onClick={handleLogout}>
                Logout
              </button>
            </div>
          ) : (
            <button className="btn-login" onClick={() => navigate('/login')}>
              Login
            </button>
          )}
        </div>
      </nav>
      {/* Hero Section */}
      <div className="hero">
        <h1>Master Salesforce.<br /><span>One Challenge at a Time.</span></h1>
        <p>Practice Apex, LWC and Integrations.<br />Validate your solution directly against your Salesforce org.</p>
        <button className="btn-connect" onClick={() => window.location.href = `https://trailcode-backend.onrender.com/auth/salesforce`}>
  ⚡ Connect Your Salesforce Org
</button>
      </div>

      {/* Sections */}
      <div className="sections" id="challenges">
        <div className="card" onClick={() => navigate('/challenges/apex')}>
          <h2>⚙️ Apex</h2>
          <p>Triggers, Classes, SOQL, Batch, Schedulable and more</p>
          <button className="btn-start">Start Practicing</button>
        </div>
        <div className="card" onClick={() => navigate('/challenges/lwc')}>
          <h2>🖥️ LWC</h2>
          <p>Components, Events, Wire, Apex integration and more</p>
          <button className="btn-start">Start Practicing</button>
        </div>
        <div className="card" onClick={() => navigate('/challenges/integrations')}>
          <h2>🔗 Integrations</h2>
          <p>REST, SOAP, Platform Events, Named Credentials and more</p>
          <button className="btn-start">Start Practicing</button>
        </div>
      </div>
    </div>
  );
}

export default Home;