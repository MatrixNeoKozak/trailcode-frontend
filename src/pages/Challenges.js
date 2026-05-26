import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabase';

const difficultyColor = {
  Easy: '#00b894',
  Medium: '#f39c12',
  Hard: '#e74c3c'
};

function Challenges() {
  const { category } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [filter, setFilter] = useState('All');
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  useEffect(() => {
    fetch('https://trailcode-backend.onrender.com/challenges')
      .then(res => res.json())
      .then(data => {
        setChallenges(data.filter(c => c.category === category));
        setLoading(false);
      })
      .catch(err => {
        setError('Failed to load challenges');
        setLoading(false);
      });
  }, [category]);

  const filtered = filter === 'All' ? challenges : challenges.filter(c => c.difficulty === filter);

  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          SF<span>Rank</span>
        </div>
        <div className="nav-links">
          <a href="/">Home</a>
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
              <button className="btn-login" onClick={handleLogout}>Logout</button>
            </div>
          ) : (
            <button className="btn-login" onClick={() => navigate('/login')}>Login</button>
          )}
        </div>
      </nav>

      <div className="challenges-header">
        <h1>{category?.toUpperCase()} Challenges</h1>
        <p>Solve challenges and validate directly against your Salesforce org</p>
        <div className="filters">
          {['All', 'Easy', 'Medium', 'Hard'].map(f => (
            <button
              key={f}
              className={`filter-btn ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="challenges-list">
        {loading && <p style={{ color: '#aaaaaa', textAlign: 'center' }}>Loading challenges...</p>}
        {error && <p style={{ color: '#e74c3c', textAlign: 'center' }}>{error}</p>}
        {!loading && filtered.map(challenge => (
          <div
            key={challenge.id}
            className="challenge-row"
            onClick={() => navigate(`/challenge/${challenge.id}`)}
          >
            <div className="challenge-info">
              <h3>{challenge.title}</h3>
              <p>{challenge.description}</p>
            </div>
            <div
              className="difficulty-badge"
              style={{ color: difficultyColor[challenge.difficulty] }}
            >
              {challenge.difficulty}
            </div>
          </div>
        ))}
        {!loading && filtered.length === 0 && (
          <p style={{ color: '#aaaaaa', textAlign: 'center' }}>No challenges found!</p>
        )}
      </div>
    </div>
  );
}

export default Challenges;