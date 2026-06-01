const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const axios = require('axios');
const { createClient } = require('@supabase/supabase-js');

dotenv.config();

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://trailcode-frontend.vercel.app';
const BACKEND_URL = process.env.BACKEND_URL || 'https://trailcode-backend.onrender.com';

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

app.get('/', (req, res) => {
  res.json({ message: 'TrailCode Backend is running! 🚀' });
});

app.get('/challenges', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('challenges')
      .select('id, title, category, difficulty, description, requirements, starter_code')
      .eq('is_active', true)
      .order('id', { ascending: true });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error('Error fetching challenges:', error);
    res.status(500).json({ error: 'Failed to fetch challenges' });
  }
});

app.get('/challenges/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('challenges')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    console.error('Error fetching challenge:', error);
    res.status(500).json({ error: 'Failed to fetch challenge' });
  }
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

app.post('/validate', async (req, res) => {
  const { token, instance, code, challengeId } = req.body;

  try {
    // Get challenge from Supabase
    const { data: challenge, error } = await supabase
      .from('challenges')
      .select('class_name, test_class_name, test_class_body')
      .eq('id', challengeId)
      .single();

    if (error) throw error;

    const className = challenge.class_name;
    const testClassName = challenge.test_class_name;
    const testClassBody = challenge.test_class_body;

    console.log('Checking for existing class...');

    const existingClass = await axios.get(
      `${instance}/services/data/v59.0/tooling/query?q=SELECT+Id+FROM+ApexClass+WHERE+Name='${className}'`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    if (existingClass.data.records.length > 0) {
      await axios.delete(
        `${instance}/services/data/v59.0/tooling/sobjects/ApexClass/${existingClass.data.records[0].Id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log('Deleted existing class');
    }

    const existingTestClass = await axios.get(
      `${instance}/services/data/v59.0/tooling/query?q=SELECT+Id+FROM+ApexClass+WHERE+Name='${testClassName}'`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    if (existingTestClass.data.records.length > 0) {
      await axios.delete(
        `${instance}/services/data/v59.0/tooling/sobjects/ApexClass/${existingTestClass.data.records[0].Id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log('Deleted existing test class');
    }

    console.log('Deploying code to org...');
    const deployResponse = await axios.post(
      `${instance}/services/data/v59.0/tooling/sobjects/ApexClass`,
      { Name: className, Body: code },
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
    );
    console.log('Deploy successful:', deployResponse.data.id);
    const classId = deployResponse.data.id;

    console.log('Deploying test class...');
    const testDeployResponse = await axios.post(
      `${instance}/services/data/v59.0/tooling/sobjects/ApexClass`,
      { Name: testClassName, Body: testClassBody },
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
    );
    const testClassId = testDeployResponse.data.id;
    console.log('Test class deployed:', testClassId);

    console.log('Running tests...');
    const testResponse = await axios.post(
      `${instance}/services/data/v59.0/tooling/runTestsAsynchronous`,
      { classNames: testClassName },
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
    );

    const testRunId = testResponse.data;
    console.log('Test run started:', testRunId);

    let testResults = null;
    let attempts = 0;

    while (!testResults && attempts < 10) {
      await new Promise(resolve => setTimeout(resolve, 3000));
      attempts++;

      const resultResponse = await axios.get(
        `${instance}/services/data/v59.0/tooling/query?q=SELECT+Id,ApexClass.Name,MethodName,Outcome,Message+FROM+ApexTestResult+WHERE+AsyncApexJobId='${testRunId}'`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (resultResponse.data.records.length > 0) {
        testResults = resultResponse.data.records;
      }
    }

    console.log('Cleaning up...');
    await axios.delete(
      `${instance}/services/data/v59.0/tooling/sobjects/ApexClass/${classId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    await axios.delete(
      `${instance}/services/data/v59.0/tooling/sobjects/ApexClass/${testClassId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    const failed = testResults?.filter(r => r.Outcome === 'Fail') || [];
const passed = testResults?.filter(r => r.Outcome === 'Pass') || [];

const detailedResults = testResults?.map(r => ({
  methodName: r.MethodName,
  outcome: r.Outcome,
  message: r.Message || null,
})) || [];

// Save submission to Supabase
if (req.body.userId) {
  await supabase
    .from('submissions')
    .insert([{
      user_id: req.body.userId,
      challenge_id: challengeId,
      code,
      passed: passed.length,
      failed: failed.length,
      total: testResults?.length || 0,
      success: failed.length === 0,
      test_results: detailedResults,
    }]);
}

res.json({
  success: failed.length === 0,
  passed: passed.length,
  failed: failed.length,
  total: testResults?.length || 0,
  testResults: detailedResults,
});

  } catch (error) {
    console.error('Validation error:', error.response?.data);
    res.status(500).json({
      success: false,
      errors: [error.response?.data?.[0]?.message || 'Deployment failed'],
    });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`TrailCode backend running on port ${PORT}`);
});