// Decode Responses API SSE across arbitrary network chunk boundaries.
export async function readTextStream(body, onDelta) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let completed = false;
  function handleEvent(event) {
    const data = event
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");
    if (!data || data === "[DONE]") return;
    const value = JSON.parse(data);
    if (
      value.type === "response.output_text.delta" ||
      value.type === "response.refusal.delta"
    )
      onDelta(value.delta);
    if (value.type === "response.completed") completed = true;
    if (
      ["error", "response.failed", "response.incomplete"].includes(value.type)
    )
      throw new Error("The answer was interrupted. Please try again.");
  }
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += done
        ? decoder.decode()
        : decoder.decode(value, { stream: true });
      buffer = buffer.replace(/\r\n/g, "\n");
      let end;
      while ((end = buffer.indexOf("\n\n")) >= 0) {
        handleEvent(buffer.slice(0, end));
        buffer = buffer.slice(end + 2);
      }
      if (completed) break;
      if (done) {
        if (buffer.trim()) handleEvent(buffer);
        break;
      }
    }
    if (!completed)
      throw new Error(
        "The connection ended before the answer was complete. Please try again.",
      );
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
