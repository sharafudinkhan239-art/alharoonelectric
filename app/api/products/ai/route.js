import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const { name } = await request.json();

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return NextResponse.json(
        { success: false, error: "Product name is required" },
        { status: 400 },
      );
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "Groq API key not configured" },
        { status: 500 },
      );
    }

    const prompt = `You are an expert product catalog assistant. Given the product name "${name.trim()}", suggest realistic default values for an electrical/electronics store inventory.

Return ONLY a JSON object with these exact keys:
- price: a number (suggested selling price in the local currency, 2 decimals)
- qty: a whole number (suggested initial stock quantity)
- details: a short product description string (1-2 sentences)

No markdown fences, no extra text, just raw JSON.`;

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "qwen/qwen3.8-27b",
        temperature: 0.4,
        max_tokens: 300,
        messages: [
          { role: "system", content: "You output only raw JSON, no markdown." },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Groq API error (${res.status}): ${errBody}`);
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content || "{}";

    let parsed = {};
    try {
      parsed = JSON.parse(content);
    } catch {
      // Fallback: extract JSON object from text
      const match = content.match(/\{[\s\S]*\}/);
      parsed = match ? JSON.parse(match[0]) : {};
    }

    return NextResponse.json({
      success: true,
      price: parsed.price ?? "",
      qty: parsed.qty ?? "",
      details: parsed.details ?? "",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch product suggestions" },
      { status: 500 },
    );
  }
}
