import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  type UIMessage,
} from "ai";
import { createModelCallToUIChunkTransform } from "@ai-sdk/workflow";
import { start } from "workflow/api";
import { adminChatWorkflow } from "@/lib/workflows/admin-chat-flow";
import { readPersistentMemory } from "@/lib/tools";

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  const modelMessages = await convertToModelMessages(messages);

  const savedMemory = await readPersistentMemory();
  const run = await start(adminChatWorkflow, [modelMessages, savedMemory]);

  return createUIMessageStreamResponse({
    stream: run.readable.pipeThrough(createModelCallToUIChunkTransform()),
    headers: {
      "x-workflow-run-id": run.runId,
    },
  });
}
