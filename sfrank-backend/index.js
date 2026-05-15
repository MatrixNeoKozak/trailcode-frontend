const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const axios = require('axios');

dotenv.config();

const app = express();
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

// ✅ Test route — just to make sure backend is running
app.get('/', (req, res) => {
  res.json({ message: 'SFRank Backend is running! 🚀' });
});

// ✅ Step 1 — Redirect user to Salesforce login
app.get('/auth/salesforce', (req, res) => {
    const clientId = '3MVG97L7PWbPq6UzRM7r.YWuxLVAZBmIAU5kxrvk5HHS9I0XM7wZ09o3LXJWSpY8RSta2uioAI78AG3o37xHN';
    const redirectUri = 'http://localhost:4000/auth/callback';
    
    const sfLoginUrl = `https://login.salesforce.com/services/oauth2/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}`;
    
    console.log('Redirecting to:', sfLoginUrl); // so we can see exactly what URL is being used
    res.redirect(sfLoginUrl);
  });

// ✅ Step 2 — Salesforce redirects back here with a code
app.get('/auth/callback', async (req, res) => {
  const { code } = req.query;

  try {
    const response = await axios.post('https://login.salesforce.com/services/oauth2/token', 
      new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: process.env.SF_CLIENT_ID,
        client_secret: process.env.SF_CLIENT_SECRET,
        redirect_uri: process.env.SF_REDIRECT_URI,
        code,
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    const { access_token, instance_url } = response.data;

    // Redirect back to frontend with token
    res.redirect(`http://localhost:3000/connected?token=${access_token}&instance=${encodeURIComponent(instance_url)}`);

  } catch (error) {
    console.error('OAuth error:', error.response?.data);
    res.redirect('http://localhost:3000?error=auth_failed');
  }
});

// ✅ Step 3 — Deploy code to org
app.post('/validate', async (req, res) => {
  const { token, instance, code, challengeId } = req.body;

  try {
    // Step 1 — Deploy the Apex class
    console.log('Deploying code to org...');
    
    // Step 1 — Delete existing class if it exists
console.log('Checking for existing class...');
const className = getClassName(challengeId);
const testClassName = getTestClassName(challengeId);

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

// Step 2 — Deploy the Apex class
console.log('Deploying code to org...');

const deployResponse = await axios.post(
  `${instance}/services/data/v59.0/tooling/sobjects/ApexClass`,
      {
        Name: getClassName(challengeId),
        Body: code,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('Deploy successful:', deployResponse.data.id);
    const classId = deployResponse.data.id;

    // Step 2 — Run the test class
   // Step 2 — Deploy the test class
console.log('Deploying test class...');
const testClassBody = getTestClassBody(challengeId);

const testDeployResponse = await axios.post(
  `${instance}/services/data/v59.0/tooling/sobjects/ApexClass`,
  {
    Name: getTestClassName(challengeId),
    Body: testClassBody,
  },
  {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  }
);

const testClassId = testDeployResponse.data.id;
console.log('Test class deployed:', testClassId);

// Step 3 — Run the test class
console.log('Running tests...');
const testResponse = await axios.post(
  `${instance}/services/data/v59.0/tooling/runTestsAsynchronous`,
  {
    classNames: getTestClassName(challengeId),
  },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const testRunId = testResponse.data;
    console.log('Test run started:', testRunId);

    // Step 3 — Poll for results
    let testResults = null;
    let attempts = 0;

    while (!testResults && attempts < 10) {
      await new Promise(resolve => setTimeout(resolve, 3000)); // wait 3 seconds
      attempts++;

      const resultResponse = await axios.get(
        `${instance}/services/data/v59.0/tooling/query?q=SELECT+Id,ApexClass.Name,MethodName,Outcome,Message+FROM+ApexTestResult+WHERE+AsyncApexJobId='${testRunId}'`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (resultResponse.data.records.length > 0) {
        testResults = resultResponse.data.records;
      }
    }

    // Step 4 — Cleanup both classes
console.log('Cleaning up...');
await axios.delete(
  `${instance}/services/data/v59.0/tooling/sobjects/ApexClass/${classId}`,
  { headers: { Authorization: `Bearer ${token}` } }
);
await axios.delete(
  `${instance}/services/data/v59.0/tooling/sobjects/ApexClass/${testClassId}`,
  { headers: { Authorization: `Bearer ${token}` } }
);
    // Step 5 — Return results
    const failed = testResults?.filter(r => r.Outcome === 'Fail') || [];
    const passed = testResults?.filter(r => r.Outcome === 'Pass') || [];

    res.json({
      success: failed.length === 0,
      passed: passed.length,
      failed: failed.length,
      errors: failed.map(f => f.Message),
      total: testResults?.length || 0,
    });

  } catch (error) {
    console.error('Validation error:', error.response?.data);
    res.status(500).json({
      success: false,
      errors: [error.response?.data?.[0]?.message || 'Deployment failed'],
    });
  }
});

// Helper functions
function getClassName(challengeId) {
  const names = {
    1: 'HelloApex',
    2: 'AccountFetcher',
    3: 'ContactTrigger',
  };
  return names[challengeId] || 'SFRankChallenge';
}

function getTestClassName(challengeId) {
  const names = {
    1: 'HelloApexTest',
    2: 'AccountFetcherTest',
    3: 'ContactTriggerTest',
  };
  return names[challengeId] || 'SFRankChallengeTest';
}
function getTestClassBody(challengeId) {
  const bodies = {
    1: `@isTest
class HelloApexTest {
    @isTest
    static void testGreetReturnsCorrectString() {
        String result = HelloApex.greet();
        System.assertEquals('Hello Salesforce!', result, 'greet() must return exactly: Hello Salesforce!');
    }

    @isTest
    static void testGreetIsNotNull() {
        String result = HelloApex.greet();
        System.assertNotEquals(null, result, 'greet() must not return null');
    }

    @isTest
    static void testGreetIsNotEmpty() {
        String result = HelloApex.greet();
        System.assert(result.length() > 0, 'greet() must not return empty string');
    }

    @isTest
    static void testGreetDoesNotReturnWrongValue() {
        String result = HelloApex.greet();
        System.assertNotEquals('Hello World!', result, 'greet() must return Hello Salesforce! not Hello World!');
    }
}`,
    2: `@isTest
class AccountFetcherTest {
    @isTest
    static void testGetAccountsNotNull() {
        List<Account> accounts = AccountFetcher.getAccounts();
        System.assertNotEquals(null, accounts, 'getAccounts() must not return null');
    }

    @isTest
    static void testGetAccountsReturnsList() {
        List<Account> accounts = AccountFetcher.getAccounts();
        System.assert(accounts instanceof List<Account>, 'Must return List<Account>');
    }

    @isTest
    static void testGetAccountsOrderedByName() {
        insert new List<Account>{
            new Account(Name='Zebra Corp'),
            new Account(Name='Alpha Inc'),
            new Account(Name='Middle LLC')
        };
        List<Account> accounts = AccountFetcher.getAccounts();
        System.assert(accounts.size() >= 3, 'Must return all accounts');
        for(Integer i = 0; i < accounts.size() - 1; i++) {
            System.assert(
                accounts[i].Name <= accounts[i+1].Name,
                'Accounts must be ordered by Name ascending'
            );
        }
    }

    @isTest
    static void testGetAccountsWithNoData() {
        List<Account> accounts = AccountFetcher.getAccounts();
        System.assertNotEquals(null, accounts, 'Should return empty list not null when no data');
    }
}`,
    3: `@isTest
class ContactTriggerTest {
    @isTest
    static void testEmailRequiredOnInsert() {
        Contact c = new Contact(LastName='Test');
        try {
            insert c;
            System.assert(false, 'Should have thrown an error');
        } catch(DmlException e) {
            System.assert(e.getMessage().contains('Email is required'), 'Error message must say: Email is required');
        }
    }

    @isTest
    static void testContactWithEmailSavesSuccessfully() {
        Contact c = new Contact(LastName='Test', Email='test@test.com');
        try {
            insert c;
            System.assert(true, 'Contact with email should save successfully');
        } catch(DmlException e) {
            System.assert(false, 'Contact with email should not throw error');
        }
    }

    @isTest
    static void testMultipleContactsWithoutEmail() {
        List<Contact> contacts = new List<Contact>{
            new Contact(LastName='Test1'),
            new Contact(LastName='Test2')
        };
        try {
            insert contacts;
            System.assert(false, 'Should have thrown an error');
        } catch(DmlException e) {
            System.assert(e.getMessage().contains('Email is required'), 'Bulk insert must also validate email');
        }
    }

    @isTest
    static void testEmptyEmailString() {
        Contact c = new Contact(LastName='Test', Email='');
        try {
            insert c;
            System.assert(false, 'Empty email should also fail');
        } catch(DmlException e) {
            System.assert(e.getMessage().contains('Email is required'), 'Empty email must also be rejected');
        }
    }
}`,
  };
  return bodies[challengeId];
}
 
const PORT = 4000;
app.listen(PORT, () => {
  console.log(`SFRank backend running on http://localhost:${PORT}`);
});