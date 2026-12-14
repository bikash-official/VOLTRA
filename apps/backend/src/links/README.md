# Module Links

A module link forms an association between two data models of different modules, while maintaining module isolation.

For example:

```ts
import HelloModule from "../modules/hello";
import ProductModule from "@medusajs/product";
import { defineLink } from "@medusajs/framework/utils";

export default defineLink(
  ProductModule.linkable.product,
  HelloModule.linkable.myCustom
);
```

This defines a link between the Product Module's `product` data model and the Hello Module (custom module)'s `myCustom` data model.

See `apps/backend/src/links/` for CoreWave cross-module link definitions using `@medusajs/framework/utils`.
