/**
 * Mock Razorpay Test Script
 * Run this to verify mock Razorpay is working correctly
 * 
 * Usage: ts-node src/config/razorpay.test.ts
 * Or add to package.json: "test:razorpay": "ts-node src/config/razorpay.test.ts"
 */

import { razorpayClient } from './razorpay';
import logger from './logger';

async function testMockRazorpay() {
  try {
    logger.info('🧪 Starting Mock Razorpay Test...\n');

    // Test 1: Create Customer
    logger.info('Test 1: Creating customer...');
    const customer = await razorpayClient.customers.create({
      name: 'Test User',
      email: 'test@example.com',
      notes: { userId: 'test_user_123' },
    });
    logger.info(`✅ Customer created: ${customer.id}\n`);

    // Test 2: Create Plan (fetch will auto-create if not exists in mock)
    logger.info('Test 2: Fetching plan...');
    const plan = await razorpayClient.plans.fetch('plan_test_monthly');
    logger.info(`✅ Plan fetched: ${plan.id}\n`);

    // Test 3: Create Subscription
    logger.info('Test 3: Creating subscription...');
    const subscription = await razorpayClient.subscriptions.create({
      plan_id: plan.id,
      customer_id: customer.id,
      total_count: 0,
      quantity: 1,
      customer_notify: 1,
      notes: { testRun: 'true' },
    });
    logger.info(`✅ Subscription created: ${subscription.id}`);
    logger.info(`   Status: ${subscription.status}`);
    logger.info(`   Payment URL: ${subscription.short_url}\n`);

    // Test 4: Wait for activation
    logger.info('Test 4: Waiting for subscription activation (2 seconds)...');
    await new Promise(resolve => setTimeout(resolve, 2500));
    
    const activatedSub = await razorpayClient.subscriptions.fetch(subscription.id);
    logger.info(`✅ Subscription status: ${activatedSub.status}\n`);

    // Test 5: Update Subscription
    logger.info('Test 5: Updating subscription quantity...');
    const updatedSub = await razorpayClient.subscriptions.update(subscription.id, {
      quantity: 2,
    });
    logger.info(`✅ Subscription updated: quantity = ${updatedSub.quantity}\n`);

    // Test 6: Cancel Subscription (at period end)
    logger.info('Test 6: Canceling subscription (at period end)...');
    const canceledSub = await razorpayClient.subscriptions.cancel(subscription.id, true);
    logger.info(`✅ Subscription canceled`);
    logger.info(`   Status: ${canceledSub.status}`);
    logger.info(`   Has scheduled changes: ${canceledSub.has_scheduled_changes}\n`);

    // Test 7: Fetch All Subscriptions
    logger.info('Test 7: Fetching all subscriptions...');
    const allSubs = await razorpayClient.subscriptions.fetchAll({ count: 10 });
    logger.info(`✅ Found ${allSubs.items.length} subscription(s)\n`);

    // Test 8: Edit Customer
    logger.info('Test 8: Updating customer...');
    const updatedCustomer = await razorpayClient.customers.edit(customer.id, {
      name: 'Test User Updated',
      notes: { updated: 'true' },
    });
    logger.info(`✅ Customer updated: ${updatedCustomer.name}\n`);

    logger.info('🎉 All tests passed! Mock Razorpay is working correctly.\n');
    logger.info('💡 Tips:');
    logger.info('   - Mock data is stored in memory and resets on server restart');
    logger.info('   - Subscriptions auto-activate after 2 seconds');
    logger.info('   - All operations are logged with [MOCK RAZORPAY] prefix');
    logger.info('   - Set USE_MOCK_RAZORPAY=false to use real Razorpay\n');

  } catch (error) {
    logger.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  testMockRazorpay()
    .then(() => process.exit(0))
    .catch((error) => {
      logger.error('Test execution failed:', error);
      process.exit(1);
    });
}

export { testMockRazorpay };
