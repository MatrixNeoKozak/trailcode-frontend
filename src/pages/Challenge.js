import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';

const challengeDetails = {
  1: {
    title: 'Hello Apex',
    difficulty: 'Easy',
    category: 'apex',
    description: `Create an Apex class called 'HelloApex' with a static method called 'greet' that returns the String 'Hello Salesforce!'`,
    requirements: [
      'Class name must be HelloApex',
      'Method name must be greet',
      'Method must be static and public',
      'Method must return exactly: Hello Salesforce!',
    ],
    starterCode: `public class HelloApex {\n    public static String greet() {\n        // Write your solution here\n        return '';\n    }\n}`,
  },
  2: {
    title: 'SOQL Basics',
    difficulty: 'Easy',
    category: 'apex',
    description: `Create an Apex class called 'AccountFetcher' with a static method called 'getAccounts' that returns a List of Accounts ordered by Name.`,
    requirements: [
      'Class name must be AccountFetcher',
      'Method name must be getAccounts',
      'Must return List<Account>',
      'Results must be ordered by Name ascending',
    ],
    starterCode: `public class AccountFetcher {\n    public static List<Account> getAccounts() {\n        // Write your SOQL here\n        return null;\n    }\n}`,
  },
  3: {
    title: 'Trigger on Contact',
    difficulty: 'Medium',
    category: 'apex',
    description: `Create a trigger called 'ContactTrigger' on Contact that prevents saving a Contact if the Email field is blank on insert.`,
    requirements: [
      'Trigger name must be ContactTrigger',
      'Must fire on before insert',
      'Must call addError if Email is blank',
      'Error message must be: Email is required',
    ],
    starterCode: `trigger ContactTrigger on Contact (before insert) {\n    for(Contact c : Trigger.new) {\n        // Write your validation here\n    }\n}`,
  },
};

const difficultyColor = {
  Easy: '#00b894',
  Medium: '#f39c12',
  Hard: '#e74c3c'
};

function Challenge() {
  const { id } = useParams();
  const navigate = useNavigate();
  const challenge = challengeDetails[id];

  const [validating, setValidating] = useState(false);
  const [results, setResults] = useState(null);
  const [code, setCode] = useState('');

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
      const response = await fetch(`https://trailcode-backend.onrender.com/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          instance,
          code: code || challenge.starterCode,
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
        message: 'Could not connect to SFRank server',
        errors: [error.message],
      });
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="app">
      {/* Navbar */}
      <nav className="navbar">
        <div className="logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          SF<span>Rank</span>
        </div>
        <div className="nav-links">
          <a href="/">Home</a>
          <button className="btn-login">Login</button>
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
              Write your Apex code below and click Validate to test it against your org
            </p>
            <Editor
              height="300px"
              defaultLanguage="java"
              defaultValue={challenge.starterCode}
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

        </div> {/* ✅ Close challenge-left here */}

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
              onClick={() => window.location.href = `https://trailcode-backend.onrender.com/auth/salesforce`}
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
        </div> {/* ✅ Close challenge-right */}

      </div> {/* ✅ Close challenge-container */}
    </div>
  );
}

export default Challenge;