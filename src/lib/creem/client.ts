import "server-only";
import { Creem, ServerProd, ServerTest } from "creem";
import { getPublicEnv } from "@/lib/env";
import { getServerEnv } from "@/lib/env.server";

export function createCreemClient(): Creem {
  const { CREEM_API_KEY } = getServerEnv();
  const { NEXT_PUBLIC_CREEM_TEST_MODE } = getPublicEnv();

  if (!CREEM_API_KEY) {
    throw new Error("Missing CREEM_API_KEY.");
  }

  return new Creem({
    apiKey: CREEM_API_KEY,
    server: NEXT_PUBLIC_CREEM_TEST_MODE ? ServerTest : ServerProd,
  });
}
