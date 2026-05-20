import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type BillingInterval = "monthly" | "annual";
type StudentPlan = "pro_student" | "premium_ai_coach" | "family";

type CheckoutRequest = {
  plan?: StudentPlan;
  interval?: BillingInterval;
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PLAN_PRICE_ENV: Record<StudentPlan, Record<BillingInterval, string>> = {
  pro_student: {
    monthly: "STRIPE_PRICE_PRO_STUDENT_MONTHLY",
    annual: "STRIPE_PRICE_PRO_STUDENT_ANNUAL",
  },
  premium_ai_coach: {
    monthly: "STRIPE_PRICE_PREMIUM_AI_COACH_MONTHLY",
    annual: "STRIPE_PRICE_PREMIUM_AI_COACH_ANNUAL",
  },
  family: {
    monthly: "STRIPE_PRICE_FAMILY_MONTHLY",
    annual: "STRIPE_PRICE_FAMILY_ANNUAL",
  },
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: CORS_HEADERS });
  }

  try {
    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!stripeSecretKey) return jsonError("Missing STRIPE_SECRET_KEY.", 500);
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonError("Supabase function secrets are missing.", 500);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return jsonError("Unauthorized", 401);

    const body = (await req.json()) as CheckoutRequest;
    const plan = body.plan;
    const interval = body.interval ?? "monthly";
    if (!plan || !PLAN_PRICE_ENV[plan]) return jsonError("Unsupported subscription plan.", 400);
    if (interval !== "monthly" && interval !== "annual") {
      return jsonError("Unsupported billing interval.", 400);
    }

    const priceEnvName = PLAN_PRICE_ENV[plan][interval];
    const priceId = Deno.env.get(priceEnvName);
    if (!priceId) return jsonError(`Missing ${priceEnvName}.`, 500);

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);
    if (authError || !user?.email) return jsonError("Unauthorized", 401);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id,full_name,stripe_customer_id")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError) throw profileError;

    const customerId = await resolveStripeCustomer({
      stripeSecretKey,
      existingCustomerId: profile?.stripe_customer_id,
      email: user.email,
      name: profile?.full_name,
      userId: user.id,
    });

    if (customerId !== profile?.stripe_customer_id) {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ stripe_customer_id: customerId })
        .eq("id", user.id);
      if (updateError) throw updateError;
    }

    const origin = req.headers.get("origin") ?? Deno.env.get("SITE_URL") ?? "http://localhost:5173";
    const checkout = await stripeRequest<Record<string, unknown>>(
      stripeSecretKey,
      "checkout/sessions",
      {
        mode: "subscription",
        customer: customerId,
        client_reference_id: user.id,
        success_url: `${origin}/dashboard?checkout=success&plan=${plan}`,
        cancel_url: `${origin}/dashboard?checkout=cancelled`,
        "line_items[0][price]": priceId,
        "line_items[0][quantity]": "1",
        "metadata[user_id]": user.id,
        "metadata[plan]": plan,
        "metadata[interval]": interval,
        "subscription_data[metadata][user_id]": user.id,
        "subscription_data[metadata][plan]": plan,
        "subscription_data[metadata][interval]": interval,
      },
    );

    const checkoutUrl = String(checkout.url ?? "");
    const checkoutId = String(checkout.id ?? "");
    if (!checkoutUrl || !checkoutId) throw new Error("Stripe did not return a checkout URL.");

    return json({
      url: checkoutUrl,
      session_id: checkoutId,
      customer_id: customerId,
    });
  } catch (error) {
    console.error(error);
    return jsonError(error instanceof Error ? error.message : "Internal server error.", 500);
  }
});

async function resolveStripeCustomer(input: {
  stripeSecretKey: string;
  existingCustomerId?: string | null;
  email: string;
  name?: string | null;
  userId: string;
}) {
  if (input.existingCustomerId) {
    const existing = await stripeRequest<Record<string, unknown>>(
      input.stripeSecretKey,
      `customers/${input.existingCustomerId}`,
      undefined,
      "GET",
    ).catch(() => null);
    if (existing && !existing.deleted) return input.existingCustomerId;
  }

  const customers = await stripeRequest<{ data?: Array<{ id?: string }> }>(
    input.stripeSecretKey,
    `customers?email=${encodeURIComponent(input.email)}&limit=1`,
    undefined,
    "GET",
  );
  const matchingCustomerId = customers.data?.[0]?.id;
  if (matchingCustomerId) return matchingCustomerId;

  const customer = await stripeRequest<Record<string, unknown>>(
    input.stripeSecretKey,
    "customers",
    {
      email: input.email,
      name: input.name ?? input.email,
      "metadata[user_id]": input.userId,
      "metadata[source]": "qip_study",
    },
  );
  const createdCustomerId = String(customer.id ?? "");
  if (!createdCustomerId) throw new Error("Stripe did not return a customer ID.");
  return createdCustomerId;
}

async function stripeRequest<T>(
  stripeSecretKey: string,
  path: string,
  params?: Record<string, string>,
  method = "POST",
): Promise<T> {
  const init: RequestInit = {
    method,
    headers: {
      Authorization: `Bearer ${stripeSecretKey}`,
    },
  };

  let url = `https://api.stripe.com/v1/${path}`;
  if (method !== "GET") {
    init.headers = {
      ...init.headers,
      "Content-Type": "application/x-www-form-urlencoded",
    };
    init.body = new URLSearchParams(params ?? {}).toString();
  } else if (params && Object.keys(params).length) {
    url += `?${new URLSearchParams(params).toString()}`;
  }

  const response = await fetch(url, init);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error?.message === "string" ? data.error.message : "Stripe request failed.";
    throw new Error(message);
  }
  return data as T;
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

function jsonError(message: string, status: number) {
  return json({ error: message }, status);
}
