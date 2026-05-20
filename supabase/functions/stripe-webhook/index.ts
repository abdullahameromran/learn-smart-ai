import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type StripeEvent = {
  id: string;
  type: string;
  data: {
    object: Record<string, unknown>;
  };
};

const PLAN_VALUES = new Set(["free", "pro_student", "premium_ai_coach", "family", "enterprise"]);

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!webhookSecret) return jsonError("Missing STRIPE_WEBHOOK_SECRET.", 500);
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonError("Supabase function secrets are missing.", 500);
    }

    const rawBody = await req.text();
    const signature = req.headers.get("stripe-signature") ?? "";
    const verified = await verifyStripeSignature(rawBody, signature, webhookSecret);
    if (!verified) return jsonError("Invalid Stripe signature.", 400);

    const event = JSON.parse(rawBody) as StripeEvent;
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    if (event.type === "checkout.session.completed") {
      await handleCheckoutCompleted(supabase, event);
    }

    if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      await handleSubscriptionEvent(supabase, event);
    }

    return json({ received: true });
  } catch (error) {
    console.error(error);
    return jsonError(error instanceof Error ? error.message : "Webhook failed.", 500);
  }
});

async function handleCheckoutCompleted(
  supabase: ReturnType<typeof createClient>,
  event: StripeEvent,
) {
  const session = event.data.object;
  const metadata = asRecord(session.metadata);
  const userId = stringValue(metadata.user_id) || stringValue(session.client_reference_id);
  const plan = normalizePlan(metadata.plan);
  if (!userId || !plan) return;

  const customerId = stringValue(session.customer);
  const subscriptionId = stringValue(session.subscription);

  await supabase
    .from("profiles")
    .update({
      subscription_plan: plan,
      subscription_status: "active",
      stripe_customer_id: customerId || null,
      stripe_subscription_id: subscriptionId || null,
    })
    .eq("id", userId);

  await recordEvent(supabase, event, userId, plan, "active");
}

async function handleSubscriptionEvent(
  supabase: ReturnType<typeof createClient>,
  event: StripeEvent,
) {
  const subscription = event.data.object;
  const metadata = asRecord(subscription.metadata);
  const customerId = stringValue(subscription.customer);
  const subscriptionId = stringValue(subscription.id);
  const status = stringValue(subscription.status) || "unknown";
  const periodEnd = numberValue(subscription.current_period_end);
  const plan =
    event.type === "customer.subscription.deleted" ? "free" : normalizePlan(metadata.plan);

  let userId = stringValue(metadata.user_id);
  if (!userId && customerId) {
    const { data } = await supabase
      .from("profiles")
      .select("id")
      .eq("stripe_customer_id", customerId)
      .maybeSingle();
    userId = data?.id;
  }
  if (!userId) return;

  const nextPlan = plan ?? "free";
  await supabase
    .from("profiles")
    .update({
      subscription_plan: nextPlan,
      subscription_status: event.type === "customer.subscription.deleted" ? "canceled" : status,
      stripe_customer_id: customerId || null,
      stripe_subscription_id: subscriptionId || null,
      subscription_current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    })
    .eq("id", userId);

  await recordEvent(supabase, event, userId, nextPlan, status);
}

async function recordEvent(
  supabase: ReturnType<typeof createClient>,
  event: StripeEvent,
  userId: string,
  plan: string,
  status: string,
) {
  await supabase.from("subscription_events").upsert(
    {
      user_id: userId,
      stripe_event_id: event.id,
      plan,
      status,
      payload: event,
    },
    { onConflict: "stripe_event_id" },
  );
}

async function verifyStripeSignature(rawBody: string, header: string, secret: string) {
  const parts = Object.fromEntries(
    header.split(",").map((part) => {
      const [key, value] = part.split("=");
      return [key, value];
    }),
  );
  const timestamp = parts.t;
  const signature = parts.v1;
  if (!timestamp || !signature) return false;

  const payload = `${timestamp}.${rawBody}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return timingSafeEqual(toHex(digest), signature);
}

function timingSafeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let result = 0;
  for (let index = 0; index < left.length; index += 1) {
    result |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return result === 0;
}

function toHex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function asRecord(value: unknown) {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function numberValue(value: unknown) {
  return typeof value === "number" ? value : null;
}

function normalizePlan(value: unknown) {
  if (typeof value !== "string") return null;
  return PLAN_VALUES.has(value) ? value : null;
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function jsonError(message: string, status: number) {
  return json({ error: message }, status);
}
