import { Schema } from "effect";

import { ConnectorType } from "../../../domain/deliveries/connectors/catalog.ts";

/** Team destination target types managed in `notification-targets.ts`. */
export const DestinationTargetType = Schema.Literals([
  "webhook",
  "email",
  ...ConnectorType.literals,
]);

/** Target types whose deliveries appear in `delivery-history.ts`. */
export const DeliveredTargetType = Schema.Literals([
  "webhook",
  "email",
  "auto-reply",
  ...ConnectorType.literals,
]);

const sqlList = (types: ReadonlyArray<string>) => types.map((type) => `'${type}'`).join(", ");

/** SQL filter keeping team destinations for alias `t` of `notification_targets`. */
export const destinationTypes = `t.type IN (${sqlList(DestinationTargetType.literals)})`;

/** SQL filter keeping delivered targets (including auto-replies) for alias `t`. */
export const deliveredTypes = `t.type IN (${sqlList(DeliveredTargetType.literals)})`;
