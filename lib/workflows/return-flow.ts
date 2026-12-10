import {
  getOrder,
  notifyReturnInProcess,
  preauthorizeRefund,
  createReturn,
} from "@/lib/api";
import type { Order, RefundPreauthorization, Return } from "@/lib/types";

export async function getOrderStep(orderId: string): Promise<Order> {
  "use step";
  return await getOrder(orderId);
}

export async function notifyReturnStep(orderId: string): Promise<void> {
  "use step";
  await notifyReturnInProcess(orderId);
}

export async function preauthorizeRefundStep(
  orderId: string,
): Promise<RefundPreauthorization> {
  "use step";
  return await preauthorizeRefund(orderId);
}

export async function createReturnStep(input: {
  orderId: string;
  items: { productId: string; quantity: number }[];
  reason: string;
}): Promise<Return> {
  "use step";
  return await createReturn(input);
}

export interface ReturnWorkflowResult {
  success: boolean;
  returnId?: string;
  orderId: string;
  status?: string;
  refundAmount?: number;
  currency?: string;
  items?: { productId: string; quantity: number; unitPrice: number; lineTotal: number }[];
  reason: string;
  error?: string;
}

export async function returnOrderWorkflow(input: {
  orderId: string;
  reason: string;
}): Promise<ReturnWorkflowResult> {
  "use workflow";

  try {
    const order = await getOrderStep(input.orderId);
    if (!order || !order.items || order.items.length === 0) {
      return {
        success: false,
        orderId: input.orderId,
        reason: input.reason,
        error: `Order ${input.orderId} was not found or contains no items to return.`,
      };
    }

    await notifyReturnStep(input.orderId);
    const preauth = await preauthorizeRefundStep(input.orderId);

    const ret = await createReturnStep({
      orderId: input.orderId,
      items: order.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      })),
      reason: input.reason,
    });

    return {
      success: true,
      returnId: ret.id,
      orderId: input.orderId,
      status: ret.status ?? "pending",
      refundAmount: preauth.amount ?? order.total,
      currency: preauth.currency ?? order.currency,
      items: order.items,
      reason: input.reason,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to process return request.";
    return {
      success: false,
      orderId: input.orderId,
      reason: input.reason,
      error: message,
    };
  }
}
