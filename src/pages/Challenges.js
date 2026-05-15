import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const challengesData = {
  apex: [
    { id: 1, title: 'Hello Apex', difficulty: 'Easy', description: 'Write your first Apex class', completed: false },
    { id: 2, title: 'SOQL Basics', difficulty: 'Easy', description: 'Query Accounts using SOQL', completed: false },
    { id: 3, title: 'Trigger on Contact', difficulty: 'Medium', description: 'Write a trigger that validates Contact email', completed: false },
    { id: 4, title: 'Batch Apex', difficulty: 'Hard', description: 'Process 10000 records using Batch Apex', completed: false },
  ],
  lwc: [
    { id: 5, title: 'Hello LWC', difficulty: 'Easy', description: 'Build your first LWC component', completed: false },
    { id: 6, title: 'Wire Apex Data', difficulty: 'Medium', description: 'Use @wire to fetch Account records', completed: false },
    { id: 7, title: 'Child to Parent Event', difficulty: 'Medium', description: 'Fire a custom event from child to parent', completed: false },
  ],
  integrations: [
    { id: 8, title: 'REST Callout', difficulty: 'Medium', description: 'Make a REST API callout from Apex', completed: false },
    { id: 9, title: 'Platform Events', difficulty: 'Hard', description: 'Publish and subscribe to Platform Events', completed: false },
  ]
};

const difficultyColor = {
  Easy: '#00b894',
  Medium: '#f39c12',
  Hard: '#e74c3c'
};

function Challenges() {
  const { category } = useParams();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('All');

  const challenges = challengesData[category] || [];
  const filtered = filter === 'All' ? challenges : challenges.filter(c => c.difficulty === filter);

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

      {/* Header */}
      <div className="challenges-header">
        <h1>{category?.toUpperCase()} Challenges</h1>
        <p>Solve challenges and validate directly against your Salesforce org</p>

        {/* Filter Buttons */}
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

      {/* Challenges List */}
      <div className="challenges-list">
        {filtered.map(challenge => (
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
      </div>
    </div>
  );
}

export default Challenges;