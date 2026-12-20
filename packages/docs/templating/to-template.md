# `toTemplate()` and components in a template

*Jadis* components can be used directly as JSX elements in `templateHtml()`. This is the recommended approach for embedding components.

## Using JSX (recommended)

Use the component's tag name, or its class (`<UserProfile />`), whose public fields then type the props:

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

### Passing props

A JSX prop on a component sets a **property** of the element; when the property is a `useChange` field, its `.set()` is called. To set an attribute, use `attrs`:

```tsx
<name-input label="Your name" attrs={{ name: 'person' }} />
```

[JSX props](../api/jsx-css-helpers.md#props) lists every rule, and [Templates](../guides/templates.md#using-jadis-components) why a component is registered before it is rendered.

### Passing slotted content (children)

JSX naturally handles children through children nodes:

```tsx
templateHtml(): Node {
  return (
    <collapsible-panel>
      <h1 class="title">My Title</h1>
      <p class="content">My content</p>
    </collapsible-panel>
  );
}
```

## Using `toTemplate()` programmatically

The `toTemplate()` static method is still available for creating component instances programmatically:

```tsx
templateHtml(): Node {
  return (
    <div>
      {MyComponent.toTemplate(
        { props: { label: 'Your name' } },
        document.createDocumentFragment()
      )}
    </div>
  );
}
```

### With slotted content

```typescript
const fragment = document.createDocumentFragment();
fragment.appendChild(document.createTextNode('Hello'));

const component = MyComponent.toTemplate(
  { attrs: { class: 'container' }, props: { title: 'My Title' } },
  fragment
);
```

:::warning The slotted content is copied
`toTemplate()` slots a copy of the fragment (`cloneNode(true)`): listeners added to its nodes, and properties set on its components, do not come along. To slot the nodes themselves, write them as JSX children, or append them to the component it returns: `component.append(fragment)`.
:::
