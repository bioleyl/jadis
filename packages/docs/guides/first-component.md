# Your First Component

In this lesson you build a click counter: a button that counts its clicks, with its own style. You need [Node.js](https://nodejs.org) 22 or newer and a terminal. Each step ends with what you should see.

The steps use TypeScript. To follow them in JavaScript, use the `js` boilerplate and the JavaScript tab of the [complete component](#the-complete-component).

## 1. Create the project

```bash
npx @jadis/create ts my-first-app
cd my-first-app
npm install
npm run dev
```

Open the address the terminal shows, `http://localhost:5173` by default. **You should see** the boilerplate's page: a logo, a name field and three counters. Leave the server running: the page follows each file you save.

## 2. Write a component

A component is a class that extends `Jadis`. Create `src/components/ClickCounter.tsx`:

```tsx
import { Jadis } from '@jadis/core';

export default class ClickCounter extends Jadis {
  static readonly selector = 'click-counter';

  templateHtml(): Node {
    return (
      <>
        <p>Clicks: <span /></p>
        <button type="button">Click me</button>
      </>
    );
  }
}

ClickCounter.register();
```

- `selector` is the component's HTML tag. It is in lower case and has a hyphen, as the browser requires of custom elements.
- `templateHtml()` returns the component's DOM, written in JSX.
- `register()` gives the tag to the browser.

## 3. Put it on the page

Import the component in `src/main.ts`, so that it is registered:

```typescript
import './components/ClickCounter';
import './router';
```

Then use its tag in `index.html`, above the app:

```html
<body>
  <click-counter></click-counter>
  <div id="app"></div>
  <script type="module" src="/src/main.ts"></script>
</body>
```

**You should see** "Clicks:" and a button at the top of the page. The button does nothing yet.

## 4. Show the count

Add two fields to the class, above `templateHtml()`:

```tsx
private readonly _refs = this.useRefs((ref) => ({
  count: ref('span'),
  button: ref('button'),
}));

private readonly _count = this.useChange(0, (count) => {
  this._refs.count.textContent = count.toString();
}, { immediate: true });
```

- `useRefs` names the elements of the template you need again.
- `useChange` holds a value, and calls your function when the value changes: that function writes it on the page. `immediate` calls it once at the start, with 0.

**You should see** "Clicks: 0".

## 5. Count the clicks

Add `onConnect()` below `templateHtml()`. *Jadis* calls it once the component is on the page:

```tsx
onConnect(): void {
  this.on(this._refs.button, 'click', () => this._count.set((count) => count + 1));
}
```

Click the button. **You should see** the number go up by one at each click.

The template is drawn once. A click changes the value, the value's function changes one `<span>`, and nothing else is drawn again.

## 6. Style it

Import `css` with `Jadis`:

```tsx
import { css, Jadis } from '@jadis/core';
```

Then add `templateCss()` to the class:

```tsx
templateCss(): string {
  return css`
    :host {
      display: block;
      padding: 1rem;
      text-align: center;
    }

    button {
      padding: 0.5rem 1rem;
      border-radius: 0.5rem;
      background: rebeccapurple;
      color: white;
    }
  `;
}
```

**You should see** a purple button in your counter. The boilerplate's own buttons have not changed: a component's styles stay inside it. `:host` is the component's own element.

## The complete component

::: code-group

```tsx [TypeScript]
import { css, Jadis } from '@jadis/core';

export default class ClickCounter extends Jadis {
  static readonly selector = 'click-counter';

  private readonly _refs = this.useRefs((ref) => ({
    count: ref('span'),
    button: ref('button'),
  }));

  private readonly _count = this.useChange(0, (count) => {
    this._refs.count.textContent = count.toString();
  }, { immediate: true });

  templateHtml(): Node {
    return (
      <>
        <p>Clicks: <span /></p>
        <button type="button">Click me</button>
      </>
    );
  }

  templateCss(): string {
    return css`
      :host {
        display: block;
        padding: 1rem;
        text-align: center;
      }

      button {
        padding: 0.5rem 1rem;
        border-radius: 0.5rem;
        background: rebeccapurple;
        color: white;
      }
    `;
  }

  onConnect(): void {
    this.on(this._refs.button, 'click', () => this._count.set((count) => count + 1));
  }
}

ClickCounter.register();
```

```jsx [JavaScript]
/// <reference types="@jadis/core/jsx-runtime" />
/** @jsxImportSource @jadis/core */

import { createSelector, css, Jadis } from '@jadis/core';

export default class ClickCounter extends Jadis {
  static selector = createSelector('click-counter');

  refs = this.useRefs((ref) => ({
    count: ref('span'),
    button: ref('button'),
  }));

  count = this.useChange(0, (count) => {
    this.refs.count.textContent = count.toString();
  }, { immediate: true });

  templateHtml() {
    return (
      <>
        <p>Clicks: <span /></p>
        <button type="button">Click me</button>
      </>
    );
  }

  templateCss() {
    return css`
      :host {
        display: block;
        padding: 1rem;
        text-align: center;
      }

      button {
        padding: 0.5rem 1rem;
        border-radius: 0.5rem;
        background: rebeccapurple;
        color: white;
      }
    `;
  }

  onConnect() {
    this.on(this.refs.button, 'click', () => this.count.set((count) => count + 1));
  }
}

ClickCounter.register();
```

:::

In JavaScript, the file is `src/components/ClickCounter.jsx`, and [`createSelector()`](../api/create-selector.md) checks the tag's name.

## Next

You have written a component, kept a value in it, and changed the page when the value changed. From here:

- [Test a component](./testing.md): check this counter with Vitest.
- [Lifecycle](./lifecycle.md): when each part of a component runs.
- [Child to Parent](../communication/child-to-parent.md): tell the rest of the page that the count changed.
- [Routing](../routing/overview.md): give your app several pages.
