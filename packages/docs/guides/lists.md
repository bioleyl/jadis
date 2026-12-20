# Update a List

A template is drawn once, so a list that changes is drawn by your code. Choose by what the rows hold:

| Your list | What to do |
|---|---|
| Never changes | Write it in the template: `<ul>{items.map((item) => <li>{item}</li>)}</ul>` |
| Changes, and its rows only show data | [Draw all the rows again](#draw-all-the-rows-again) |
| Changes, and its rows have focus, fields, state or animations, or there are many | [Keep the rows](#keep-the-rows) |

## Draw all the rows again

Hold the items in a `useChange` field, and replace the rows when it changes:

```tsx
import { Jadis } from '@jadis/core';

interface Order {
  id: string;
  number: string;
}

export class OrderList extends Jadis {
  static readonly selector = 'order-list';

  private readonly _refs = this.useRefs((ref) => ({
    empty: ref('p'),
    list: ref('ul'),
  }));

  readonly orders = this.useChange<Order[]>([], (orders) => {
    this._refs.empty.hidden = orders.length > 0;
    this._refs.list.replaceChildren(...orders.map((order) => <li>{order.number}</li>));
  }, { immediate: true });

  templateHtml(): Node {
    return (
      <>
        <p>No orders yet.</p>
        <ul />
      </>
    );
  }
}

OrderList.register();
```

Change the list by setting a **new** array: `list.orders.set((orders) => [...orders, order])`.

## Keep the rows

Drawing a row again loses what it held: the focus, the text being typed, an open menu. Keep the rows in a `Map`, by the id of their item, and change only those that need it.

First, a row that shows one item and reports what the person does:

```tsx
// src/components/TodoRow.tsx
import { Jadis } from '@jadis/core';

export interface Todo {
  id: string;
  text: string;
  done: boolean;
}

export class TodoRow extends Jadis {
  static readonly selector = 'todo-row';

  readonly events = this.useEvents<{ toggle: string; delete: string }>();

  private readonly _refs = this.useRefs((ref) => ({
    done: ref('input'),
    text: ref('label'),
    delete: ref('button'),
  }));

  readonly todo = this.useChange<Todo>({ done: false, id: '', text: '' }, (todo) => {
    this._refs.done.checked = todo.done;
    this._refs.text.textContent = todo.text;
  });

  templateHtml(): Node {
    return (
      <>
        <input id="done" type="checkbox" />
        <label htmlFor="done" />
        <button type="button" aria-label="Delete">×</button>
      </>
    );
  }

  onConnect(): void {
    this.on(this._refs.done, 'change', () => this.events.emit('toggle', this.todo.get().id));
    this.on(this._refs.delete, 'click', () => this.events.emit('delete', this.todo.get().id));
  }
}

TodoRow.register();
```

Then the list, which matches its rows to its items:

```tsx
// src/components/TodoList.tsx
import { Jadis } from '@jadis/core';

import { type Todo, TodoRow } from './TodoRow';

export class TodoList extends Jadis {
  static readonly selector = 'todo-list';

  private readonly _rows = new Map<string, TodoRow>();

  private readonly _refs = this.useRefs((ref) => ({ list: ref('div') }));

  readonly todos = this.useChange<Todo[]>([], (todos) => this.drawTodos(todos));

  templateHtml(): Node {
    return <div />;
  }

  private drawTodos(todos: Todo[]): void {
    this.removeGoneRows(todos);
    todos.forEach((todo, index) => {
      const row = this._rows.get(todo.id) ?? this.createRow(todo.id);
      if (row.todo.get() !== todo) {
        row.todo.set(todo); // only the rows whose item changed
      }
      this.placeRow(row, index);
    });
  }

  private removeGoneRows(todos: Todo[]): void {
    const ids = new Set(todos.map((todo) => todo.id));
    for (const [id, row] of this._rows) {
      if (!ids.has(id)) {
        row.remove();
        this._rows.delete(id);
      }
    }
  }

  // A row already in place is left alone: moving it would take its focus.
  private placeRow(row: TodoRow, index: number): void {
    const current = this._refs.list.children.item(index);
    if (current !== row) {
      this._refs.list.insertBefore(row, current);
    }
  }

  private createRow(id: string): TodoRow {
    const row: TodoRow = <TodoRow onToggle={() => this.toggle(id)} onDelete={() => this.deleteTodo(id)} />;
    this._rows.set(id, row);
    return row;
  }

  private toggle(id: string): void {
    this.todos.set((todos) => todos.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)));
  }

  private deleteTodo(id: string): void {
    this.todos.set((todos) => todos.filter((todo) => todo.id !== id));
  }
}

TodoList.register();
```

- **Replace the items you change, and keep the others.** `map` gives a new object for the item toggled and the same object for the rest: comparing objects is enough to find the rows to draw.
- **A moved row is not disconnected**: its listeners and its state go with it ([Moves](./lifecycle.md#moves)).
- **A removed row cleans up after itself**: its listeners end with its `killSignal`.
- The method is `deleteTodo`, not `remove`: every element already has a `remove()`.

## See Also

- [`useChange()`](../state/use-change.md): why to replace a value instead of changing it in place.
- [JSX events](../api/jsx-css-helpers.md#events): `onToggle` and the other events of a component.
- [Build a Form](./forms.md): a field to add an item.
