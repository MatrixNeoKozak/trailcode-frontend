import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabase';

const difficultyColor = {
  Easy: '#00b894',
  Medium: '#f39c12',
  Hard: '#e74c3c'
};

const { user } = useAuth();
const handleLogout = async () => {
  await supabase.auth.signOut();
  navigate('/');
};

function Challenge() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [results, setResults] = useState(null);
  const [code, setCode] = useState('');

  useEffect(() => {
    fetch(`https://trailcode-backend.onrender.com/challenges/${id}`)
      .then(res => res.json())
      .then(data => {
        setChallenge(data);
        setLoading(false);
      })
      .catch(err => {
        setLoading(false);
      });
  }, [id]);

  const handleValidate = async () => {
    const token = localStorage.getItem('sf_token');
    const instance = localStorage.getItem('sf_instance');

    if (!token || !instance) {
      setResults({
        success: false,
        message: 'Please connect your Salesforce org first!',
        errors: ['No Salesforce org connected'],
      });
      return;
    }

    setValidating(true);
    setResults(null);

    try {
      const response = await fetch('https://trailcode-backend.onrender.com/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          instance,
          code: code || challenge.starter_code,
          challengeId: parseInt(id),
        }),
      });

      const data = await response.json();
      setResults({
        success: data.success,
        message: data.success
          ? `All ${data.passed} tests passed! 🎉`
          : `${data.failed} test(s) failed`,
        errors: data.errors || [],
        passed: data.passed || 0,
        failed: data.failed || 0,
        total: data.total || 0,
      });

    } catch (error) {
      setResults({
        success: false,
        message: 'Could not connect to TrailCode server',
        errors: [error.message],
      });
    } finally {
      setValidating(false);
    }
  };

  if (loading) {
    return (
      <div className="app">
        <nav className="navbar">
          <div className="logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
            SF<span>Rank</span>
          </div>
        </nav>
        <div className="hero">
          <h1 style={{ color: '#aaaaaa' }}>⏳ Loading challenge...</h1>
        </div>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="app">
        <div className="hero">
          <h1>Challenge not found</h1>
          <button className="btn-connect" onClick={() => navigate('/')}>
            Go Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      {/* Navbar */}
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

      <div className="challenge-container">
        {/* Left Panel — Problem */}
        <div className="challenge-left">

          {/* Title */}
          <div className="challenge-title-row">
            <h1>{challenge.title}</h1>
            <span
              className="difficulty-badge"
              style={{ color: difficultyColor[challenge.difficulty] }}
            >
              {challenge.difficulty}
            </span>
          </div>

          {/* Description */}
          <div className="challenge-section">
            <h3>📝 Problem</h3>
            <p>{challenge.description}</p>
          </div>

          {/* Requirements */}
          <div className="challenge-section">
            <h3>✅ Requirements</h3>
            <ul>
              {challenge.requirements.map((req, i) => (
                <li key={i}>{req}</li>
              ))}
            </ul>
          </div>

          {/* Code Editor */}
          <div className="challenge-section">
            <h3>💻 Write Your Solution</h3>
            <p style={{ color: '#aaaaaa', fontSize: '13px', marginBottom: '10px' }}>
              Write your code below and click Validate to test it against your org
            </p>
            <Editor
              height="300px"
              defaultLanguage="java"
              defaultValue={challenge.starter_code}
              theme="vs-dark"
              onChange={(value) => setCode(value)}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
              }}
            />
          </div>

        </div>

        {/* Right Panel — Validate */}
        <div className="challenge-right">
          <div className="validate-panel">
            <h3>🔗 Your Salesforce Org</h3>
            <p style={{ color: '#aaaaaa', fontSize: '14px', marginBottom: '20px' }}>
              Connect your org to validate your solution
            </p>
            <button
              className="btn-connect"
              style={{ width: '100%', marginBottom: '15px' }}
              onClick={() => window.location.href = 'https://trailcode-backend.onrender.com/auth/salesforce'}
            >
              ⚡ Connect Salesforce Org
            </button>

            <button
              className="btn-validate"
              onClick={handleValidate}
              disabled={validating}
            >
              {validating ? '⏳ Validating...' : '🚀 Validate Solution'}
            </button>

            {/* Results */}
            {results && (
              <div className={`results-panel ${results.success ? 'success' : 'error'}`}>
                <h4>{results.success ? '✅ All Tests Passed!' : '❌ Validation Failed'}</h4>
                <p>{results.message}</p>
                {results.errors && results.errors.length > 0 && (
                  <ul>
                    {results.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

export default Challenge;