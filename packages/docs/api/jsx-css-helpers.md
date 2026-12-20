# JSX and `css()`

JSX creates real DOM nodes: `<li>One</li>` is an `HTMLLIElement`, made when the line runs. There is no virtual DOM, and nothing is drawn again. JSX therefore works in any method, not only in `templateHtml()`.

## Configuration

In `tsconfig.json`, or `jsconfig.json` for JavaScript:

```json
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "@jadis/core"
  }
}
```

The compiler imports what it needs from `@jadis/core/jsx-runtime`: your files import nothing for JSX. Without a JSX transform, use [`createElement()`](./create-element.md).

## Elements

| Written as | Creates | Types |
|---|---|---|
| `<button>` | The HTML element | The element's own properties |
| `<UserCard />` | A component, by its class | The component's public fields and events |
| `<user-card />` | A component, by its tag | Not checked |
| `<>…</>` | A `DocumentFragment` | |

A component must be registered before JSX creates it: import its module first. Otherwise the class form throws, and the tag form sets its props on an element that is not the component yet, whose fields hide them later.

An expression is read once, when the node is made: `<p>{this.count.get()}</p>` does not follow the count. Write what changes from a [`useChange()`](../state/use-change.md) callback.

The type of a JSX expression is `any`. To use the element's members, name its type: `const row: HTMLLIElement = <li />;`.

## Props

::: v-pre

| Prop | Effect |
|---|---|
| `class`, `className` | The `class` attribute |
| `style="color: red"` | The inline style, as text; an object is not accepted |
| `data-id`, `aria-label`, any name with a hyphen | The attribute, its value as text: `aria-hidden={false}` writes `"false"` |
| `attrs={{ role: 'tab' }}` | Each entry as an attribute, its name in kebab case: `ariaLabel` gives `aria-label` |
| `on…` with a function | A listener: see [Events](#events) |
| `props={{ title: 'A' }}` | Each entry as a prop of the element; it wins over the same prop written beside it |
| `key` | Nothing: accepted, and left out |
| Any other name | The **property** of that name, such as `value`, `disabled`, `htmlFor`, `tabIndex` |

:::

A value that is `undefined` sets nothing.

On a component, a property that is a [`useChange()`](../state/use-change.md) field is set through its `.set()`:

```tsx
<NameInput label="Your name" class="wide" />
```

`label` calls `label.set('Your name')`. It does not write a `label` attribute, so a [`useAttributes()`](../templating/attributes.md) callback for `label` does not run. To write the attribute, use `attrs`:

```tsx
<NameInput attrs={{ label: 'Your name' }} />
```

## Events

```tsx
<button type="button" onClick={(event) => this.open(event)}>Open</button>
<NameInput onGreet={(name) => console.log(name)} />
```

| On | Prop | The function receives |
|---|---|---|
| An HTML element, or a component by its tag | `onClick`, `onclick`: the event's name in lower case | The event |
| A component by its class, one of its [`useEvents()`](../state/use-events.md) events | `onGreet` for `greet`, `onValueChange` for `valueChange` | The detail, then the event |
| A component by its class, a DOM event | `onclick`, in lower case | The event, those that bubble up from its content included |

The listener lasts as long as the element: it suits elements you create, such as the rows of a list. In a component, [`this.on()`](../state/event-handling.md) ends with the component's connection instead. See [useEvents in JSX](../state/use-events.md#in-jsx).

## Children

- Strings and numbers become text. Text is never read as HTML, so data is safe there.
- Nodes are added as they are, and arrays are flattened.
- `null`, `undefined`, `true` and `false` add nothing: `{error && <p>{error}</p>}`.
- Children of a component go in its light DOM, and show through its [`<slot>`](../templating/slots.md).

## SVG

JSX makes HTML elements only: an `<svg>` written in JSX does not draw. Use `<img src={icon} alt="" />`, or copy a `<template>`:

```tsx
const ICON = document.createElement('template');
ICON.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>';

const button = <button type="button" aria-label="Close">{ICON.content.cloneNode(true)}</button>;
```

Give `innerHTML` only text written in your code, never data.

## `css()`

Joins a template literal's text and values into one CSS string.

### Signature

```typescript
css(strings: TemplateStringsArray, ...args: (string | number | boolean)[]): string;
```

### Example

```typescript
import { css, Jadis } from '@jadis/core';

class StyledCard extends Jadis {
  static readonly selector = 'styled-card';

  templateCss(): string {
    return css`
      :host { display: block; }
      p { color: #3b82f6; }
    `;
  }
}
```

## See also

- [Templates](../guides/templates.md)
- [Styles](../templating/css.md)
- [VNodes](../templating/vnodes.md): a tree described as data, with the same props.
