async function testVercel() {
  const url = 'https://ai-expense-tracker-xi-liard.vercel.app';
  try {
    console.log('1. Testing Registration...');
    const registerResponse = await fetch(`${url}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: "E2E Test User",
        email: "test_e2e_" + Date.now() + "@example.com",
        password: "securepassword123"
      })
    });
    
    if (!registerResponse.ok) throw new Error(await registerResponse.text());
    const registerData = await registerResponse.json();
    
    const token = registerData.token;
    console.log('Registered successfully! Token:', token.substring(0, 20) + '...');

    const config = { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}` 
    };

    console.log('2. Testing Expense Addition...');
    const expenseResponse = await fetch(`${url}/api/expenses`, {
      method: 'POST',
      headers: config,
      body: JSON.stringify({
        merchant: "Live Vercel Store",
        total: 100,
        category: "Food",
        date: new Date().toISOString()
      })
    });
    
    if (!expenseResponse.ok) throw new Error(await expenseResponse.text());
    const expenseData = await expenseResponse.json();
    console.log('Expense added successfully! ID:', expenseData._id);

    console.log('3. Testing Dashboard Analytics...');
    const analyticsResponse = await fetch(`${url}/api/expenses/analytics`, {
      headers: config
    });
    
    if (!analyticsResponse.ok) throw new Error(await analyticsResponse.text());
    const analyticsData = await analyticsResponse.json();
    console.log('Analytics loaded successfully:', JSON.stringify(analyticsData));

    console.log('\n✅ ALL E2E TESTS PASSED ON LIVE VERCEL CLUSTER!');

  } catch (error) {
    console.error('Test Failed:', error.message);
  }
}

testVercel();
