import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import { sendCreditsPurchasedEmail, sendSubscriptionPurchasedEmail } from '@/lib/email';
import { syncSubscription } from '@/lib/subscriptions';
import { sendServerEvent } from '@/lib/analytics-server';

export const dynamic = 'force-dynamic'; // Prevent Next.js from caching the raw body

export async function POST(req: Request) {
  console.log('--- STRIPE WEBHOOK RECEIVED (Dynamic Route) ---');
  let body: string;
  try {
    body = await req.text();
    console.log(`Webhook Body parsed, length: ${body.length}`);
  } catch (err: any) {
    console.error('Failed to parse webhook body:', err.message);
    return new NextResponse(`Body Parse Error: ${err.message}`, { status: 400 });
  }

  const signature = (await headers()).get('Stripe-Signature') as string;
  console.log(`Stripe-Signature header present: ${!!signature}`);

  if (!signature) {
    console.error('Missing Stripe-Signature header');
    return new NextResponse('Missing signature', { status: 400 });
  }

  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.error('Missing STRIPE_WEBHOOK_SECRET environment variable. Please configure it in .env.local');
    return new NextResponse('Server configuration error: Webhook secret missing', { status: 500 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
    console.log(`Webhook event constructed successfully. Type: ${event.type}`);
  } catch (error: any) {
    console.error('Stripe Webhook signature verification failed:', error.message);
    return new NextResponse(`Webhook Error: ${error.message}`, { status: 400 });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  
  // Use Service Role Key to bypass RLS and update user data
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  if (event.type === 'checkout.session.completed') {
    const userId = session.metadata?.userId;
    const creditsRaw = session.metadata?.credits;
    const creditsAdded = parseInt(creditsRaw || '0');
    const planType = session.metadata?.planType;
    const planName = session.metadata?.planName;

    // 🔍 DEBUG: Log full metadata so we can trace issues in Vercel logs
    console.log('=== WEBHOOK DEBUG ===');
    console.log('session.id:', session.id);
    console.log('session.metadata:', JSON.stringify(session.metadata, null, 2));
    console.log('Parsed → userId:', userId, '| planType:', planType, '| planName:', planName, '| creditsRaw:', creditsRaw, '| creditsAdded:', creditsAdded);
    console.log('====================');

    if (userId) {
      console.log(`Processing payment for user: ${userId}, Plan: ${planType}, Credits: ${creditsAdded}`);
      
      try {
        if (planType === 'subscription') {
          const subscriptionId =
            typeof session.subscription === 'string' ? session.subscription : session.subscription?.id;

          if (!subscriptionId) {
            console.error(`Checkout ${session.id} is a subscription but has no subscription id`);
            return new NextResponse('Missing subscription', { status: 500 });
          }

          const result = await syncSubscription(subscriptionId, userId);
          if (!result.ok) {
            return new NextResponse('Error saving subscription', { status: 500 });
          }
          console.log(`Successfully activated subscription for user ${userId}`);

          // Send subscription confirmation email
          try {
            const { data: userData } = await supabase.auth.admin.getUserById(userId);
            if (userData?.user?.email && result.periodEnd) {
              const userName = userData.user.user_metadata?.name || 'there';
              await sendSubscriptionPurchasedEmail(userData.user.email, userName === 'there' ? '' : userName, result.periodEnd, session.amount_total ?? undefined);
            }
          } catch (emailErr) {
            console.error('Failed to send subscription email (non-blocking):', emailErr);
          }
        } else if (creditsAdded > 0) {
          // Handle One-Time Credits Purchase
          // Check if user has credits record
          const { data: existingCredits, error: creditsFetchError } = await supabase
            .from('user_credits')
            .select('credits')
            .eq('user_id', userId)
            .single();

          if (creditsFetchError && creditsFetchError.code !== 'PGRST116') {
            console.error('Error fetching credits:', JSON.stringify(creditsFetchError, null, 2));
            return new NextResponse('Error fetching credits', { status: 500 });
          }

          if (existingCredits) {
            // Update existing credits
            const { error: updateError } = await supabase
              .from('user_credits')
              .update({ credits: existingCredits.credits + creditsAdded })
              .eq('user_id', userId);

            if (updateError) {
              console.error('Error updating credits:', JSON.stringify(updateError, null, 2));
              return new NextResponse('Error updating credits', { status: 500 });
            }
          } else {
            // Create new credits record
            const { error: insertError } = await supabase
              .from('user_credits')
              .insert({
                user_id: userId,
                credits: creditsAdded
              });

            if (insertError) {
              console.error('Error creating credits record:', JSON.stringify(insertError, null, 2));
              return new NextResponse('Error creating credits record', { status: 500 });
            }
          }
          console.log(`Successfully added ${creditsAdded} credits for user ${userId}`);

          // Send credits purchased email
          try {
            const { data: userData } = await supabase.auth.admin.getUserById(userId);
            if (userData?.user?.email) {
              const userName = userData.user.user_metadata?.name || 'there';
              await sendCreditsPurchasedEmail(userData.user.email, userName === 'there' ? '' : userName, creditsAdded, {
                amountCents: session.amount_total || 0,
                left: (existingCredits?.credits ?? 0) + creditsAdded,
              });
            }
          } catch (emailErr) {
            console.error('Failed to send credits email (non-blocking):', emailErr);
          }
        }

        // Also update payments table for the record
        const amountTotal = session.amount_total || 0;
        const currency = session.currency || 'usd';
        
        const { error: paymentError } = await supabase
          .from('payments')
          .insert({
            user_id: userId,
            stripe_session_id: session.id,
            amount_cents: amountTotal,
            currency: currency,
            status: 'success'
          });

        if (paymentError) {
           console.error('Error inserting into payments table:', JSON.stringify(paymentError, null, 2));
           // NOTE: We don't return 500 here to avoid making Stripe retry if the main logic (credits/sub) succeeded.
        }

        // GA4 conversion. Only the first checkout counts; renewals are not new purchases.
        await sendServerEvent(
          session.metadata?.gaClientId,
          'purchase',
          {
            transaction_id: session.id,
            value: amountTotal / 100,
            currency: currency.toUpperCase(),
            items: [{ item_id: planType || 'unknown', item_name: planName || 'Credit Pack', quantity: 1 }],
          },
          session.metadata?.gaSessionId
        );

      } catch (err: any) {
        console.error('Unexpected error processing webhook:', err.message || err);
        return new NextResponse('Internal Server Error', { status: 500 });
      }
    }
  }

  // Renewals, cancellations and failed payments. Each one re-reads the subscription
  // from Stripe, so the order these arrive in doesn't matter.
  if (
    event.type === 'invoice.paid' ||
    event.type === 'customer.subscription.updated' ||
    event.type === 'customer.subscription.deleted'
  ) {
    const subscriptionId =
      event.type === 'invoice.paid'
        ? subscriptionIdOf(event.data.object.parent?.subscription_details?.subscription)
        : event.data.object.id;

    if (subscriptionId) {
      try {
        const result = await syncSubscription(subscriptionId);
        // An unknown user means checkout.session.completed hasn't landed yet; it will sync then.
        if (!result.ok && result.reason === 'db-error') {
          return new NextResponse('Error saving subscription', { status: 500 });
        }
      } catch (err) {
        console.error(`Failed to sync subscription ${subscriptionId}:`, err);
        return new NextResponse('Internal Server Error', { status: 500 });
      }
    }
  }

  return new NextResponse(null, { status: 200 });
}

function subscriptionIdOf(value: string | Stripe.Subscription | null | undefined) {
  return typeof value === 'string' ? value : value?.id ?? null;
}
