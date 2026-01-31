# Stripe Integration Setup Guide

## ✅ Completed Setup

1. **API Keys Added** - Stripe keys are in `.env.local`
2. **Pricing Page** - Available at `/pricing`
3. **Checkout Flow** - Integrated with Stripe Checkout
4. **Email Usage Tracking** - Tracks emails per user per month
5. **Limit Enforcement** - Blocks email generation when limit reached
6. **Subscription Management** - Available in Settings page

## 🔧 Required: Webhook Setup

To complete the integration, you need to set up Stripe webhooks:

### Step 1: Get Your Webhook Secret

1. Go to https://dashboard.stripe.com/test/webhooks
2. Click **"Add endpoint"**
3. Enter your webhook URL:
   - **Local development**: Use Stripe CLI (see below)
   - **Production**: `https://yourdomain.com/api/stripe/webhook`
4. Select these events to listen for:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
5. Copy the **Signing secret** (starts with `whsec_`)

### Step 2: Add Webhook Secret to .env.local

```bash
STRIPE_WEBHOOK_SECRET=whsec_YOUR_SECRET_HERE
```

### Step 3: Local Development Setup (Optional)

For local testing, use Stripe CLI:

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

This will give you a webhook secret starting with `whsec_` - add it to `.env.local`

## 📋 Pricing Structure

- **Free**: $0/month - 10 emails
- **Pro**: $5/month - 200 emails  
- **Unlimited**: $15/month - Unlimited emails

## 🎯 Features Implemented

✅ Pricing page with 3 tiers
✅ Stripe Checkout integration
✅ Email usage tracking (resets monthly)
✅ Limit enforcement before email generation
✅ Subscription management in Settings
✅ Billing portal for customers
✅ Webhook handler for subscription events
✅ Automatic plan downgrade on cancellation

## 🚀 Next Steps

1. Set up webhook endpoint in Stripe dashboard
2. Add webhook secret to `.env.local`
3. Test the checkout flow
4. Verify webhook events are being received

## 📝 API Routes Created

- `/api/stripe/create-checkout` - Creates checkout session
- `/api/stripe/webhook` - Handles subscription events
- `/api/stripe/subscription` - Gets user subscription
- `/api/stripe/create-portal` - Creates billing portal session
- `/api/email/usage` - Gets email usage stats


