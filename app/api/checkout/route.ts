import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createClient } from '@/utils/supabase/server';
import { activeStripePriceId, getSiteSettings } from '@/lib/settings';

// Initialize the Stripe server SDK
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-06-24.dahlia',
});

export async function POST(request: Request) {
  try {
    // 1. Verify the user is securely logged in via Supabase
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user || !user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Ask Stripe to build a secure checkout window
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription', // Change to 'payment' if it was a one-time fee
      line_items: [
        {
          price: activeStripePriceId(await getSiteSettings()),
          quantity: 1,
        },
      ],
      // 3. Where to send the user after they pay (or cancel)
      success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?success=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?canceled=true`,
      
      // 4. CRITICAL: Pass the user's data so the Webhook knows who paid later!
      customer_email: user.email,
      client_reference_id: user.id, 
    });

    // 5. Send the secure Stripe URL back to the frontend
    return NextResponse.json({ url: session.url });
    
  } catch (error: any) {
    console.error("Stripe Checkout Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}