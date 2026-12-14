import type { MedusaRequest, MedusaResponse } from "@medusajs/framework";
import {
  addToCartWorkflow,
  updateCartWorkflow,
} from "@medusajs/medusa/core-flows";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { StoreAddLineItemsBulkType } from "../../../validators";

export async function POST(
  req: MedusaRequest<StoreAddLineItemsBulkType>,
  res: MedusaResponse
) {
  const { id } = req.params;
  const { line_items } = req.validatedBody;
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const headerIdem = req.headers["idempotency-key"];
  const bodyIdem = (req.body as any)?.idempotency_key;
  const idemKey =
    typeof headerIdem === "string" && headerIdem.trim()
      ? headerIdem.trim().slice(0, 128)
      : typeof bodyIdem === "string" && bodyIdem.trim()
        ? bodyIdem.trim().slice(0, 128)
        : null;

  let pg: any = null;
  try {
    pg = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION);
  } catch {
    pg = null;
  }

  const runBulk = async () => {
    const {
      data: [cart],
    } = await query.graph(
      {
        entity: "cart",
        fields: [...req.queryConfig.fields, "metadata"],
        filters: { id },
      },
      { throwIfKeyNotFound: true }
    );

    const existingKeys = Array.isArray((cart as any).metadata?.bulk_idempotency_keys)
      ? ((cart as any).metadata.bulk_idempotency_keys as string[])
      : [];

    if (idemKey && existingKeys.includes(idemKey)) {
      return { cart, idempotent_replay: true };
    }

    await addToCartWorkflow(req.scope).run({
      input: {
        cart_id: cart.id,
        items: line_items,
      },
    });

    if (idemKey) {
      const nextKeys = [...existingKeys, idemKey].slice(-25);
      await updateCartWorkflow(req.scope).run({
        input: {
          id: cart.id,
          metadata: {
            ...((cart as any).metadata ?? {}),
            bulk_idempotency_keys: nextKeys,
          },
        },
      });
    }

    const {
      data: [updatedCart],
    } = await query.graph(
      {
        entity: "cart",
        fields: req.queryConfig.fields,
        filters: { id },
      },
      { throwIfKeyNotFound: true }
    );

    return { cart: updatedCart, idempotent_replay: false };
  };

  const result =
    pg && typeof pg.transaction === "function"
      ? await pg.transaction(async (trx: any) => {
          await trx.raw("SELECT pg_advisory_xact_lock(hashtext(?))", [
            `vt_cart_bulk:${id}`,
          ]);
          return runBulk();
        })
      : await runBulk();

  res.json(result);
}
