// Written by npm run build:qualified from evals/qualification/records/. Don't edit by hand.
import type { Provider } from "../models/catalog.ts";

export const QUALIFIED: { provider: Provider; modelId: string; duty: string; date: string }[] = [
  {
    "provider": "groq-gateway",
    "modelId": "openai/gpt-oss-120b",
    "duty": "classify-events",
    "date": "2026-12-25"
  },
  {
    "provider": "workers-ai",
    "modelId": "@cf/openai/gpt-oss-120b",
    "duty": "classify-events",
    "date": "2026-12-25"
  },
  {
    "provider": "groq-gateway",
    "modelId": "openai/gpt-oss-120b",
    "duty": "morning-brief",
    "date": "2026-12-25"
  },
  {
    "provider": "workers-ai",
    "modelId": "@cf/openai/gpt-oss-120b",
    "duty": "morning-brief",
    "date": "2026-12-24"
  },
  {
    "provider": "groq-gateway",
    "modelId": "openai/gpt-oss-120b",
    "duty": "watch-bills",
    "date": "2026-12-25"
  },
  {
    "provider": "workers-ai",
    "modelId": "@cf/openai/gpt-oss-120b",
    "duty": "watch-bills",
    "date": "2026-12-24"
  },
  {
    "provider": "workers-ai",
    "modelId": "@cf/openai/gpt-oss-20b",
    "duty": "watch-bills",
    "date": "2026-12-24"
  }
];
