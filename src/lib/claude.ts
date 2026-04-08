import Anthropic from "@anthropic-ai/sdk";
import { prisma } from "@/lib/prisma";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

export async function suggestReply(
  clinicId: string,
  conversationId: string
): Promise<string> {
  const [aiConfig, messages] = await Promise.all([
    prisma.aIConfig.findUnique({ where: { clinicId } }),
    prisma.message.findMany({
      where: { conversationId },
      orderBy: { timestamp: "desc" },
      take: 20,
      include: { senderUser: { select: { name: true } } },
    }),
  ]);

  if (!aiConfig?.isEnabled) {
    throw new Error("IA não está habilitada para esta clínica");
  }

  const chronological = messages.reverse();

  const anthropicMessages: Anthropic.MessageParam[] = chronological.map((msg) => ({
    role: msg.direction === "INBOUND" ? "user" : "assistant",
    content: msg.content ?? "[mídia]",
  }));

  // Ensure last message is from user for a valid suggestion context
  if (anthropicMessages.length === 0 || anthropicMessages[anthropicMessages.length - 1].role !== "user") {
    return "Olá! Como posso ajudar?";
  }

  const response = await anthropic.messages.create({
    model: aiConfig.model,
    max_tokens: aiConfig.maxTokens,
    system: aiConfig.systemPrompt,
    messages: anthropicMessages,
  });

  const textBlock = response.content.find((b) => b.type === "text");
  return textBlock?.text ?? "";
}
