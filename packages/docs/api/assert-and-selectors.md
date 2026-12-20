# `assert()`

A small helper the library uses itself, exported for your own validation code.

## Import

```typescript
import { assert } from '@jadis/core';
```

## `assert()`

Narrows a condition for TypeScript and throws when it fails at runtime.

### Signature

```typescript
assert(condition: unknown, message: string): asserts condition;
```

| Parameter | Type | Description |
|---|---|---|
| `condition` | `unknown` | The condition that must hold |
| `message` | `string` | The message of the thrown `Error` |

Because it declares `asserts condition`, the compiler treats the condition as true on the lines that follow:

```typescript
import { assert, Jadis } from '@jadis/core';

class Chart extends Jadis {
  static readonly selector = 'data-chart';

  onConnect() {
    const canvas = this.shadowRoot?.querySelector('canvas');
    assert(canvas, 'Chart template is missing its canvas');
    // canvas is an Element here, not Element | undefined
    canvas.setAttribute('width', '600');
  }
}
```

:::info Always thrown
Unlike a bare-metal `console.assert` or an optimiser's `invariant`, this check is never compiled away. Use it for the conditions your own code produces — a template you forgot to update, an option you require — and handle user input with ordinary checks and an error message.
:::

## `isComponentSelector()`

Documented with [`createSelector()`](./create-selector.md#iscomponentselector), the same test with a throw at the end.

## See also

- [`createSelector()`](./create-selector.md): checking a component's selector.
