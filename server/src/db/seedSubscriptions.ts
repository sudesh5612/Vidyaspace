/**
 * Subscription Plans Seed Script
 * 
 * Populates the database with subscription plans, prices, and entitlements
 * Run this separately to initialize subscription system
 */

import db from '../config/database';
import { plans, prices, entitlements } from './schema';
import logger from '../config/logger';

/**
 * Format amount for Razorpay (convert to smallest currency unit)
 */
function formatAmountForRazorpay(amount: number): number {
  return Math.round(amount * 100);
}

async function seedSubscriptionPlans() {
  try {
    logger.info('🌱 Starting subscription plans seeding...');

    // Clean existing subscription data
    logger.info('🧹 Cleaning existing subscription data...');
    await db.delete(entitlements);
    await db.delete(prices);
    await db.delete(plans);
    logger.info('✅ Existing subscription data cleaned');

    // ============================================
    // 1. Create Plans
    // ============================================
    logger.info('📋 Creating subscription plans...');
    const createdPlans = await db
      .insert(plans)
      .values([
        {
          code: 'FREE',
          name: 'Free',
          description: 'Access to free mock tests and basic course materials',
          isActive: true,
          displayOrder: 1,
          features: [
            'Access to free mock tests',
            'Basic course materials',
            'Limited test attempts (3 per month)',
            'Community support',
          ],
        },
        {
          code: 'PRO',
          name: 'Pro',
          description:
            'Full access to all features including live proctoring and live classes',
          isActive: true,
          displayOrder: 2,
          features: [
            'Unlimited mock tests',
            'Full course library access',
            'Live proctoring with A/V & screen monitoring',
            'Live classes with expert instructors',
            'Doubt forum access',
            'Performance analytics',
            'Certificates of completion',
            'Priority support',
          ],
        },
        {
          code: 'ENTERPRISE',
          name: 'Enterprise',
          description: 'Custom solutions for institutions and organizations',
          isActive: true,
          displayOrder: 3,
          features: [
            'All Pro features',
            'Custom branding',
            'Dedicated account manager',
            'Custom integrations',
            'Advanced analytics & reporting',
            'Bulk user management',
            'SLA guarantee',
            '24/7 premium support',
          ],
        },
      ])
      .returning();

    const freePlan = createdPlans.find((p) => p.code === 'FREE')!;
    const proPlan = createdPlans.find((p) => p.code === 'PRO')!;
    const enterprisePlan = createdPlans.find((p) => p.code === 'ENTERPRISE')!;

    logger.info(`✅ Created ${createdPlans.length} plans`);

    // ============================================
    // 2. Create Prices
    // ============================================
    logger.info('💰 Creating prices...');
    
    // Note: razorpayPlanId should be created in Razorpay dashboard first
    // For mock Razorpay, we use mock plan IDs (plan_free, plan_pro_monthly, etc.)
    // For production, update these with real Razorpay plan IDs from dashboard
    const createdPrices = await db
      .insert(prices)
      .values([
        // Free Plan (no price, but we keep a record)
        {
          planId: freePlan.id,
          currency: 'INR',
          amountCents: 0,
          billingPeriod: 'MONTHLY',
          trialDays: 0,
          isActive: true,
          razorpayPlanId: 'plan_free', // Mock ID for development
          metadata: { description: 'Free tier - no payment required' },
        },
        // Pro Plan - Monthly
        {
          planId: proPlan.id,
          currency: 'INR',
          amountCents: formatAmountForRazorpay(499), // ₹499/month
          billingPeriod: 'MONTHLY',
          trialDays: 14,
          isActive: true,
          razorpayPlanId: 'plan_pro_monthly', // Mock ID for development (update with real ID for production)
          metadata: { 
            description: 'Pro Monthly Plan',
            originalPrice: 999,
            discount: '50% off',
          },
        },
        // Pro Plan - Annual (with discount)
        {
          planId: proPlan.id,
          currency: 'INR',
          amountCents: formatAmountForRazorpay(4999), // ₹4999/year (~₹416/month)
          billingPeriod: 'ANNUAL',
          trialDays: 14,
          isActive: true,
          razorpayPlanId: 'plan_pro_annual', // Mock ID for development (update with real ID for production)
          metadata: { 
            description: 'Pro Annual Plan',
            originalPrice: 11988,
            discount: '58% off',
            savingsPerYear: 6989,
          },
        },
        // Enterprise Plan - Custom pricing (contact sales)
        {
          planId: enterprisePlan.id,
          currency: 'INR',
          amountCents: 0, // Custom pricing
          billingPeriod: 'ANNUAL',
          trialDays: 30,
          isActive: true,
          razorpayPlanId: 'plan_enterprise', // Mock ID for development
          metadata: { description: 'Enterprise - Contact sales for pricing' },
        },
      ])
      .returning();

    logger.info(`✅ Created ${createdPrices.length} prices`);

    // ============================================
    // 3. Create Entitlements
    // ============================================
    logger.info('🎫 Creating entitlements...');

    const entitlementsData = [
      // FREE Plan Entitlements
      {
        planId: freePlan.id,
        key: 'free_content',
        value: { enabled: true },
        description: 'Access to free tier content',
      },
      {
        planId: freePlan.id,
        key: 'live_proctoring',
        value: { enabled: false },
        description: 'Live proctoring with A/V and screen monitoring',
      },
      {
        planId: freePlan.id,
        key: 'live_classes',
        value: { enabled: false },
        description: 'Access to live classes',
      },
      {
        planId: freePlan.id,
        key: 'doubt_forum',
        value: { enabled: false },
        description: 'Access to doubt forum',
      },
      {
        planId: freePlan.id,
        key: 'certificates',
        value: { enabled: false },
        description: 'Certificates of completion',
      },
      {
        planId: freePlan.id,
        key: 'max_tests_per_month',
        value: { limit: 3 },
        description: 'Maximum tests per month',
      },
      {
        planId: freePlan.id,
        key: 'storage_mb',
        value: { limit: 100 },
        description: 'Storage limit in MB',
      },

      // PRO Plan Entitlements
      {
        planId: proPlan.id,
        key: 'free_content',
        value: { enabled: true },
        description: 'Access to free tier content',
      },
      {
        planId: proPlan.id,
        key: 'live_proctoring',
        value: { enabled: true },
        description: 'Live proctoring with A/V and screen monitoring',
      },
      {
        planId: proPlan.id,
        key: 'live_classes',
        value: { enabled: true },
        description: 'Access to live classes',
      },
      {
        planId: proPlan.id,
        key: 'doubt_forum',
        value: { enabled: true },
        description: 'Access to doubt forum',
      },
      {
        planId: proPlan.id,
        key: 'certificates',
        value: { enabled: true },
        description: 'Certificates of completion',
      },
      {
        planId: proPlan.id,
        key: 'max_tests_per_month',
        value: { limit: -1 }, // -1 = unlimited
        description: 'Maximum tests per month (unlimited)',
      },
      {
        planId: proPlan.id,
        key: 'storage_mb',
        value: { limit: 10000 }, // 10GB
        description: 'Storage limit in MB',
      },
      {
        planId: proPlan.id,
        key: 'analytics',
        value: { enabled: true },
        description: 'Performance analytics and insights',
      },
      {
        planId: proPlan.id,
        key: 'priority_support',
        value: { enabled: true },
        description: 'Priority customer support',
      },

      // ENTERPRISE Plan Entitlements
      {
        planId: enterprisePlan.id,
        key: 'free_content',
        value: { enabled: true },
        description: 'Access to free tier content',
      },
      {
        planId: enterprisePlan.id,
        key: 'live_proctoring',
        value: { enabled: true },
        description: 'Live proctoring with A/V and screen monitoring',
      },
      {
        planId: enterprisePlan.id,
        key: 'live_classes',
        value: { enabled: true },
        description: 'Access to live classes',
      },
      {
        planId: enterprisePlan.id,
        key: 'doubt_forum',
        value: { enabled: true },
        description: 'Access to doubt forum',
      },
      {
        planId: enterprisePlan.id,
        key: 'certificates',
        value: { enabled: true },
        description: 'Certificates of completion',
      },
      {
        planId: enterprisePlan.id,
        key: 'max_tests_per_month',
        value: { limit: -1 },
        description: 'Maximum tests per month (unlimited)',
      },
      {
        planId: enterprisePlan.id,
        key: 'storage_mb',
        value: { limit: -1 }, // -1 = unlimited
        description: 'Storage limit (unlimited)',
      },
      {
        planId: enterprisePlan.id,
        key: 'analytics',
        value: { enabled: true },
        description: 'Advanced analytics and insights',
      },
      {
        planId: enterprisePlan.id,
        key: 'priority_support',
        value: { enabled: true },
        description: '24/7 premium support',
      },
      {
        planId: enterprisePlan.id,
        key: 'custom_branding',
        value: { enabled: true },
        description: 'Custom branding and white-labeling',
      },
      {
        planId: enterprisePlan.id,
        key: 'dedicated_account_manager',
        value: { enabled: true },
        description: 'Dedicated account manager',
      },
      {
        planId: enterprisePlan.id,
        key: 'bulk_user_management',
        value: { enabled: true },
        description: 'Bulk user management and provisioning',
      },
      {
        planId: enterprisePlan.id,
        key: 'custom_integrations',
        value: { enabled: true },
        description: 'Custom integrations and API access',
      },
    ];

    const createdEntitlements = await db
      .insert(entitlements)
      .values(entitlementsData)
      .returning();

    logger.info(`✅ Created ${createdEntitlements.length} entitlements`);

    // ============================================
    // Summary
    // ============================================
    logger.info('');
    logger.info('✅ Subscription plans seeding completed successfully!');
    logger.info('');
    logger.info('📊 Summary:');
    logger.info(`   • Plans: ${createdPlans.length}`);
    logger.info(`   • Prices: ${createdPrices.length}`);
    logger.info(`   • Entitlements: ${createdEntitlements.length}`);
    logger.info('');
    logger.info('🎭 Mock Razorpay is READY!');
    logger.info('   ✓ Mock plan IDs have been set (plan_free, plan_pro_monthly, etc.)');
    logger.info('   ✓ You can now test subscriptions without real Razorpay credentials');
    logger.info('   ✓ Set USE_MOCK_RAZORPAY=true or leave credentials empty');
    logger.info('');
    logger.info('📝 FOR PRODUCTION (when Razorpay credentials are available):');
    logger.info('   1. Create corresponding plans in Razorpay Dashboard');
    logger.info('   2. Update razorpayPlanId in the prices table with real IDs');
    logger.info('   3. Set up webhook endpoint in Razorpay Dashboard');
    logger.info('   4. Set USE_MOCK_RAZORPAY=false in .env');
    logger.info('   5. Configure RAZORPAY_* environment variables with real credentials');
    logger.info('');

    process.exit(0);
  } catch (error) {
    logger.error('❌ Error seeding subscription plans:', error);
    process.exit(1);
  }
}

// Run the seed
seedSubscriptionPlans();
