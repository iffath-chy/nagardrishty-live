
import Groq from "groq-sdk";

const apiKey = process.env.GROQ_API_KEY;

export const GROQ_MODEL =
process.env.GROQ_MODEL || "qwen/qwen3.8-27b";

export function getGroqClient() {
if (!apiKey) {
    const error = new Error("GROQ_API_KEY is not configured.");
    error.status = 503;
    throw error;
}

return new Groq({ apiKey });
}
