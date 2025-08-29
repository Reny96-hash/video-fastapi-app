import LoadTester from './LoadTester.js';
import axios from 'axios'; 

async function main() {
  const baseURL = process.argv[2] || 'http://localhost:3000';
  const concurrency = parseInt(process.argv[3]) || 10;
  
  console.log(`🚀 Starting load test for: ${baseURL}`);
  console.log(`🎯 Concurrency: ${concurrency} requests`);
  
  const tester = new LoadTester(baseURL, concurrency);
  
  const credentials = [
    { username: 'admin', password: '1234' },
    { username: 'loadtest', password: '1234' },

  ];
  
  let loggedIn = false;
  
  for (const cred of credentials) {
    console.log(`\n🔐 Trying login with: ${cred.username}/${cred.password}`);
    loggedIn = await tester.login(cred.username, cred.password);
    
    if (loggedIn) {
      console.log('Login successful!');
      break;
    }
  }
  
  if (loggedIn) {
    console.log('\n Starting CPU load test...');
    await tester.runLoadTest();
  } else {
    console.error('\n All login attempts failed.');
    console.log('\n💡 Create a test user first:');
    
    console.log('🔄 Attempting to register a new user...');
    try {
      const response = await axios.post(`${baseURL}/api/auth/register`, {
        username: 'loadtester',
        password: 'test123',
        email: 'loadtester@example.com',
        role: 'user'
      });
      
      console.log('User registered successfully:', response.data);
      console.log('\n Trying login with new user...');
      loggedIn = await tester.login('loadtester', 'test123');
      
      if (loggedIn) {
        console.log('Login successful with new user!');
        await tester.runLoadTest();
      }
    } catch (registerError) {
      console.error('Registration failed:', registerError.response?.data || registerError.message);
      console.log('\n📋 Please create a user manually first:');
      console.log('1. Ensure your server is running: npm start');
      console.log('2. Use Postman or curl to create a user');
      console.log('3. Update credentials in runLoadTest.js');
    }
  }
}

main().catch(console.error);