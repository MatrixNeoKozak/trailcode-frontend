import React, { useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import Home from './pages/Home';
import Challenges from './pages/Challenges';
import Challenge from './pages/Challenge';
import Connected from './pages/Connected';
import Login from './pages/Login';
import Admin from './pages/Admin';
import { AuthProvider } from './context/AuthContext';
import { supabase } from './supabase';
import './App.css';

function AppRoutes() {
  const navigate = useNavigate();

  useEffect(() => {
    // Handle OAuth callback — process token from URL hash
    supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        // Clean up the URL and redirect to home
        navigate('/', { replace: true });
      }
    });
  }, [navigate]);

  return (
    <Routes>
      <Route path="/admin" element={<Admin />} />
      <Route path="/" element={<Home />} />
      <Route path="/challenges/:category" element={<Challenges />} />
      <Route path="/challenge/:id" element={<Challenge />} />
      <Route path="/connected" element={<Connected />} />
      <Route path="/login" element={<Login />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;