import "dotenv/config";
if (!process.env.GROQ_API_KEY) { console.error("GROQ_API_KEY is missing."); process.exitCode = 1; }
else {
  try {
    const response = await fetch("https://api.groq.com/openai/v1/models", { headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}` }, signal: AbortSignal.timeout(15000) });
    if (!response.ok) { console.error(`AI model check failed with HTTP ${response.status}.`); process.exitCode = 1; }
    else { const payload = await response.json(); const names = (payload.data || []).map((model) => model.id); const current = process.env.GROQ_MODEL || "qwen/qwen3.8-27b"; console.log(JSON.stringify({ configuredModel: current, available: names.includes(current), suggestedAvailableModel: ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "llama-3.1-8b-instant"].find((name) => names.includes(name)) || null })); }
  } catch { console.error("Could not reach the AI model endpoint."); process.exitCode = 1; }
}
