import "dotenv/config";

const getGeminiAPIResponse = async (messages) => {
  try {
    // 1. Extract the System Prompt (if any)
    // Gemini handles system instructions in a separate field, not in the 'contents' array.
    const systemMessage = messages.find((m) => m.role === "system");
    const conversation = messages.filter((m) => m.role !== "system");

    // 2. Format the Chat History
    const contents = conversation.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    // 3. Construct the Body
    const body = {
      contents: contents,
      // Add System Instruction if it exists
      ...(systemMessage && {
        system_instruction: {
          parts: [{ text: systemMessage.content }],
        },
      }),
    };

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );

    const data = await response.json();

    // 4. Detailed Error Logging
    if (!response.ok) {
      console.error("Gemini API Error:", JSON.stringify(data, null, 2));
      return `Error: ${data.error?.message || response.statusText}`;
    }

    // 5. Safe Response Parsing
    // Sometimes 'candidates' is empty if the AI refuses to answer (Safety Filters)
    const candidate = data?.candidates?.[0];
    const text = candidate?.content?.parts?.[0]?.text;
    const finishReason = candidate?.finishReason;

    if (!text && finishReason) {
      console.warn("AI blocked response. Reason:", finishReason);
      return "I cannot answer that due to safety guidelines.";
    }

    return text || "No response generated.";

  } catch (err) {
    console.error("Network/Server Error:", err);
    return "Error contacting AI";
  }
};

export default getGeminiAPIResponse;