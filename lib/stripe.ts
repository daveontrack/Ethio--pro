import Stripe from "stripe";
import { env } from "./env";

if (!env.STRIPE_SECRET_KEY.startsWith("sk_test_")) {
  throw new Error(
    "STRIPE_SECRET_KEY must be a Stripe test key (sk_test_...). EthioERP Pro is configured for Stripe test mode only."
  );
}

export const stripe = new Stripe(env.STRIPE_SECRET_KEY, {});
