import { tool } from "ai";
import { z } from "zod";
import {
  getProducts,
  getProductById,
  getProductStock,
  getCategories,
  getBackOfficeReturns,
  getBackOfficeSupportTickets,
  getBackOfficeStock,
  getBackOfficeSales,
} from "@/lib/api";
import { returnOrderWorkflow } from "@/lib/workflows/return-flow";
import { Sandbox } from "@vercel/sandbox";
import type {
  BackOfficeReturnStatus,
  BackOfficeReturnDecision,
  SupportTicketStatus,
  SupportTicketPriority,
  SupportTicketCategory,
} from "@/lib/types";

const ADMIN_SANDBOX_NAME = "admin-agent-sandbox";

export async function getAdminSandbox(): Promise<Sandbox> {
  return await Sandbox.getOrCreate({
    name: ADMIN_SANDBOX_NAME,
    persistent: true,
  });
}

// ============================================================================
// Step Functions (Durable Step Execution with Network & Sandbox Access)
// ============================================================================

export async function readPersistentMemoryStep(): Promise<string> {
  "use step";
  try {
    const sandbox = await getAdminSandbox();
    const cmd = await sandbox.runCommand("bash", [
      "-c",
      "cat /workspace/memory.md 2>/dev/null || cat memory.md 2>/dev/null || true",
    ]);
    const stdout = await cmd.stdout();
    return stdout?.trim() || "";
  } catch (err) {
    console.warn("Could not read persistent memory from sandbox:", err);
    return "";
  }
}

export async function readPersistentMemory(): Promise<string> {
  return await readPersistentMemoryStep();
}

export async function searchProductsStep(params: {
  query?: string;
  category?: string;
  limit?: number;
}) {
  "use step";
  try {
    const products = await getProducts({
      search: params.query,
      category: params.category,
      limit: params.limit || 12,
    });
    return {
      products,
      total: products.length,
      query: params.query ?? null,
      category: params.category ?? null,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to search products";
    return {
      products: [],
      total: 0,
      error: message,
      query: params.query ?? null,
      category: params.category ?? null,
    };
  }
}

export async function getAllCategoriesStep() {
  "use step";
  try {
    const categories = await getCategories();
    return {
      categories,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to retrieve categories";
    return {
      categories: [],
      error: message,
    };
  }
}

export async function getProductDetailsStep(params: { idOrSlug: string }) {
  "use step";
  try {
    const [product, stock] = await Promise.all([
      getProductById(params.idOrSlug),
      getProductStock(params.idOrSlug).catch(() => null),
    ]);

    if (!product) {
      return {
        product: null,
        stock: null,
        found: false,
        error: `Product '${params.idOrSlug}' not found in the catalog.`,
      };
    }

    return {
      product,
      stock,
      found: true,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load product details";
    return {
      product: null,
      stock: null,
      found: false,
      error: message,
    };
  }
}

export async function getSupportTicketsStep(params: {
  from?: string;
  to?: string;
  status?: string;
  priority?: string;
  category?: string;
  assignee?: string;
  limit?: number;
}) {
  "use step";
  try {
    const res = await getBackOfficeSupportTickets({
      from: params.from,
      to: params.to,
      status: params.status as SupportTicketStatus | undefined,
      priority: params.priority as SupportTicketPriority | undefined,
      category: params.category as SupportTicketCategory | undefined,
      assignee: params.assignee,
      limit: params.limit,
    });
    return {
      tickets: res.data,
      meta: res.meta,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to retrieve support tickets";
    return {
      tickets: [],
      error: message,
    };
  }
}

export async function getReturnsHistoryStep(params: {
  from?: string;
  to?: string;
  status?: string;
  decision?: string;
  limit?: number;
}) {
  "use step";
  try {
    const res = await getBackOfficeReturns({
      from: params.from,
      to: params.to,
      status: params.status as BackOfficeReturnStatus | undefined,
      decision: params.decision as BackOfficeReturnDecision | undefined,
      limit: params.limit,
    });
    return {
      returns: res.data,
      meta: res.meta,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to retrieve returns history";
    return {
      returns: [],
      error: message,
    };
  }
}

export async function getInventoryStockStep(params: {
  productIds?: string[];
  lowStock?: boolean;
  inStock?: boolean;
  page?: number;
  limit?: number;
}) {
  "use step";
  try {
    const res = await getBackOfficeStock({
      productIds: params.productIds,
      lowStock: params.lowStock,
      inStock: params.inStock,
      page: params.page,
      limit: params.limit,
    });
    return {
      stock: res.data,
      meta: res.meta,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to retrieve inventory stock";
    return {
      stock: [],
      error: message,
    };
  }
}

export async function getSalesAnalyticsStep(params: {
  from?: string;
  to?: string;
  productId?: string;
}) {
  "use step";
  try {
    const res = await getBackOfficeSales({
      from: params.from,
      to: params.to,
      productId: params.productId,
    });
    return {
      sales: res.data,
      meta: res.meta,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to retrieve sales analytics";
    return {
      sales: [],
      error: message,
    };
  }
}

export async function bashStep(params: { command: string }) {
  "use step";
  try {
    const sandbox = await getAdminSandbox();
    const cmd = await sandbox.runCommand("bash", ["-c", params.command]);
    const stdout = await cmd.stdout();
    const stderr = await cmd.stderr();
    return {
      exitCode: cmd.exitCode,
      stdout: stdout || "",
      stderr: stderr || "",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      exitCode: 1,
      stdout: "",
      stderr: `Sandbox execution failed: ${message}`,
    };
  }
}

export async function saveMemoryStep(params: { note: string }) {
  "use step";
  try {
    const sandbox = await getAdminSandbox();
    const timestamp = new Date().toISOString().split("T")[0];
    const sanitized = params.note.replace(/"/g, '\\"');
    const appendCmd = `mkdir -p /workspace && echo -e "\n- [${timestamp}] ${sanitized}" >> /workspace/memory.md`;
    const cmd = await sandbox.runCommand("bash", ["-c", appendCmd]);
    if (cmd.exitCode !== 0) {
      const stderr = await cmd.stderr();
      throw new Error(stderr || "Command failed");
    }
    return {
      success: true,
      savedNote: params.note,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      error: message,
    };
  }
}

// ============================================================================
// Shopping Agent Tools
// ============================================================================

export const searchProducts = tool({
  description:
    "Search the product catalog by text query or category slug. Use this to browse products, discover catalog items, or find matching products for customers.",
  inputSchema: z.object({
    query: z
      .string()
      .optional()
      .describe("Text to search for across product names, descriptions, and tags"),
    category: z
      .string()
      .optional()
      .describe("Category slug to filter by (e.g. 'cups', 'hoodies', 'bottles')"),
    limit: z
      .number()
      .optional()
      .default(12)
      .describe("Maximum number of products to return (default 12)"),
  }),
  execute: async ({ query, category, limit }) => {
    return await searchProductsStep({ query, category, limit });
  },
});

export const getAllCategories = tool({
  description:
    "Retrieve the store's current product categories with their slugs, display names, and product counts. Use this to discover valid filters from real store data.",
  inputSchema: z.object({}),
  execute: async () => {
    return await getAllCategoriesStep();
  },
});

export const getProductDetails = tool({
  description:
    "Retrieve full details and live stock availability for a specific product by its ID or slug.",
  inputSchema: z.object({
    idOrSlug: z
      .string()
      .describe("The product ID or slug (e.g. 'bottle_001' or 'water-bottle')"),
  }),
  execute: async ({ idOrSlug }) => {
    return await getProductDetailsStep({ idOrSlug });
  },
});

export const returnOrder = tool({
  description:
    "Initiate and file an order return. Verifies the order, notifies the customer, pre-authorizes the refund, and submits the return through durable workflows.",
  inputSchema: z.object({
    orderId: z
      .string()
      .describe("The order ID to return (e.g. 'ord_12345')"),
    reason: z
      .string()
      .describe("Customer's reason for the return (e.g. 'Wrong size', 'Damaged in transit')"),
  }),
  execute: async ({ orderId, reason }) => {
    return await returnOrderWorkflow({ orderId, reason });
  },
});

export const shoppingTools = {
  searchProducts,
  getAllCategories,
  getProductDetails,
  returnOrder,
};

// ============================================================================
// Store Admin Agent Tools
// ============================================================================

export const getSupportTickets = tool({
  description:
    "Retrieve customer support tickets with optional filters: date range (from/to in ISO 8601 or YYYY-MM-DD), status (open, pending, resolved, closed), priority (low, normal, high, urgent), category (shipping, returns, product_quality, sizing, billing, payment, account, other), assignee username, and limit.",
  inputSchema: z.object({
    from: z.string().optional().describe("Start date (ISO or YYYY-MM-DD)"),
    to: z.string().optional().describe("End date (ISO or YYYY-MM-DD)"),
    status: z
      .enum(["open", "pending", "resolved", "closed"])
      .optional()
      .describe("Filter by ticket status"),
    priority: z
      .enum(["low", "normal", "high", "urgent"])
      .optional()
      .describe("Filter by ticket priority"),
    category: z
      .enum([
        "shipping",
        "returns",
        "product_quality",
        "sizing",
        "billing",
        "payment",
        "account",
        "other",
      ])
      .optional()
      .describe("Filter by ticket category"),
    assignee: z.string().optional().describe("Filter by assigned staff username"),
    limit: z.number().min(1).max(500).optional().describe("Result limit (default 25, max 500)"),
  }),
  execute: async (params) => {
    return await getSupportTicketsStep(params);
  },
});

export const getReturnsHistory = tool({
  description:
    "Retrieve historical returns with optional filters: date range (from/to), status (pending, processing, completed), decision (approved, rejected, needs_info), and limit. Returns include associated order details and refund amounts.",
  inputSchema: z.object({
    from: z.string().optional().describe("Start date (ISO or YYYY-MM-DD)"),
    to: z.string().optional().describe("End date (ISO or YYYY-MM-DD)"),
    status: z
      .enum(["pending", "processing", "completed"])
      .optional()
      .describe("Filter by return status"),
    decision: z
      .enum(["approved", "rejected", "needs_info"])
      .optional()
      .describe("Filter by return decision"),
    limit: z.number().min(1).max(500).optional().describe("Result limit (default 25, max 500)"),
  }),
  execute: async (params) => {
    return await getReturnsHistoryStep(params);
  },
});

export const getInventoryStock = tool({
  description:
    "Retrieve inventory stock levels across products with filters for low stock (1-5 units), in stock (>=1 unit), specific product IDs, and pagination.",
  inputSchema: z.object({
    productIds: z
      .array(z.string())
      .optional()
      .describe("Array of product IDs to restrict query to"),
    lowStock: z
      .boolean()
      .optional()
      .describe("When true, filters to products with 1-5 units remaining"),
    inStock: z
      .boolean()
      .optional()
      .describe("When true, filters to products with at least 1 unit"),
    page: z.number().min(1).optional().describe("Page number (1-based, default 1)"),
    limit: z.number().min(1).max(200).optional().describe("Items per page (default 50, max 200)"),
  }),
  execute: async (params) => {
    return await getInventoryStockStep(params);
  },
});

export const getSalesAnalytics = tool({
  description:
    "Retrieve sales and revenue analytics for a date range (from/to), with optional filtering by a specific product ID. Returns units sold, order counts, and revenue.",
  inputSchema: z.object({
    from: z.string().optional().describe("Start date (ISO or YYYY-MM-DD)"),
    to: z.string().optional().describe("End date (ISO or YYYY-MM-DD)"),
    productId: z.string().optional().describe("Restrict sales data to a single product ID"),
  }),
  execute: async (params) => {
    return await getSalesAnalyticsStep(params);
  },
});

export const bash = tool({
  description:
    "Execute bash commands in the isolated Vercel Sandbox. Use this for exact arithmetic calculations, aggregations, cross-data analysis (e.g. join inventory with sales, calculate return rates), and data transformations. Keep commands concise and focused.",
  inputSchema: z.object({
    command: z.string().describe("The bash command to execute in Vercel Sandbox"),
  }),
  execute: async ({ command }) => {
    return await bashStep({ command });
  },
});

export const saveMemory = tool({
  description:
    "Save important business context, employee preferences, operational corrections, or recurring rules into persistent memory in the sandbox for future conversations.",
  inputSchema: z.object({
    note: z.string().describe("The business context or rule to save"),
  }),
  execute: async ({ note }) => {
    return await saveMemoryStep({ note });
  },
});

export const adminTools = {
  getSupportTickets,
  getReturnsHistory,
  getInventoryStock,
  getSalesAnalytics,
  searchProducts,
  getAllCategories,
  getProductDetails,
  bash,
  saveMemory,
};
