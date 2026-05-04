async function runTests() {
  const baseUrl = 'http://localhost:3000';

  console.log('🚀 Starting Multi-Restaurant Order Tests...');

  try {
    // 1. Guest Login
    console.log('\n👤 Logging in as guest...');
    const authRes = await fetch(`${baseUrl}/auth/guest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId: 'test-device-' + Math.random() })
    });
    const authData = await authRes.json() as any;
    const token = authData.accessToken;
    const headers = { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}` 
    };
    console.log('✅ Logged in');

    // 2. Setup Profile (set area to area-r-1)
    console.log('\n📍 Setting profile area to area-r-1...');
    await fetch(`${baseUrl}/users/profile`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ areaId: 'area-r-1' })
    });
    console.log('✅ Area set');

    // 3. Test: Same Area Multi-Restaurant (item-1 and item-3)
    // rest-1 has item-1, rest-2 has item-3. Both in area-r-1.
    console.log('\n🛒 Testing Same-Area Multi-Restaurant Order (item-1, item-3)...');
    try {
      const orderRes = await fetch(`${baseUrl}/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          restaurantIds: ['rest-1', 'rest-2'],
          areaId: 'area-r-1',
          items: [
            { menuItemId: 'item-1', quantity: 1, price: 18 },
            { menuItemId: 'item-3', quantity: 1, price: 25 }
          ]
        })
      });
      const orderData = await orderRes.json() as any;
      if (orderRes.ok) {
        console.log('✅ Order Created Successfully!');
        console.log('💰 Pricing Info:', orderData.pricingInfo);
        if (orderData.pricingInfo.totalFee === 19) {
          console.log('🎯 Price is correct: 19 (14 base + 5 multi-stop)');
        } else {
          console.error('❌ Price is WRONG! Expected 19, got', orderData.pricingInfo.totalFee);
        }
      } else {
        console.error('❌ Order failed:', orderData);
      }
    } catch (e: any) {
      console.error('❌ Request failed:', e.message);
    }

    // 4. Test: Different Area Multi-Restaurant (item-1 and item-5)
    // rest-1 in area-r-1, rest-3 in area-r-2.
    console.log('\n🚫 Testing Different-Area Multi-Restaurant Order (item-1, item-5)...');
    try {
      const orderRes = await fetch(`${baseUrl}/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          restaurantIds: ['rest-1', 'rest-3'],
          areaId: 'area-r-1',
          items: [
            { menuItemId: 'item-1', quantity: 1, price: 18 },
            { menuItemId: 'item-5', quantity: 1, price: 45 }
          ]
        })
      });
      const orderData = await orderRes.json() as any;
      if (orderRes.status === 400 && orderData.message === 'All restaurants must be in the same area') {
        console.log('✅ Correctly rejected with 400: All restaurants must be in the same area');
      } else if (orderRes.ok) {
        console.error('❌ Order should have failed but succeeded!');
      } else {
        console.error('❌ Rejected with wrong error:', orderData);
      }
    } catch (e: any) {
      console.error('❌ Request failed:', e.message);
    }

  } catch (e: any) {
    console.error('💥 Test Suite Failed:', e.message);
  }
}

runTests();
