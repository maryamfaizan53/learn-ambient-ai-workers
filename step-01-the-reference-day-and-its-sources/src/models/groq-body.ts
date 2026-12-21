// Step 43: one request body for Groq's chat API. gpt-oss and Qwen 3 models think before they answer, and that
// thinking counts against max_tokens: with 400 tokens the answer came back cut off or empty ("not valid JSON
// lessons", 17 Dec 2026). So they get a bigger budget: gpt-oss with low reasoning effort, Qwen with its thinking
// hidden from the answer. Other models keep a small budget.
export function groqBody(model: string, system: string, user: string) {
  const gptOss = model.startsWith("openai/gpt-oss");
  const qwen = model.startsWith("qwen/");
  return {
    model, temperature: qwen ? 0.6 : 0, max_tokens: gptOss || qwen ? 2000 : 600,
    ...(gptOss ? { reasoning_effort: "low" } : {}),
    ...(qwen ? { reasoning_format: "hidden" } : {}),
    messages: [{ role: "system", content: system }, { role: "user", content: user }],
  };
}
