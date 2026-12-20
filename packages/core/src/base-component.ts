/** biome-ignore-all lint/complexity/noThisInStatic: I explicitly need to refer to "this" and not Jadis for code hint when creating components */

import { assert } from './helpers/assert.helper';
import { ATTRIBUTE_BINDINGS, defaultAttributeParser } from './helpers/attribute.helper';
import { ChangeHandler } from './helpers/change.helper';
import { connectionsSettled, deferred, onConnectEnded, onConnectScheduled } from './helpers/connection.helper';
import { createElement } from './helpers/element.helper';
import { isOwnEvent } from './helpers/event.helper';
import { canAdoptStyleSheets, holdsStyleSheets, sharedStyleSheet } from './helpers/style.helper';
import { removeServerTemplate, TEMPLATE_START } from './helpers/template.helper';

import type { Bus } from './helpers/bus.helper';
import type {
  ComponentJsxProps,
  ComponentSelector,
  ElementValues,
  EventKey,
  EventSchema,
  KeysWithoutUndefined,
  KeysWithUndefined,
  OptionsWithProps,
  SchemaToEvents,
  SelectorToElementWithFallback,
} from './helpers/type.helper.ts';
import type { Deferred } from './types/connection.type';
import type {
  AttributeBinding,
  AttributeParser,
  ChangeOptions,
  TranslationSource,
  UseChangeHandler,
  UseEventsHandler,
  UseRefsRef,
} from './types/jadis.type';

type AttributeCallback = (value: string | null, oldValue: string | null) => void;
type AttributeCallbacks<Attribute extends string> = Record<Attribute, AttributeCallback>;

// The `ref` useRefs collects its queries with: it hands back the query, not
// the element its signatures promise, and the getters look the element up.
function collectRefQuery<Element extends HTMLElement = HTMLElement, Tag extends string = string>(
  query: Tag
): SelectorToElementWithFallback<Tag, Element>;
function collectRefQuery<Component extends JadisConstructor>(component: Component): InstanceType<Component>;
function collectRefQuery(target: string | JadisConstructor): string {
  return typeof target === 'string' ? target : target.selector;
}

export interface JadisConstructor<T extends Jadis = Jadis> {
  new (): T;
  readonly selector: ComponentSelector;
  readonly template: string;
  readonly observedAttributes: Array<string>;
  readonly useShadowDom: boolean;
  readonly __jadisProps: ComponentJsxProps<T>;
}

/**
 * Base class for all Jadis components.
 * It provides a structure for creating web components with a shadow DOM,
 * event handling, and attribute management.
 */
export abstract class Jadis extends HTMLElement {
  static readonly selector: ComponentSelector;
  static readonly template: string = '';
  static readonly observedAttributes: Array<string> = [];
  /** Whether to use Shadow DOM for this component */
  static readonly useShadowDom: boolean = true;
  /** Marker for JSX attribute type inference — static version for JadisConstructor compat */
  static readonly __jadisProps: Record<string, unknown> = {};
  /** Instance-level access for JSX attribute type inference — resolves per-subclass */
  get __jadisProps(): ComponentJsxProps<this> {
    const props = (this.constructor as unknown as Record<string, unknown>).__jadisProps;
    return (props ?? {}) as ComponentJsxProps<this>;
  }

  readonly shadowRoot: ShadowRoot | null = null;
  protected readonly attributesCallback: Partial<Record<string, AttributeCallback>> = {};
  /** The `useChange` fields bound to attributes, for a server render to write their values back. */
  private readonly _bindings: AttributeBinding[] = [];

  /**
   * Actions waiting for the component to connect. They run during the
   * connection, once the template exists and before the browser paints.
   */
  protected onConnectActions: Array<() => void> = [];

  /** Actions that run at every connection, after the ones waiting for it. */
  private readonly _connectionActions: Array<() => void> = [];
  private _abortController = new AbortController();
  private _attributeObserver: MutationObserver | null = null;
  private _attributesInitialized = false;
  /**
   * The value each observed attribute had when its callback last ran. A component that comes back hears only of the
   * attributes that changed while it was away: an unchanged one would give its first value again, over what was set
   * since (the text typed in a field whose `value` the page wrote). Made at the first attribute told: most
   * components of a page observe none, and there may be thousands of them.
   */
  private _toldAttributes: Map<string, string | null> | undefined;
  private _isConnected = false;
  private _hasRendered = false;
  /** The first node of the template, for a component without shadow root: where a server render marks it. */
  private _templateStart: Node | null = null;
  /** A disconnection waiting a microtask: a connection before it ends means the element was moved. */
  private _leaving = false;
  /** Whether the `onConnect` of the current connection has returned. */
  private _onConnectDone = false;
  /** Whether the `onConnect` of the current connection is counted among those `Jadis.settled()` waits for. */
  private _onConnectCounted = false;
  /** What `connected` gave while that `onConnect` was still to come. Made when asked: most components never are. */
  private _connectionWaiter: Deferred | undefined;

  /**
   * Callback invoked when the component is connected to the DOM.
   * This method can be overridden to perform actions when the component is added to the document.
   * This is the place to initialize component state, start any necessary processes and add event listeners.
   */
  onConnect?(): void;

  /**
   * Callback invoked when the component is disconnected from the DOM.
   */
  onDisconnect?(): void;

  /**
   * The HTML template for the component.
   * This method should return a string containing the HTML structure of the component.
   * It can be overridden to provide custom templates.
   * @returns The HTML template as a string
   * @example
   * ```typescript
   * templateHtml() {
   *   return `<div>Hello, World!</div>`;
   * }
   * ```
   */
  templateHtml?(): Node;

  /**
   * The CSS styles for the component.
   * This method should return a string containing the CSS styles for the component.
   * It can be overridden to provide custom styles. The CSS becomes one stylesheet, made once and adopted by the
   * shadow root of every instance: return the same text for each, and give an instance its own values through custom
   * properties. Without a shadow root, where roots cannot adopt a stylesheet (jsdom), or when `templateHtml()` holds a
   * `<style>` or a linked stylesheet of its own, a `<style>` before the template holds the CSS.
   * @returns The CSS styles as a string
   * @example
   * ```typescript
   * templateCss() {
   *   return `:host { display: block; }`;
   * }
   * ```
   */
  templateCss?(): string;

  constructor() {
    super();
    if ((this.constructor as JadisConstructor).useShadowDom) {
      this.shadowRoot = this.attachShadow({ mode: 'open' });
    }
  }

  /**
   * Creates a new instance with the defined children
   * @param options An optional set of properties and attributes to set on the component {attrs: {}, props: {}}
   * @param slotted The DOM to slot inside the component
   * @returns The created component instance
   */
  static toTemplate<T extends Jadis>(
    this: JadisConstructor<T>,
    options: OptionsWithProps<ElementValues<T>> = {},
    slotted: DocumentFragment = document.createDocumentFragment()
  ): T {
    const element = createElement(this.selector, options);
    element.appendChild(slotted.cloneNode(true));
    return element;
  }

  /**
   * Registers the component as a custom element.
   * This method should be called once to define the custom element in the browser.
   * It checks if the selector is defined and if the custom element is not already registered.
   * @throws Will throw an error if the selector is not defined for the component
   */
  static register(): void {
    assert(this.selector, `selector is not defined for ${this.name}`);
    if (!customElements.get(this.selector)) {
      customElements.define(this.selector, this.typeOfClass);
    }
  }

  static toString(): string {
    return this.selector;
  }

  /**
   * Checks if the component is connected to the DOM.
   * @returns True if the component is connected, false otherwise
   */
  get isConnected(): boolean {
    return this._isConnected;
  }

  /**
   * Resolves once the `onConnect` of this connection has returned, a task after the component connected: from then
   * on its listeners are wired, and code outside it (a parent, a test) can use it. Resolved already when that is
   * done; before the first connection and after a removal, it waits for the next one. A removal before `onConnect`
   * ran resolves it too, without calling `onConnect`: nothing went wrong. Each connection has its own promise.
   * @example
   * ```typescript
   * await input.connected;
   * input.focus();
   * ```
   */
  get connected(): Promise<void> {
    if (this._onConnectDone) {
      return Promise.resolve();
    }
    this._connectionWaiter ??= deferred();
    return this._connectionWaiter.promise;
  }

  /**
   * Resolves once no component has an `onConnect` left to call, those an `onConnect` connected included, and the
   * router has given the page it showed its route (`onRoute`): one wait covers a page just drawn, mainly in tests.
   * It does not wait for what a component starts later (a request, a timer). With fake timers, run the pending ones
   * before restoring the real ones: a dropped timer's `onConnect` never comes.
   * @example
   * ```typescript
   * document.body.append(page);
   * await Jadis.settled();
   * ```
   */
  static settled(): Promise<void> {
    return connectionsSettled();
  }

  connectedCallback(): void {
    if (this._leaving) {
      // Moved: disconnected and connected again in one go, the element stays as it was.
      this._leaving = false;
      return;
    }

    if (this._abortController.signal.aborted) {
      this._abortController = new AbortController();
    }

    this.renderTemplate();
    this._isConnected = true;
    // Attributes apply first, then the changes made before the connection,
    // then the texts, all before the browser paints. A waiting change calls
    // back with the value current then, so an attribute set on the element
    // still wins over a property set before it was connected, and a callback
    // writing an attribute on the element cannot overwrite one it was written
    // with. The texts are drawn last, from values that are all settled.
    this.observeAttributes();
    this.runConnectActions();
    this.runConnectionActions();

    // A removal before this task ends the connection it was scheduled for: the next connection schedules its own
    // onConnect, and running this one too would wire its listeners twice, on the next connection's kill signal.
    const connection = this._abortController.signal;
    onConnectScheduled();
    this._onConnectCounted = true;
    setTimeout(() => this.runOnConnect(connection));
  }

  /** Calls `onConnect` for a connection still there, then tells those waiting for it, whether it returned or threw. */
  private runOnConnect(connection: AbortSignal): void {
    if (connection.aborted) {
      return;
    }
    try {
      this.onConnect?.();
    } finally {
      this.endConnecting(true);
      this.uncountOnConnect();
    }
  }

  /** Resolves what `connected` gave: `onConnect` returned, or the component left before it was called. */
  private endConnecting(onConnectDone: boolean): void {
    this._onConnectDone = onConnectDone;
    this._connectionWaiter?.resolve();
    this._connectionWaiter = undefined;
  }

  /**
   * Takes the `onConnect` of this connection out of those `Jadis.settled()` waits for: it ran, or a removal ended its
   * connection. The removal does not leave it to the task, which may never come (fake timers dropped by a test).
   */
  private uncountOnConnect(): void {
    if (!this._onConnectCounted) {
      return;
    }
    this._onConnectCounted = false;
    onConnectEnded();
  }

  private runConnectActions(): void {
    const actions = this.onConnectActions;
    this.onConnectActions = [];
    for (const action of actions) {
      action();
    }
  }

  private runConnectionActions(): void {
    for (const action of this._connectionActions) {
      action();
    }
  }

  disconnectedCallback(): void {
    // A move (append, insertBefore, replaceChildren of an element already in the page) disconnects the element and
    // connects it again in the same call: the disconnection waits a microtask, and a connection before it cancels
    // it, so listeners, the kill signal and the state go through a move untouched.
    this._leaving = true;
    queueMicrotask(() => this.leave());
  }

  /** Moved with `moveBefore()`: the element stays connected, as it was. */
  connectedMoveCallback(): void {
    // Nothing changes: the browser calls neither disconnectedCallback nor connectedCallback.
  }

  private leave(): void {
    if (!this._leaving) {
      return;
    }

    this._leaving = false;
    this._isConnected = false;
    this._attributeObserver?.disconnect();
    this._attributeObserver = null;
    this._attributesInitialized = false;
    this._abortController.abort();
    this.endConnecting(false);
    this.uncountOnConnect();
    this.onDisconnect?.();
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    this._toldAttributes ??= new Map();
    this._toldAttributes.set(name, newValue);
    this.attributesCallback[name]?.(newValue, oldValue);
  }

  private observeAttributes(): void {
    if (this._attributeObserver || Object.keys(this.attributesCallback).length === 0) {
      return;
    }

    this._attributeObserver = new MutationObserver((records) => {
      const changedAttributes = new Map<string, string | null>();

      for (const record of records) {
        if (record.attributeName && !changedAttributes.has(record.attributeName)) {
          changedAttributes.set(record.attributeName, record.oldValue);
        }
      }

      for (const [name, oldValue] of changedAttributes) {
        this.attributeChangedCallback(name, oldValue, this.getAttribute(name));
      }
    });
    this._attributeObserver.observe(this, { attributeOldValue: true, attributes: true });

    if (this._attributesInitialized) {
      return;
    }

    this._attributesInitialized = true;
    for (const name of Object.keys(this.attributesCallback)) {
      this.tellAttributeIfChanged(name);
    }
  }

  /**
   * Runs an attribute's callback at a connection when its value is not the one the callback last heard: at the first
   * connection for an attribute that is there, at a return for one set, changed or removed meanwhile.
   */
  private tellAttributeIfChanged(name: string): void {
    const value = this.getAttribute(name);
    const told = this._toldAttributes?.get(name) ?? null;
    if (value !== told) {
      this.attributeChangedCallback(name, told, value);
    }
  }

  /**
   * Returns the AbortSignal associated with this component.
   * This signal can be used to cancel ongoing operations or event listeners.
   * @returns The AbortSignal for this component
   */
  protected get killSignal(): AbortSignal {
    return this._abortController.signal;
  }

  /**
   * Retrieves an element from the component's template.
   * @param query The query string to find the element
   * @returns The found element
   * @throws Will throw an error if the element is not found
   */
  protected getElement<Element extends HTMLElement, Tag extends string = string>(
    query: Tag
  ): SelectorToElementWithFallback<Tag, Element> {
    const el = query.split('>>>').reduce((nextEl: HTMLElement, nextQuery: string) => {
      const found = (nextEl.shadowRoot ?? nextEl).querySelector<HTMLElement>(nextQuery);
      assert(found, `Jadis.getElement: ${nextQuery} element is not reachable`);
      return found;
    }, this);
    assert(el, `${query} element is not reachable`);

    return el as SelectorToElementWithFallback<Tag, Element>;
  }

  /**
   * Toggles a class on the component based on a condition.
   * If the condition is true, the class will be added; if false, it will be removed.
   * @param className The name of the class to toggle
   * @param condition The binary condition to determine whether to add or remove the class
   */
  protected toggleClass(className: string, condition: boolean): void {
    this.classList[condition ? 'add' : 'remove'](className);
  }

  /**
   * Registers a callback for a specific event on a bus.
   * @param bus The event bus to register the callback on
   * @param eventName The event name to listen to
   * @param callback The callback to invoke when the event is emitted
   */
  protected onBus<BusType extends Record<string, unknown>, K extends KeysWithoutUndefined<BusType>>(
    bus: Bus<BusType>,
    eventName: K,
    callback: (detail: BusType[K]) => void
  ): void;
  protected onBus<BusType extends Record<string, unknown>, K extends KeysWithUndefined<BusType>>(
    bus: Bus<BusType>,
    eventName: K,
    callback: (detail?: BusType[K]) => void
  ): void;
  protected onBus<BusType extends Record<string, unknown>>(
    bus: Bus<BusType>,
    eventName: EventKey<BusType>,
    // biome-ignore lint/suspicious/noExplicitAny: Needed for event listener callback
    callback: (...args: any[]) => void
  ): void {
    // biome-ignore lint/suspicious/noExplicitAny: Needed for event listener callback
    (bus.register as (event: EventKey<BusType>, cb: (...args: any[]) => void, signal: AbortSignal) => void)(
      eventName,
      callback,
      this.killSignal
    );
  }

  /**
   * Draws the component's texts in the language shown: at every connection, once the template exists and before
   * the browser paints, then at each language change while the component is connected.
   * Call it once, in the constructor: a language changed while the component was away is drawn when it comes back.
   * @param translator The translator whose language the texts follow
   * @param draw Writes the texts in the DOM
   * @example
   * constructor() {
   *   super();
   *   this.useTranslation(i18n, () => {
   *     this._refs.title.textContent = i18n.t('cart.title');
   *   });
   * }
   */
  protected useTranslation<Locale extends string>(translator: TranslationSource<Locale>, draw: () => void): void {
    const follow = (): void => {
      draw();
      translator.bus.register('change', draw, this.killSignal);
    };
    this._connectionActions.push(follow);
    if (this._isConnected) {
      follow();
    }
  }

  /**
   * Creates attribute getters and registers their change callbacks.
   * Changes are observed automatically while the component is connected.
   * @param callbacks A callback for each attribute to observe.
   * @returns An object with getters that retrieve the current attribute values.
   */
  protected useAttributes<Attr extends string>(callbacks: AttributeCallbacks<Attr>): Record<Attr, string | null> {
    const attributeNames = Object.keys(callbacks) as Attr[];
    Object.assign(this.attributesCallback, callbacks);
    if (this._isConnected) {
      this.observeAttributes();
    }

    return attributeNames.reduce(
      (acc, name) => {
        Object.defineProperty(acc, name, {
          enumerable: true,
          get: () => this.getAttribute(name),
        });
        return acc;
      },
      {} as Record<Attr, string | null>
    );
  }

  /**
   * Creates a handler for events on the component.
   * This handler allows registering and emitting events in a type-safe manner.
   * A callback gets the event's detail, then the event itself, which it can cancel (`event.preventDefault()`):
   * `emit` then returns false, for the component to leave out what it was about to do. It hears the component's own
   * events only, not an event of the same name that bubbles up from an element slotted into the component.
   * @template EventTypes The type of events to handle
   * @returns An object with methods to register and emit events
   * @example
   * // Typescript usage:
   * const events = this.useEvents<{ someEvent: string }>();
   * events.register('someEvent', (detail) => {
   *   console.log('Event detail:', detail);
   * });
   * events.emit('someEvent', 'Hello World');
   *
   * // Javascript usage:
   * const events = this.useEvents({someEvent: String});
   * events.register('someEvent', (detail) => {
   *   console.log('Event detail:', detail);
   * });
   * events.emit('someEvent', 'Hello World');
   */
  protected useEvents<TEvents extends Record<string, unknown>>(): Readonly<UseEventsHandler<TEvents>>;
  protected useEvents<TSchema extends EventSchema>(
    schema: TSchema
  ): Readonly<UseEventsHandler<SchemaToEvents<TSchema>>>;
  protected useEvents(_schema?: EventSchema): Readonly<UseEventsHandler<Record<string, unknown>>> {
    const events = {
      // Cancelable: a listener that calls `event.preventDefault()` makes emit answer false.
      emit: (eventName: string, detail?: unknown): boolean =>
        this.dispatchEvent(new CustomEvent(eventName, { cancelable: true, detail })),

      // biome-ignore lint/suspicious/noExplicitAny: Needed for event listener callback
      register: (eventName: string, callback: (...args: any[]) => void): void => {
        const listener = (event: Event): void => {
          if (isOwnEvent(event, this)) {
            callback(event.detail, event);
          }
        };

        this.addEventListener(eventName, listener, { signal: this.killSignal });
      },
    };

    return Object.freeze(events) as Readonly<UseEventsHandler<Record<string, unknown>>>;
  }

  /**
   * Registers a callback for a specific event on an element, the window or the document.
   * The listener is removed when the component disconnects.
   * @param target The element, window or document to listen for events on
   * @param eventName The event key to listen for
   * @param callback The callback to invoke when the event is emitted
   */
  protected on<Element extends HTMLElement, EventName extends keyof HTMLElementEventMap>(
    target: Element,
    eventName: EventName,
    callback: (event: HTMLElementEventMap[EventName]) => void
  ): void;
  protected on<EventName extends keyof WindowEventMap>(
    target: Window,
    eventName: EventName,
    callback: (event: WindowEventMap[EventName]) => void
  ): void;
  protected on<EventName extends keyof DocumentEventMap>(
    target: Document,
    eventName: EventName,
    callback: (event: DocumentEventMap[EventName]) => void
  ): void;
  protected on(target: EventTarget, eventName: string, callback: (event: Event) => void): void {
    target.addEventListener(eventName, callback, {
      signal: this.killSignal,
    });
  }

  /**
   * Creates references to elements within the component's template.
   * This method allows you to define a mapping of element names to query selectors,
   * and it will return an object with getters for each element.
   * @template ElementMap A record mapping element names to their corresponding HTMLElement types
   * @param mapFn A function that takes a ref function and returns a mapping of element names to query selectors
   * or component classes; a class points at the first element matching its selector, typed as that component
   * @returns An object with getters for each referenced element
   * @throws Will throw an error if the element is not found
   * @example
   * const refs = this.useRefs((ref) => ({
   *   button: ref('button'),
   *   input: ref<HTMLInputElement>('input.my-input'),
   *   status: ref(StatusBadge),
   * }));
   *
   * // Usage:
   * refs.button.addEventListener('click', () => { ... });
   */
  protected useRefs<ElementMap extends Record<string, HTMLElement>>(
    mapFn: (ref: UseRefsRef) => ElementMap
  ): Readonly<ElementMap> {
    // Call mapFn with a dummy ref that just returns the query string
    // This allows us to extract the structure of the queries
    const structure = mapFn(collectRefQuery);

    return Object.freeze(
      Object.entries(structure).reduce((acc, [key, query]) => {
        Object.defineProperty(acc, key as keyof ElementMap, {
          configurable: false,
          enumerable: true,
          get: () => this.getElement(query as unknown as string),
        });
        return acc;
      }, {} as ElementMap)
    );
  }

  /**
   * Creates a change handler variable.
   * @param initialValue The initial value of the change handler variable
   * @param onChange A callback function that is called when the change handler variable changes
   * @param options Optional configuration for the change handler:
   * `immediate` calls onChange once with the initial value;
   * `attribute` sets the variable from that attribute, through `parse`
   * (by default from the initial value's type: text, a number, or present for true),
   * and turns `immediate` on unless it is given
   * @returns An object with `get` and `set` methods for the change handler variable
   * @example
   * readonly label = this.useChange('', (value) => { this.refs.label.textContent = value; }, { attribute: 'label' });
   */
  protected useChange<T>(
    initialValue: T,
    onChange: (newValue: T, oldValue: T) => void,
    options: ChangeOptions<T> = {}
  ): Readonly<UseChangeHandler<T>> {
    const { attribute, parse } = options;
    const immediate = options.immediate ?? attribute !== undefined;
    // Changes made while disconnected wait for the connection, then call
    // onChange once: with the value current then, and the value before the
    // first of them.
    const pending = { oldValue: initialValue, queued: false };
    const queue = (oldValue: T): void => {
      if (pending.queued) {
        return;
      }
      pending.queued = true;
      pending.oldValue = oldValue;
      this.onConnectActions.push(() => {
        pending.queued = false;
        onChange(handler.get(), pending.oldValue);
      });
    };
    const update = (newValue: T, oldValue: T): void => {
      if (this._isConnected) {
        onChange(newValue, oldValue);
        return;
      }
      queue(oldValue);
    };
    const handler = new ChangeHandler<T>(initialValue, update);

    if (immediate) {
      update(initialValue, initialValue);
    }
    if (attribute !== undefined) {
      this.bindAttribute(attribute, handler, parse ?? defaultAttributeParser(initialValue));
    }

    return handler;
  }

  private bindAttribute<T>(attribute: string, handler: ChangeHandler<T>, parse: AttributeParser<T>): void {
    this._bindings.push({ attribute, handler, parse } as AttributeBinding);
    this.useAttributes({ [attribute]: (value: string | null) => handler.set(parse(value)) });
  }

  /**
   * The `useChange` fields bound to attributes, for a server render to write the values set in code (a table's rows,
   * a page's data) as those attributes, so the browser's upgrade starts from the state the server drew.
   * @returns The bindings; none before the first connection, when the fields have not read their attributes yet
   */
  [ATTRIBUTE_BINDINGS](): readonly AttributeBinding[] {
    return this._hasRendered ? this._bindings : [];
  }

  private renderTemplate(): void {
    if (this._hasRendered) {
      return;
    }
    const template = this.buildTemplate();
    if (!this.shadowRoot) {
      // A server's markup holds the template already: it goes, the component's own render replaces it.
      removeServerTemplate(this);
      this._templateStart = template.firstChild;
    }
    (this.shadowRoot ?? this).appendChild(template);
    this._hasRendered = true;
  }

  /**
   * The first node of the template of a component without shadow root, which a server render marks so that the
   * browser's upgrade replaces the template instead of adding a second one.
   * @returns The node, or null with a shadow root or before the first connection
   */
  [TEMPLATE_START](): Node | null {
    return this._templateStart;
  }

  private buildTemplate(): DocumentFragment {
    const fragment = document.createDocumentFragment();

    const templateCss = this.templateCss?.();
    const htmlContent = this.templateHtml?.();
    if (templateCss) {
      this.applyStyles(templateCss, fragment, htmlContent);
    }

    if (htmlContent) {
      fragment.appendChild(htmlContent);
    }

    return fragment;
  }

  /**
   * A shadow root adopts the stylesheet the instances of the component share. A `<style>` at the start of the template
   * holds the CSS instead without a shadow root, where roots cannot adopt one (jsdom), and when the template brings
   * stylesheets of its own: a root applies its adopted stylesheets after those, and the template's rules must keep
   * coming after the component's CSS.
   */
  private applyStyles(css: string, fragment: DocumentFragment, template: Node | undefined): void {
    if (this.shadowRoot && canAdoptStyleSheets(this.shadowRoot) && !holdsStyleSheets(template)) {
      // First, so that the stylesheets the root adopted before its render still come after the component's CSS.
      this.shadowRoot.adoptedStyleSheets = [
        sharedStyleSheet(this.constructor, css),
        ...this.shadowRoot.adoptedStyleSheets,
      ];
      return;
    }
    const style = document.createElement('style');
    style.textContent = css;
    fragment.appendChild(style);
  }

  private static get typeOfClass(): JadisConstructor {
    return this.prototype.constructor as JadisConstructor;
  }
}
