# Write the DOM with `templateHtml()`

The `templateHtml()` method defines the HTML structure of the component. It is intended to be overridden by subclasses or component implementations that need to supply their own visual layout. When implemented, this method should return a `Node` containing the component's rendered HTML.

:::info Info: *Jadis* uses **JSX** for templating
Configure your `tsconfig.json` or `jsconfig.json` to enable JSX:
```json
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "@jadis/core"
  }
}
```
:::

## Signature

```typescript
templateHtml?(): Node;
```

### Parameters

- none

### Return value

- `Node` Any DOM node (element, fragment, document fragment, etc.) representing the component's template.

## Example

Override this method in your component to provide a custom HTML template using JSX syntax.

:::code-group

```jsx
// Add these JSDoc pragmas at the top of your file:
// /// <reference types="@jadis/core/jsx-runtime" />
// /** @jsxImportSource @jadis/core */

templateHtml() {
  return (
    <div class="container">
      <p>Hello There</p>
    </div>
  );
}
```

```tsx
templateHtml(): Node {
  return (
    <div class="container">
      <p>Hello There</p>
    </div>
  );
}

```

:::

### Without JSX

JSX is optional. If you want to run Jadis directly in the browser without a JSX transform, use the `createElement` helper:

```typescript
import { createElement, Jadis } from '@jadis/core';

class HelloWorld extends Jadis {
  static readonly selector = 'hello-world';

  templateHtml(): Node {
    const fragment = document.createDocumentFragment();
    const heading = createElement('h1', {}, fragment);
    heading.textContent = 'Hello, Jadis!';

    const paragraph = createElement(
      'p',
      { props: { textContent: 'This component does not use JSX.' } },
      fragment
    );

    return fragment;
  }
}

HelloWorld.register();
```

`createElement` supports element properties, HTML attributes, and appending to a `DocumentFragment`, `ShadowRoot`, or regular element. See the [`createElement` helper documentation](../api/create-element.md) for more examples.

### Using Fragments

When your template has multiple root elements, wrap them in a fragment:

```tsx
templateHtml(): Node {
  return (
    <>
      <header>Header content</header>
      <main>Main content</main>
      <footer>Footer content</footer>
    </>
  );
}
```

### Using Jadis Components

You can embed other Jadis components directly in JSX:

```tsx
templateHtml(): Node {
  return (
    <div>
      <h1>Dashboard</h1>
      <user-profile user={this.userData} />
      <counter-component />
    </div>
  );
}
```

A JSX prop on a component sets a **property**, not an attribute. [JSX props](../api/jsx-css-helpers.md#props) lists what each prop becomes.

:::warning Register components before rendering them
Import (and so register) a component's module before a template renders it. A property set on an element that is not upgraded yet is shadowed by the class field once the element upgrades.
:::

### What changes later

A template is drawn once: an expression in it is read when the node is made, and not again. Write what changes from a [`useChange()`](../state/use-change.md) callback, and see [Update a List](./lists.md) for rows that come and go.

## Notes on shadow DOM

A component's template goes in its shadow root, apart from the page's styles. [Shadow DOM](./shadow-dom.md) explains what that changes, and when to turn it off with `static readonly useShadowDom = false`.

## See Also

- [JSX and `css()`](../api/jsx-css-helpers.md): every rule of JSX in *Jadis*.
- [Styles](../templating/css.md): styling what the template draws.
