# Build a Form

This guide builds a newsletter form that checks its field, sends it, and shows what happened. It uses the browser's own `<form>`: validation, the Enter key and `FormData` come with it.

## Send the data

Keep the request out of the component. It can then be tested, and replaced, without a page:

```typescript
// src/services/newsletter.ts
export type SubscribeResult = { ok: true } | { ok: false; message: string };

export async function subscribe(email: string, signal: AbortSignal): Promise<SubscribeResult> {
  const response = await fetch('/api/subscribe', {
    body: JSON.stringify({ email }),
    headers: { 'content-type': 'application/json' },
    method: 'POST',
    signal,
  });
  return response.ok ? { ok: true } : { ok: false, message: await response.text() };
}
```

## Write the form

One `useChange` field holds the form's state, and one method draws it:

```tsx
// src/components/NewsletterForm.tsx
import { Jadis } from '@jadis/core';

import { subscribe } from '../services/newsletter';

type FormState = { status: 'idle' | 'sending' | 'done' } | { status: 'failed'; message: string };

const MESSAGES: Record<'idle' | 'sending' | 'done', string> = {
  done: 'Thanks! Check your inbox.',
  idle: '',
  sending: 'Sending…',
};

export class NewsletterForm extends Jadis {
  static readonly selector = 'newsletter-form';

  private readonly _refs = this.useRefs((ref) => ({
    form: ref('form'),
    submit: ref('button'),
    message: ref('p'),
  }));

  private readonly _state = this.useChange<FormState>({ status: 'idle' }, (state) => this.drawState(state));

  templateHtml(): Node {
    return (
      <form>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required />
        <button type="submit">Subscribe</button>
        <p role="status" />
      </form>
    );
  }

  onConnect(): void {
    this.on(this._refs.form, 'submit', (event) => {
      event.preventDefault(); // the browser would load a page
      void this.send(new FormData(this._refs.form));
    });
  }

  private async send(fields: FormData): Promise<void> {
    this._state.set({ status: 'sending' });
    try {
      const result = await subscribe(String(fields.get('email')), this.killSignal);
      this._state.set(result.ok ? { status: 'done' } : { message: result.message, status: 'failed' });
    } catch {
      if (!this.killSignal.aborted) {
        this._state.set({ message: 'The network failed. Try again.', status: 'failed' });
      }
    }
  }

  private drawState(state: FormState): void {
    this._refs.submit.disabled = state.status === 'sending';
    this._refs.message.textContent = 'message' in state ? state.message : MESSAGES[state.status];
  }
}

NewsletterForm.register();
```

- **Validation**: the browser checks `required` and `type="email"`, and fires `submit` only when the fields are valid.
- **Sending twice**: the button is disabled while the request runs.
- **Leaving**: `killSignal` cancels the request when the form leaves the page, and the `catch` then draws nothing.

## Show your own error messages

Add `noValidate` to the form to stop the browser's messages, then ask each field in the `submit` listener:

```tsx
this.on(this._refs.form, 'submit', (event) => {
  event.preventDefault();
  const { email, error } = this._refs;
  error.textContent = email.validationMessage; // '' when the field is valid
  if (email.validity.valid) {
    void this.send(new FormData(this._refs.form));
  }
});
```

`email.setCustomValidity('…')` adds a rule of your own; `setCustomValidity('')` lifts it.

## Read and write the fields

Use the elements' properties: `input.value`, `checkbox.checked`, `select.value`. `form.reset()` gives every field its first value back.

A `<form>` and its fields must be in the same component: a field inside a child's shadow root is not part of its parent's form. A component that should itself be a field needs the platform's [form-associated custom elements](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements#form-associated_custom_elements), which work on a *Jadis* class as on any other.

## See Also

- [`useChange()`](../state/use-change.md): the field that holds the state.
- [Test a Component](./testing.md): sending a form in a test.
- [Routed Pages](../routing/routed-pages.md#holding-the-person-back-canleave): keeping a person from losing what they typed.
