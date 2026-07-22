import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { prisma } from '@/lib/prisma';

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-06-24.dahlia', 
});

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature') as string;

  let event: Stripe.Event;

  // 1. Verify the webhook signature
  try {
    event = stripe.webhooks.constructEvent(
      body, 
      signature, 
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  // 2. Handle the successful payment
  // 2. Handle the successful payment
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    
    const userId = session.client_reference_id;
    const stripeCustomerId = session.customer as string;
    
    // Grab the exact email from the Stripe session
    const customerEmail = session.customer_details?.email || session.customer_email;

    if (customerEmail) {
      try {
        // 3. Search and update by EMAIL instead of ID
        await prisma.user.upsert({
          where: { email: customerEmail }, 
          update: {
            plan: 'pro',
            stripe_customer_id: stripeCustomerId,
          },
          create: {
            id: userId || 'fallback-id', 
            email: customerEmail, 
            plan: 'pro',
            stripe_customer_id: stripeCustomerId,
          },
        });
        console.log(`✅ Successfully upgraded user ${customerEmail} to Pro!`);
      } catch (dbError) {
        console.error('Error updating user in database:', dbError);
        return NextResponse.json({ error: 'Database update failed' }, { status: 500 });
      }
    }
  }

  // 4. Return a 200 response to acknowledge receipt
  return NextResponse.json({ received: true });
}