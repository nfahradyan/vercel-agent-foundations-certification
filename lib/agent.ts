import { ToolLoopAgent } from "ai";
import { shoppingTools, adminTools } from "@/lib/tools";
import { SHOPPING_AGENT_INSTRUCTIONS } from "@/lib/workflows/chat-flow";
import { ADMIN_AGENT_INSTRUCTIONS } from "@/lib/workflows/admin-chat-flow";

export const shoppingAgent = new ToolLoopAgent({
  model: "openai/gpt-4o",
  instructions: SHOPPING_AGENT_INSTRUCTIONS,
  tools: shoppingTools,
});

export const adminAgent = new ToolLoopAgent({
  model: "openai/gpt-4o",
  instructions: ADMIN_AGENT_INSTRUCTIONS,
  tools: adminTools,
});
