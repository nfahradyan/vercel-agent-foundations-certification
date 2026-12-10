"use client";

import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { WorkflowChatTransport } from "@ai-sdk/workflow/client";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import {
  ProductSearchResultsUI,
  ProductDetailsUI,
  CategoriesUI,
  ReturnOrderUI,
} from "@/components/generative-ui/product-tools-ui";
import { Package } from "lucide-react";

const SHOPPING_SUGGESTIONS = [
  "Show me all store categories",
  "Find cups and mugs",
  "What apparel is in stock?",
  "I'd like to return order ord_12345",
];

export function AgentChat() {
  const [input, setInput] = useState("");

  const { messages, sendMessage, status } = useChat({
    transport: new WorkflowChatTransport({
      api: "/api/chat",
    }),
  });

  const handleSubmit = (msg: PromptInputMessage) => {
    if (msg.text.trim()) {
      sendMessage({ text: msg.text });
      setInput("");
    }
  };

  const handleSuggestionClick = (suggestionText: string) => {
    sendMessage({ text: suggestionText });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Conversation className="flex-1">
        <ConversationContent>
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={<Package className="h-8 w-8" />}
              title="How can I help you today?"
              description="Ask me about products, catalog recommendations, or order returns."
            />
          ) : (
            messages.map((message) => (
              <Message key={message.id} from={message.role}>
                <MessageContent>
                  {message.parts.map((part, index) => {
                    if (part.type === "text") {
                      return (
                        <MessageResponse key={index}>
                          {part.text}
                        </MessageResponse>
                      );
                    }

                    const toolPart = part as {
                      type: string;
                      toolName?: string;
                      state: string;
                      input?: any;
                      output?: any;
                      errorText?: string;
                    };

                    const toolName =
                      toolPart.toolName ||
                      (toolPart.type.startsWith("tool-")
                        ? toolPart.type.slice(5)
                        : null);

                    if (toolName === "searchProducts") {
                      return (
                        <ProductSearchResultsUI
                          key={index}
                          state={toolPart.state}
                          input={toolPart.input}
                          output={toolPart.output}
                          errorText={toolPart.errorText}
                        />
                      );
                    }

                    if (toolName === "getProductDetails") {
                      return (
                        <ProductDetailsUI
                          key={index}
                          state={toolPart.state}
                          input={toolPart.input}
                          output={toolPart.output}
                          errorText={toolPart.errorText}
                        />
                      );
                    }

                    if (toolName === "getAllCategories") {
                      return (
                        <CategoriesUI
                          key={index}
                          state={toolPart.state}
                          output={toolPart.output}
                          errorText={toolPart.errorText}
                          onSelectCategory={(slug) =>
                            sendMessage({
                              text: `Show me products in category ${slug}`,
                            })
                          }
                        />
                      );
                    }

                    if (toolName === "returnOrder") {
                      return (
                        <ReturnOrderUI
                          key={index}
                          state={toolPart.state}
                          input={toolPart.input}
                          output={toolPart.output}
                          errorText={toolPart.errorText}
                        />
                      );
                    }

                    return null;
                  })}
                </MessageContent>
              </Message>
            ))
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="flex flex-col gap-2 border-t p-3">
        {messages.length === 0 && (
          <Suggestions>
            {SHOPPING_SUGGESTIONS.map((s) => (
              <Suggestion
                key={s}
                suggestion={s}
                onClick={handleSuggestionClick}
              />
            ))}
          </Suggestions>
        )}

        <PromptInput onSubmit={handleSubmit}>
          <PromptInputBody>
            <PromptInputTextarea
              value={input}
              onChange={(e) => setInput(e.currentTarget.value)}
              placeholder="Ask about products or returns…"
            />
          </PromptInputBody>
          <PromptInputFooter>
            <PromptInputTools />
            <PromptInputSubmit
              status={status === "streaming" ? "streaming" : "ready"}
              disabled={!input.trim() || status === "streaming"}
            />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}
