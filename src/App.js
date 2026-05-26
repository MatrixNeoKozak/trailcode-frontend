import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Challenges from './pages/Challenges';
import Challenge from './pages/Challenge';
import Connected from './pages/Connected';
import Login from './pages/Login';
import { AuthProvider } from './context/AuthContext';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/challenges/:category" element={<Challenges />} />
        <Route path="/challenge/:id" element={<Challenge />} />
        <Route path="/connected" element={<Connected />} />
        <Route path="/login" element={<Login />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;