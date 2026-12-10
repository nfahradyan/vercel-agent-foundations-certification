"use client";

import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/format";
import type { Product, Category, StockInfo, OrderItem } from "@/lib/types";
import {
  Search,
  Tag,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  ShoppingBag,
} from "lucide-react";

export interface SearchProductsOutput {
  products: Product[];
  total: number;
  query: string | null;
  category: string | null;
  error?: string;
}

export function ProductSearchResultsUI({
  state,
  input,
  output,
  errorText,
}: {
  state: string;
  input?: { query?: string; category?: string };
  output?: SearchProductsOutput;
  errorText?: string;
}) {
  if (state === "input-streaming" || state === "input-available") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>
          Searching catalog
          {input?.query ? ` for "${input.query}"` : ""}
          {input?.category ? ` in ${input.category}` : ""}…
        </span>
      </div>
    );
  }

  if (state === "output-error" || output?.error || errorText) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{errorText || output?.error || "Failed to search products."}</span>
      </div>
    );
  }

  if (output && output.products) {
    if (output.products.length === 0) {
      return (
        <div className="rounded-lg border border-border/60 bg-muted/30 p-4 text-center text-xs text-muted-foreground">
          <p>
            No products found matching{" "}
            {output.query ? `"${output.query}"` : "your search"}
            {output.category ? ` in category "${output.category}"` : ""}.
          </p>
        </div>
      );
    }

    return (
      <div className="my-2 space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1 font-medium text-foreground">
            <Search className="h-3.5 w-3.5" />
            Found {output.products.length} product
            {output.products.length === 1 ? "" : "s"}
          </span>
          {output.category && (
            <Badge variant="secondary" className="text-[10px]">
              {output.category}
            </Badge>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {output.products.map((product) => {
            const image = product.images?.[0];
            return (
              <Link
                key={product.id}
                href={`/products/${product.id}`}
                className="group flex flex-col overflow-hidden rounded-md border border-border bg-card transition-all hover:border-foreground/30 hover:shadow-xs"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-secondary/50">
                  {image ? (
                    <Image
                      src={image}
                      alt={product.name}
                      fill
                      sizes="(min-width: 640px) 33vw, 50vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">
                      <ShoppingBag className="h-6 w-6 opacity-30" />
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-2">
                  <h4 className="line-clamp-1 text-xs font-medium text-foreground group-hover:underline">
                    {product.name}
                  </h4>
                  <div className="mt-1 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-foreground">
                      {formatPrice(product.price, product.currency)}
                    </span>
                    <ExternalLink className="h-3 w-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}

export interface ProductDetailsOutput {
  product: Product | null;
  stock: StockInfo | null;
  found: boolean;
  error?: string;
}

export function ProductDetailsUI({
  state,
  input,
  output,
  errorText,
}: {
  state: string;
  input?: { idOrSlug?: string };
  output?: ProductDetailsOutput;
  errorText?: string;
}) {
  if (state === "input-streaming" || state === "input-available") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>Loading details for {input?.idOrSlug || "product"}…</span>
      </div>
    );
  }

  if (state === "output-error" || output?.error || errorText || !output?.found) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>
          {errorText || output?.error || `Product '${input?.idOrSlug}' not found.`}
        </span>
      </div>
    );
  }

  if (output?.product) {
    const { product, stock } = output;
    const image = product.images?.[0];

    return (
      <div className="my-2 overflow-hidden rounded-lg border border-border bg-card p-3 shadow-xs">
        <div className="flex gap-3">
          <div className="relative aspect-square h-20 w-20 shrink-0 overflow-hidden rounded-md bg-secondary/50">
            {image && (
              <Image
                src={image}
                alt={product.name}
                fill
                sizes="80px"
                className="object-cover"
              />
            )}
          </div>
          <div className="flex flex-1 flex-col justify-between min-w-0">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h4 className="truncate text-sm font-semibold text-foreground">
                  {product.name}
                </h4>
                <Badge variant="outline" className="shrink-0 text-[10px]">
                  {product.category}
                </Badge>
              </div>
              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                {product.description}
              </p>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-sm font-bold text-foreground">
                {formatPrice(product.price, product.currency)}
              </span>
              {stock && (
                <span className="text-[11px]">
                  {stock.inStock ? (
                    stock.lowStock ? (
                      <span className="font-medium text-amber-600 dark:text-amber-400">
                        Low Stock ({stock.stock} left)
                      </span>
                    ) : (
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">
                        In Stock ({stock.stock})
                      </span>
                    )
                  ) : (
                    <span className="font-medium text-rose-600 dark:text-rose-400">
                      Out of Stock
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>
        </div>

        {product.tags && product.tags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1 border-t border-border/50 pt-2">
            {product.tags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className="text-[10px] font-normal"
              >
                #{tag}
              </Badge>
            ))}
          </div>
        )}

        <div className="mt-3 border-t border-border/50 pt-2">
          <Link
            href={`/products/${product.id}`}
            className="flex items-center justify-center gap-1.5 rounded-md bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
          >
            <span>View Full Product Page</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>
    );
  }

  return null;
}

export interface CategoriesOutput {
  categories: Category[];
  error?: string;
}

export function CategoriesUI({
  state,
  output,
  errorText,
  onSelectCategory,
}: {
  state: string;
  output?: CategoriesOutput;
  errorText?: string;
  onSelectCategory?: (slug: string) => void;
}) {
  if (state === "input-streaming" || state === "input-available") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>Loading store categories…</span>
      </div>
    );
  }

  if (state === "output-error" || output?.error || errorText) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{errorText || output?.error || "Failed to load categories."}</span>
      </div>
    );
  }

  if (output?.categories && output.categories.length > 0) {
    return (
      <div className="my-2 rounded-lg border border-border bg-card p-3 shadow-xs">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-foreground">
          <Tag className="h-3.5 w-3.5 text-primary" />
          <span>Browse by Category</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {output.categories.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => onSelectCategory?.(c.slug)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-xs text-foreground transition-colors hover:border-foreground/30 hover:bg-secondary"
            >
              <span className="font-medium">{c.name}</span>
              <span className="text-[10px] text-muted-foreground">
                ({c.productCount})
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return null;
}

export interface ReturnOrderOutput {
  success: boolean;
  returnId?: string;
  orderId: string;
  status?: string;
  refundAmount?: number;
  currency?: string;
  items?: OrderItem[];
  reason: string;
  error?: string;
}

export function ReturnOrderUI({
  state,
  input,
  output,
  errorText,
}: {
  state: string;
  input?: { orderId?: string; reason?: string };
  output?: ReturnOrderOutput;
  errorText?: string;
}) {
  if (state === "input-streaming" || state === "input-available") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>
          Verifying order {input?.orderId || ""} and filing return request…
        </span>
      </div>
    );
  }

  if (state === "output-error" || output?.error || errorText || output?.success === false) {
    return (
      <div className="my-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
        <div className="flex items-center gap-2 font-medium">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Return Request Error</span>
        </div>
        <p className="mt-1 text-destructive/90">
          {errorText || output?.error || "Failed to file return request."}
        </p>
      </div>
    );
  }

  if (output && output.success) {
    return (
      <div className="my-2 rounded-lg border border-emerald-500/20 bg-emerald-50/50 p-3.5 text-xs text-foreground shadow-xs dark:bg-emerald-950/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            <span>Return Request Filed</span>
          </div>
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-100/50 text-[10px] text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
          >
            {output.status ?? "Processing"}
          </Badge>
        </div>

        <div className="mt-2 space-y-1 text-muted-foreground">
          <div className="flex justify-between">
            <span>Order ID:</span>
            <span className="font-mono font-medium text-foreground">
              {output.orderId}
            </span>
          </div>
          {output.returnId && (
            <div className="flex justify-between">
              <span>Return ID:</span>
              <span className="font-mono font-medium text-foreground">
                {output.returnId}
              </span>
            </div>
          )}
          {output.refundAmount !== undefined && (
            <div className="flex justify-between">
              <span>Pre-authorized Refund:</span>
              <span className="font-semibold text-foreground">
                {formatPrice(output.refundAmount, output.currency || "USD")}
              </span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Reason:</span>
            <span className="italic text-foreground">{output.reason}</span>
          </div>
        </div>

        {output.items && output.items.length > 0 && (
          <div className="mt-2.5 border-t border-emerald-500/20 pt-2">
            <span className="font-medium text-foreground">Returned Items:</span>
            <ul className="mt-1 space-y-0.5 text-muted-foreground">
              {output.items.map((item, idx) => (
                <li key={idx} className="flex justify-between">
                  <span>Product {item.productId}</span>
                  <span>Qty: {item.quantity}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return null;
}
