# Test a Component

This guide tests components with [Vitest](https://vitest.dev) in jsdom, then in a real browser with [Playwright](https://playwright.dev) for what jsdom does not reproduce. The component is the counter of [Your First Component](./first-component.md).

## Set up Vitest

```bash
npm install --save-dev vitest jsdom
```

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'jsdom' },
});
```

Run the tests with `npx vitest`.

## Write a test

```typescript
// src/components/ClickCounter.test.ts
import { createElement, Jadis } from '@jadis/core';
import { afterEach, describe, expect, it } from 'vitest';

import ClickCounter from './ClickCounter'; // importing it registers it

const countOf = (counter: ClickCounter) => counter.shadowRoot?.querySelector('span')?.textContent;

afterEach(() => document.body.replaceChildren());

describe('click-counter', () => {
  it('starts at 0', () => {
    const counter = createElement(ClickCounter, {}, document.body);

    expect(countOf(counter)).toBe('0');
  });

  it('counts a click', async () => {
    const counter = createElement(ClickCounter, {}, document.body);
    await Jadis.settled(); // onConnect adds the listener

    counter.shadowRoot?.querySelector('button')?.click();

    expect(countOf(counter)).toBe('1');
  });
});
```

`createElement(Class, { props, attrs }, parent)` creates the component, configures it and puts it in the page. Look for its elements in `shadowRoot`, and for slotted content on the component itself.

## Wait for the right moment

| After | Already done | To wait for the rest |
|---|---|---|
| Putting the component in the page | The template, the attribute callbacks, the `useChange` values | `onConnect()`: `await Jadis.settled()` |
| `element.setAttribute(…)` | Nothing | The attribute's callback: `await Promise.resolve()` |
| `field.set(value)` | The callback | Nothing |
| `element.remove()` | Nothing | `onDisconnect()`: `await Promise.resolve()` |

Do not wait for a fixed time. A request a component starts is not covered either: replace it with a fake, and wait for what the component draws, for instance with `vi.waitFor()`. With fake timers, see [Waiting for `onConnect()`](./lifecycle.md#waiting-for-onconnect).

## Act like the person

- **Click**: `button.click()`. On a checkbox it also fires `input` and `change`.
- **Type in a field**: set `field.value`, then `field.dispatchEvent(new Event('input'))`.
- **Send a form**: `form.requestSubmit()`, which runs the browser's validation first.

To check what a component reports, register a spy on its events:

```typescript
const onGreet = vi.fn();
input.events.register('greet', onGreet);
await Jadis.settled();

input.shadowRoot?.querySelector('button')?.click();

expect(onGreet).toHaveBeenCalledWith('Ada', expect.any(CustomEvent));
```

## Test a page with the router

A router listens on `window`: give it a signal, and abort it after each test.

```typescript
const stop = new AbortController();

history.replaceState({}, '', '/orders/42');
new Router(routes, { signal: stop.signal }).mountOn(document.body);
await Jadis.settled(); // the page's onConnect, and its first onRoute

expect(document.querySelector('order-page')).not.toBeNull();
stop.abort();
```

## Test in a real browser

jsdom has no layout: every size is 0. It has no shared stylesheets either, and CSS files are empty in Vitest by default. Use Playwright for styles and sizes, links and history, keyboard and focus:

```typescript
import { expect, test } from '@playwright/test';

test('counts a click', async ({ page }) => {
  await page.goto('/');
  const counter = page.locator('click-counter');

  await counter.getByRole('button', { name: 'Click me' }).click();

  await expect(counter).toContainText('Clicks: 1');
});
```

Playwright's locators go through open shadow roots, and its `expect` waits on its own: `onConnect()` needs no wait.

## See Also

- [Lifecycle](./lifecycle.md): what runs at once, and what runs a task later.
- [`createElement()`](../api/create-element.md): its options and types.
