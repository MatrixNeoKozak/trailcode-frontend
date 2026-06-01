import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabase';

const ADMIN_EMAIL = 'divyadasari2025@gmail.com';

function Admin() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [challenges, setChallenges] = useState([]);
  const [loadingChallenges, setLoadingChallenges] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState(null);
  const [form, setForm] = useState({
    title: '',
    category: 'apex',
    difficulty: 'Easy',
    description: '',
    requirements: '',
    starter_code: '',
    test_class_body: '',
    class_name: '',
    test_class_name: '',
  });

  useEffect(() => {
    if (!loading && (!user || user.email !== ADMIN_EMAIL)) {
      navigate('/');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    fetchChallenges();
  }, []);

  const fetchChallenges = async () => {
    const { data, error } = await supabase
      .from('challenges')
      .select('*')
      .order('id', { ascending: true });
    if (!error) setChallenges(data);
    setLoadingChallenges(false);
  };

  const handleSubmit = async () => {
    const challengeData = {
      ...form,
      requirements: form.requirements.split('\n').filter(r => r.trim()),
    };

    if (editingChallenge) {
      await supabase
        .from('challenges')
        .update(challengeData)
        .eq('id', editingChallenge.id);
    } else {
      await supabase
        .from('challenges')
        .insert([challengeData]);
    }

    setShowForm(false);
    setEditingChallenge(null);
    setForm({
      title: '', category: 'apex', difficulty: 'Easy',
      description: '', requirements: '', starter_code: '',
      test_class_body: '', class_name: '', test_class_name: '',
    });
    fetchChallenges();
  };

  const handleEdit = (challenge) => {
    setEditingChallenge(challenge);
    setForm({
      ...challenge,
      requirements: challenge.requirements.join('\n'),
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure?')) {
      await supabase.from('challenges').delete().eq('id', id);
      fetchChallenges();
    }
  };

  const handleToggleActive = async (id, currentStatus) => {
    await supabase
      .from('challenges')
      .update({ is_active: !currentStatus })
      .eq('id', id);
    fetchChallenges();
  };

  if (loading) return <div className="app"><div className="hero"><h1>Loading...</h1></div></div>;

  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          SF<span>Rank</span> <span style={{ color: '#e74c3c', fontSize: '14px' }}>Admin</span>
        </div>
        <div className="nav-links">
          <button className="btn-login" onClick={() => navigate('/')}>Back to Site</button>
        </div>
      </nav>

      <div style={{ padding: '40px 60px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
          <h1 style={{ fontSize: '28px' }}>Challenge Manager</h1>
          <button className="btn-connect" onClick={() => { setShowForm(true); setEditingChallenge(null); }}>
            + Add Challenge
          </button>
        </div>

        {/* Add/Edit Form */}
        {showForm && (
          <div style={{ background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: '12px', padding: '30px', marginBottom: '30px' }}>
            <h2 style={{ marginBottom: '20px' }}>{editingChallenge ? 'Edit Challenge' : 'New Challenge'}</h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
              <div>
                <label style={{ color: '#aaaaaa', fontSize: '13px' }}>Title</label>
                <input
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  style={{ width: '100%', padding: '10px', background: '#0f0f1a', border: '1px solid #2a2a3e', borderRadius: '6px', color: 'white', marginTop: '5px' }}
                />
              </div>
              <div>
                <label style={{ color: '#aaaaaa', fontSize: '13px' }}>Category</label>
                <select
                  value={form.category}
                  onChange={e => setForm({ ...form, category: e.target.value })}
                  style={{ width: '100%', padding: '10px', background: '#0f0f1a', border: '1px solid #2a2a3e', borderRadius: '6px', color: 'white', marginTop: '5px' }}
                >
                  <option value="apex">Apex</option>
                  <option value="lwc">LWC</option>
                  <option value="integrations">Integrations</option>
                  <option value="soql">SOQL</option>
                  <option value="formula">Formula</option>
                </select>
              </div>
              <div>
                <label style={{ color: '#aaaaaa', fontSize: '13px' }}>Difficulty</label>
                <select
                  value={form.difficulty}
                  onChange={e => setForm({ ...form, difficulty: e.target.value })}
                  style={{ width: '100%', padding: '10px', background: '#0f0f1a', border: '1px solid #2a2a3e', borderRadius: '6px', color: 'white', marginTop: '5px' }}
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <div>
                <label style={{ color: '#aaaaaa', fontSize: '13px' }}>Class Name</label>
                <input
                  value={form.class_name}
                  onChange={e => setForm({ ...form, class_name: e.target.value })}
                  style={{ width: '100%', padding: '10px', background: '#0f0f1a', border: '1px solid #2a2a3e', borderRadius: '6px', color: 'white', marginTop: '5px' }}
                />
              </div>
              <div>
                <label style={{ color: '#aaaaaa', fontSize: '13px' }}>Test Class Name</label>
                <input
                  value={form.test_class_name}
                  onChange={e => setForm({ ...form, test_class_name: e.target.value })}
                  style={{ width: '100%', padding: '10px', background: '#0f0f1a', border: '1px solid #2a2a3e', borderRadius: '6px', color: 'white', marginTop: '5px' }}
                />
              </div>
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ color: '#aaaaaa', fontSize: '13px' }}>Description</label>
              <textarea
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                rows={3}
                style={{ width: '100%', padding: '10px', background: '#0f0f1a', border: '1px solid #2a2a3e', borderRadius: '6px', color: 'white', marginTop: '5px' }}
              />
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ color: '#aaaaaa', fontSize: '13px' }}>Requirements (one per line)</label>
              <textarea
                value={form.requirements}
                onChange={e => setForm({ ...form, requirements: e.target.value })}
                rows={4}
                placeholder="Class name must be HelloApex&#10;Method must be static&#10;Must return Hello Salesforce!"
                style={{ width: '100%', padding: '10px', background: '#0f0f1a', border: '1px solid #2a2a3e', borderRadius: '6px', color: 'white', marginTop: '5px' }}
              />
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ color: '#aaaaaa', fontSize: '13px' }}>Starter Code</label>
              <textarea
                value={form.starter_code}
                onChange={e => setForm({ ...form, starter_code: e.target.value })}
                rows={6}
                style={{ width: '100%', padding: '10px', background: '#0f0f1a', border: '1px solid #2a2a3e', borderRadius: '6px', color: 'white', marginTop: '5px', fontFamily: 'monospace' }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ color: '#aaaaaa', fontSize: '13px' }}>Test Class Body</label>
              <textarea
                value={form.test_class_body}
                onChange={e => setForm({ ...form, test_class_body: e.target.value })}
                rows={10}
                style={{ width: '100%', padding: '10px', background: '#0f0f1a', border: '1px solid #2a2a3e', borderRadius: '6px', color: 'white', marginTop: '5px', fontFamily: 'monospace' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn-validate" onClick={handleSubmit}>
                {editingChallenge ? '💾 Update Challenge' : '✅ Save Challenge'}
              </button>
              <button className="btn-login" onClick={() => { setShowForm(false); setEditingChallenge(null); }}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Challenges Table */}
        {loadingChallenges ? (
          <p style={{ color: '#aaaaaa' }}>Loading challenges...</p>
        ) : (
          <div>
            {challenges.map(challenge => (
              <div key={challenge.id} style={{
                background: '#1a1a2e',
                border: '1px solid #2a2a3e',
                borderRadius: '10px',
                padding: '20px 25px',
                marginBottom: '15px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <h3 style={{ fontSize: '16px', marginBottom: '5px' }}>{challenge.title}</h3>
                  <p style={{ color: '#aaaaaa', fontSize: '13px' }}>
                    {challenge.category} · {challenge.difficulty} · {challenge.is_active ? '✅ Active' : '❌ Inactive'}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    className="btn-start"
                    onClick={() => handleToggleActive(challenge.id, challenge.is_active)}
                  >
                    {challenge.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button className="btn-start" onClick={() => handleEdit(challenge)}>
                    Edit
                  </button>
                  <button
                    style={{ background: 'transparent', border: '1px solid #e74c3c', color: '#e74c3c', padding: '10px 24px', borderRadius: '6px', cursor: 'pointer' }}
                    onClick={() => handleDelete(challenge.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Admin;