# Using Route Groups

If many of your routes share a common prefix or a common layout and you don’t want to repeat yourself, you can group them together.

## Add Routes by Group

Grouping routes under a shared prefix makes organization easier and keeps URLs clean. Use `defineRouteGroup` to create grouped routes:

```javascript
import { defineRouteGroup, defineRoutes, Router } from '@jadis/core';

const routes = defineRoutes({
  group: defineRouteGroup('/common-prefix', {
    routeA: { path: '/route-a', page: RouteAPage },
    routeB: { path: '/route-b', page: RouteBPage },
    routeC: { path: '/route-c', page: RouteCPage },
  })
})

const myRouter = new Router(routes);

myRouter.mountOn(document.body);
```

This setup will result in routes like:

- `/common-prefix/route-a` → name `groupRouteA`
- `/common-prefix/route-b` → name `groupRouteB`
- `/common-prefix/route-c` → name `groupRouteC`

A group under a key adds that key to its routes' names. To keep the names as written, spread the group instead:

```javascript
const routes = defineRoutes({
  ...defineRouteGroup('/common-prefix', {
    routeA: { path: '/route-a', page: RouteAPage }, // name: routeA
  }),
});
```

With the prefix `/`, a spread group gives a layout to pages without changing their paths or names.

## Note on Nested Route Groups

You can also nest a route group inside another route group, which helps when organizing modules or features with deeply structured paths. This is ideal for applications with layered routing logic.

```javascript
import { defineRouteGroup, defineRoutes, Router } from "@jadis/core";

const routes = defineRoutes({
  mainSection: defineRouteGroup('/main-section', {
    subSection: defineRouteGroup('/sub-section', {
      itemA: { path: '/item-a', page: ItemAPage },
      itemB: { path: '/item-b', page: ItemBPage },
    }),
    overview: { path: '/overview', page: OverviewPage },
  }),
})

const router = new Router(routes);

router.mountOn(document.body);
```

This would result in:

- `/main-section/sub-section/item-a` → `mainSectionSubSectionItemA`
- `/main-section/sub-section/item-b` → `mainSectionSubSectionItemB`
- `/main-section/overview` → `mainSectionOverview`

## Using a Root Component in a Group

When you define a root component at the group level, all routes in that group will be wrapped with the specified component. This is useful for applying a shared layout across multiple pages.

```javascript
const routes = defineRoutes({
  mainSection: defineRouteGroup('/main-section', {
    overview: { path: '/overview', page: OverviewPage },
  }, { rootComponentSelector: 'main-component' }),
});
```

Going to `/main-section/overview` will render:

```html
<main-component>
  <overview-page></overview-page>
</main-component>
```

The root component is made again with each new page, as the page is. Keep a frame that must hold its state, such as a menu left open, outside the router's mount point. A route's own `rootComponentSelector` wins over its group's.

## See Also

- [Declaring Routes](./routes.md#use-a-root-component): a layout's template.
- [Router API Reference](../api/router-class.md)
