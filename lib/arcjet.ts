import arcjet, { slidingWindow, shield, request } from "@arcjet/next";
import { env } from "./env";

const aj = arcjet({
  key: env.ARCJET_KEY,
  characteristics: ["ip"],
  rules: [
    shield({ mode: "LIVE" }),
    slidingWindow({
      mode: "LIVE",
      interval: 60,
      max: 40,
    }),
  ],
});

export async function rateLimit(identifier: string, _max: number = 40) {
  const req = await request();
  const decision = await aj.protect({ ...req, ip: identifier }, { ip: identifier });

  return {
    allowed: decision.isAllowed(),
    reason: decision.reason,
  };
}

export async function protectEndpoint(identifier: string) {
  const req = await request();
  const decision = await aj.protect({ ...req, ip: identifier }, { ip: identifier });

  return {
    allowed: decision.isAllowed(),
    reason: decision.reason,
  };
}

export { aj };
