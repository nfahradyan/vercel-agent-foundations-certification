"use client";

import { useState } from "react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import {
  ProductSearchResultsUI,
  ProductDetailsUI,
  CategoriesUI,
} from "@/components/generative-ui/product-tools-ui";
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
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/format";
import type {
  SupportTicket,
  Return,
  StockEntry,
  ProductSalesRow,
  BackOfficeDateRangeMeta,
  BackOfficeStockMeta,
  BackOfficeSalesMeta,
} from "@/lib/types";
import {
  Terminal,
  Brain,
  LifeBuoy,
  RotateCcw,
  Boxes,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronRight,
  ShieldAlert,
  Calendar,
  User,
} from "lucide-react";

const ADMIN_SUGGESTIONS = [
  "Show me low-stock items",
  "What are our highest return-rate products?",
  "Summarize this week's revenue and sales",
  "Show open urgent support tickets",
  "Which top-selling items have low inventory?",
];

// ============================================================================
// Generative UI Parts for Store Admin Agent
// ============================================================================

function BashExecutionUI({
  state,
  input,
  output,
  errorText,
}: {
  state: string;
  input?: { command?: string };
  output?: { exitCode: number; stdout: string; stderr: string };
  errorText?: string;
}) {
  const [isExpanded, setIsExpanded] = useState(true);

  if (state === "input-streaming" || state === "input-available") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/40 p-3 font-mono text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span className="truncate">
          Computing in Vercel Sandbox: <span className="text-foreground">{input?.command}</span>
        </span>
      </div>
    );
  }

  const isSuccess = output?.exitCode === 0;

  return (
    <div className="my-2 overflow-hidden rounded-lg border border-border bg-card shadow-xs">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center justify-between border-b border-border/50 bg-secondary/40 px-3 py-2 text-left font-mono text-xs"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate font-semibold text-foreground">
            {input?.command || "bash script"}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge
            variant={isSuccess ? "secondary" : "destructive"}
            className="text-[10px] font-mono"
          >
            {isSuccess ? "exit 0" : `exit ${output?.exitCode ?? 1}`}
          </Badge>
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="max-h-60 overflow-x-auto overflow-y-auto bg-zinc-950 p-3 font-mono text-[11px] text-zinc-100 dark:bg-black">
          {errorText && <div className="text-rose-400">{errorText}</div>}
          {output?.stderr && (
            <div className="text-rose-400">{output.stderr}</div>
          )}
          {output?.stdout ? (
            <pre className="whitespace-pre-wrap">{output.stdout}</pre>
          ) : !output?.stderr && !errorText ? (
            <span className="text-zinc-500">(No output returned)</span>
          ) : null}
        </div>
      )}
    </div>
  );
}

function SaveMemoryUI({
  state,
  input,
  output,
  errorText,
}: {
  state: string;
  input?: { note?: string };
  output?: { success: boolean; savedNote?: string; error?: string };
  errorText?: string;
}) {
  if (state === "input-streaming" || state === "input-available") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/40 p-2.5 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-purple-500" />
        <span>Saving to persistent sandbox memory…</span>
      </div>
    );
  }

  if (state === "output-error" || output?.error || errorText || output?.success === false) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-2.5 text-xs text-destructive">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>Failed to save memory: {errorText || output?.error}</span>
      </div>
    );
  }

  return (
    <div className="my-1.5 flex items-center justify-between rounded-lg border border-purple-500/20 bg-purple-50/50 p-2.5 text-xs dark:bg-purple-950/20">
      <div className="flex items-center gap-2">
        <Brain className="h-4 w-4 text-purple-600 dark:text-purple-400" />
        <span className="font-medium text-foreground">
          Saved to Persistent Memory:{" "}
          <span className="italic text-muted-foreground">
            &quot;{output?.savedNote || input?.note}&quot;
          </span>
        </span>
      </div>
      <Badge
        variant="outline"
        className="border-purple-500/30 text-[10px] text-purple-700 dark:text-purple-300"
      >
        Memory Updated
      </Badge>
    </div>
  );
}

function SupportTicketsUI({
  state,
  output,
  errorText,
}: {
  state: string;
  output?: { tickets: SupportTicket[]; meta?: BackOfficeDateRangeMeta; error?: string };
  errorText?: string;
}) {
  if (state === "input-streaming" || state === "input-available") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>Fetching support tickets…</span>
      </div>
    );
  }

  if (state === "output-error" || output?.error || errorText) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{errorText || output?.error || "Failed to load support tickets."}</span>
      </div>
    );
  }

  if (output?.tickets) {
    const { tickets, meta } = output;

    return (
      <div className="my-2 space-y-2 rounded-lg border border-border bg-card p-3 shadow-xs">
        <div className="flex items-center justify-between border-b border-border/50 pb-2 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <LifeBuoy className="h-4 w-4 text-primary" />
            <span>Support Tickets ({tickets.length})</span>
          </div>
          {meta && (
            <span className="text-[11px] text-muted-foreground">
              {meta.from?.split("T")[0]} to {meta.to?.split("T")[0]}
            </span>
          )}
        </div>

        {tickets.length === 0 ? (
          <p className="py-2 text-center text-xs text-muted-foreground">
            No support tickets matching filters.
          </p>
        ) : (
          <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="flex flex-col gap-1 rounded-md border border-border/50 bg-secondary/30 p-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-foreground">
                    {t.subject}
                  </span>
                  <div className="flex items-center gap-1">
                    <Badge
                      variant={
                        t.priority === "urgent" || t.priority === "high"
                          ? "destructive"
                          : "outline"
                      }
                      className="text-[9px] uppercase"
                    >
                      {t.priority}
                    </Badge>
                    <Badge variant="secondary" className="text-[9px]">
                      {t.status}
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{t.customerEmail}</span>
                  <span>{t.assignee ? `@${t.assignee}` : "Unassigned"}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
}

function ReturnsHistoryUI({
  state,
  output,
  errorText,
}: {
  state: string;
  output?: { returns: Return[]; meta?: BackOfficeDateRangeMeta; error?: string };
  errorText?: string;
}) {
  if (state === "input-streaming" || state === "input-available") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>Loading returns history…</span>
      </div>
    );
  }

  if (state === "output-error" || output?.error || errorText) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{errorText || output?.error || "Failed to load returns."}</span>
      </div>
    );
  }

  if (output?.returns) {
    const { returns, meta } = output;

    return (
      <div className="my-2 space-y-2 rounded-lg border border-border bg-card p-3 shadow-xs">
        <div className="flex items-center justify-between border-b border-border/50 pb-2 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <RotateCcw className="h-4 w-4 text-primary" />
            <span>Returns History ({returns.length})</span>
          </div>
          {meta && (
            <span className="text-[11px] text-muted-foreground">
              {meta.from?.split("T")[0]} to {meta.to?.split("T")[0]}
            </span>
          )}
        </div>

        {returns.length === 0 ? (
          <p className="py-2 text-center text-xs text-muted-foreground">
            No return records found.
          </p>
        ) : (
          <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {returns.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-md border border-border/50 bg-secondary/30 p-2 text-xs"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-medium text-foreground">
                      {r.orderId}
                    </span>
                    <Badge variant="outline" className="text-[9px]">
                      {r.status}
                    </Badge>
                    {r.decision && (
                      <Badge
                        variant={r.decision === "approved" ? "secondary" : "destructive"}
                        className="text-[9px]"
                      >
                        {r.decision}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    Reason: {r.reason}
                  </div>
                </div>
                {r.refundAmount !== null && (
                  <span className="font-semibold text-foreground">
                    {formatPrice(r.refundAmount, "USD")}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
}

function InventoryStockUI({
  state,
  output,
  errorText,
}: {
  state: string;
  output?: { stock: StockEntry[]; meta?: BackOfficeStockMeta; error?: string };
  errorText?: string;
}) {
  if (state === "input-streaming" || state === "input-available") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>Loading inventory stock…</span>
      </div>
    );
  }

  if (state === "output-error" || output?.error || errorText) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{errorText || output?.error || "Failed to load inventory."}</span>
      </div>
    );
  }

  if (output?.stock) {
    const { stock, meta } = output;

    return (
      <div className="my-2 space-y-2 rounded-lg border border-border bg-card p-3 shadow-xs">
        <div className="flex items-center justify-between border-b border-border/50 pb-2 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <Boxes className="h-4 w-4 text-primary" />
            <span>Inventory Stock ({stock.length} items)</span>
          </div>
          {meta?.pagination && (
            <span className="text-[11px] text-muted-foreground">
              Page {meta.pagination.page} of {meta.pagination.totalPages} (Total: {meta.pagination.total})
            </span>
          )}
        </div>

        {stock.length === 0 ? (
          <p className="py-2 text-center text-xs text-muted-foreground">
            No stock entries found.
          </p>
        ) : (
          <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {stock.map((s) => (
              <div
                key={s.productId}
                className="flex items-center justify-between rounded-md border border-border/50 bg-secondary/30 p-2 text-xs"
              >
                <div>
                  <div className="font-medium text-foreground">
                    {s.product.name}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    ID: {s.productId} | Category: {s.product.category}
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={`font-semibold ${
                      s.lowStock
                        ? "text-amber-600 dark:text-amber-400"
                        : s.inStock
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {s.stock} units
                  </span>
                  {s.lowStock && (
                    <div className="text-[9px] font-medium text-amber-600 dark:text-amber-400">
                      Low Stock
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
}

function SalesAnalyticsUI({
  state,
  output,
  errorText,
}: {
  state: string;
  output?: { sales: ProductSalesRow[]; meta?: BackOfficeSalesMeta; error?: string };
  errorText?: string;
}) {
  if (state === "input-streaming" || state === "input-available") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>Loading sales analytics…</span>
      </div>
    );
  }

  if (state === "output-error" || output?.error || errorText) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{errorText || output?.error || "Failed to load sales data."}</span>
      </div>
    );
  }

  if (output?.sales) {
    const { sales, meta } = output;

    return (
      <div className="my-2 space-y-2.5 rounded-lg border border-border bg-card p-3 shadow-xs">
        <div className="flex items-center justify-between border-b border-border/50 pb-2 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <TrendingUp className="h-4 w-4 text-primary" />
            <span>Sales Analytics ({sales.length} products)</span>
          </div>
          {meta && (
            <span className="text-[11px] text-muted-foreground">
              {meta.from?.split("T")[0]} to {meta.to?.split("T")[0]} ({meta.days} days)
            </span>
          )}
        </div>

        {meta?.totals && (
          <div className="grid grid-cols-3 gap-2 rounded-md bg-secondary/50 p-2 text-center text-xs">
            <div>
              <div className="text-[10px] text-muted-foreground">Total Revenue</div>
              <div className="font-bold text-foreground">
                {formatPrice(meta.totals.revenue, meta.currency || "USD")}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground">Orders Count</div>
              <div className="font-bold text-foreground">
                {meta.totals.ordersCount}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground">Units Sold</div>
              <div className="font-bold text-foreground">
                {meta.totals.unitsSold}
              </div>
            </div>
          </div>
        )}

        {sales.length > 0 && (
          <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
            {sales.slice(0, 10).map((row) => (
              <div
                key={row.productId}
                className="flex items-center justify-between rounded-md border border-border/50 bg-secondary/20 p-2 text-xs"
              >
                <div>
                  <div className="font-medium text-foreground">
                    {row.product.name}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {row.unitsSold} units · {row.ordersCount} orders
                  </div>
                </div>
                <div className="font-semibold text-foreground">
                  {formatPrice(row.revenue, row.currency)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
}

// ============================================================================
// Main Admin Agent Chat Component
// ============================================================================

export function AdminAgentChat() {
  const [input, setInput] = useState("");

  const { messages, sendMessage, status } = useChat({
    transport: new WorkflowChatTransport({
      api: "/api/admin/chat",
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
              icon={<Terminal className="h-8 w-8" />}
              title="Store Admin Agent Ready"
              description="Investigate support tickets, returns, sales analytics, and inventory with Vercel Sandbox computation."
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

                    if (toolName === "bash") {
                      return (
                        <BashExecutionUI
                          key={index}
                          state={toolPart.state}
                          input={toolPart.input}
                          output={toolPart.output}
                          errorText={toolPart.errorText}
                        />
                      );
                    }

                    if (toolName === "saveMemory") {
                      return (
                        <SaveMemoryUI
                          key={index}
                          state={toolPart.state}
                          input={toolPart.input}
                          output={toolPart.output}
                          errorText={toolPart.errorText}
                        />
                      );
                    }

                    if (toolName === "getSupportTickets") {
                      return (
                        <SupportTicketsUI
                          key={index}
                          state={toolPart.state}
                          output={toolPart.output}
                          errorText={toolPart.errorText}
                        />
                      );
                    }

                    if (toolName === "getReturnsHistory") {
                      return (
                        <ReturnsHistoryUI
                          key={index}
                          state={toolPart.state}
                          output={toolPart.output}
                          errorText={toolPart.errorText}
                        />
                      );
                    }

                    if (toolName === "getInventoryStock") {
                      return (
                        <InventoryStockUI
                          key={index}
                          state={toolPart.state}
                          output={toolPart.output}
                          errorText={toolPart.errorText}
                        />
                      );
                    }

                    if (toolName === "getSalesAnalytics") {
                      return (
                        <SalesAnalyticsUI
                          key={index}
                          state={toolPart.state}
                          output={toolPart.output}
                          errorText={toolPart.errorText}
                        />
                      );
                    }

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
            {ADMIN_SUGGESTIONS.map((s) => (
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
              placeholder="Ask the admin agent…"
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
