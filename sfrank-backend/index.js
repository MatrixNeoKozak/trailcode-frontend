const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const axios = require('axios');

dotenv.config();

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());

const FRONTEND_URL = process.env.FRONTEND_URL || 'https://trailcode-frontend.vercel.app';
const BACKEND_URL = process.env.BACKEND_URL || 'https://trailcode-backend.onrender.com';

app.get('/', (req, res) => {
  res.json({ message: 'SFRank Backend is running! 🚀' });
});

app.get('/auth/salesforce', (req, res) => {
  const clientId = process.env.SF_CLIENT_ID;
  const redirectUri = `${BACKEND_URL}/auth/callback`;
  const sfLoginUrl = `https://login.salesforce.com/services/oauth2/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}`;
  console.log('Redirecting to:', sfLoginUrl);
  res.redirect(sfLoginUrl);
});

app.get('/auth/callback', async (req, res) => {
  const { code } = req.query;
  try {
    const response = await axios.post('https://login.salesforce.com/services/oauth2/token',
      new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: process.env.SF_CLIENT_ID,
        client_secret: process.env.SF_CLIENT_SECRET,
        redirect_uri: `${BACKEND_URL}/auth/callback`,
        code,
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );
    const { access_token, instance_url } = response.data;
    res.redirect(`${FRONTEND_URL}/connected?token=${access_token}&instance=${encodeURIComponent(instance_url)}`);
  } catch (error) {
    console.error('OAuth error:', error.response?.data);
    res.redirect(`${FRONTEND_URL}?error=auth_failed`);
  }
});