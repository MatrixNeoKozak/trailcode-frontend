import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Challenges from './pages/Challenges';
import Challenge from './pages/Challenge';
import Connected from './pages/Connected';
import './App.css';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/challenges/:category" element={<Challenges />} />
      <Route path="/challenge/:id" element={<Challenge />} />
      <Route path="/connected" element={<Connected />} />
    </Routes>
  );
}

export default App;