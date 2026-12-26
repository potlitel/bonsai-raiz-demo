import {
  createElement,
  Fragment,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';

export interface TabItem<T extends string = string> {
  id: T;
  label: ReactNode;
}

export interface TabElementProps {
  role: 'tab';
  id: string;
  'data-tab-id': string;
  'aria-selected': boolean;
  'aria-controls': string;
  tabIndex: number;
  className: string;
}

interface TabsProps<T extends string> {
  items: Array<TabItem<T>>;
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  idPrefix: string;
  /** Clase de la lista `role="tablist"`. */
  listClassName?: string;
  /** Envuelve la lista en `<ul>`/`<div>` con hijos `<li role="presentation">`. */
  listAsList?: boolean;
  listItemClassName?: string;
  listPrefix?: ReactNode;
  listDataActive?: boolean;
  listWrapperTag?: 'div' | 'nav';
  listWrapperClassName?: string;
  listWrapperAriaLabel?: string;
  tabClassName?: string | ((active: boolean) => string);
  renderTab?: (tabProps: TabElementProps, item: TabItem<T>, active: boolean) => ReactNode;
  panelId?: string;
  /** `0` por defecto; usar `-1` cuando el panel ya contiene controles focuseables. */
  panelTabIndex?: number;
  panelClassName?: string;
  panelWrapperClassName?: string;
  /** Cambia la key del panel para reiniciar animaciones al activar otra pestaña. */
  panelKey?: string;
  children: ReactNode;
}

/**
 * Pestañas accesibles reutilizables: `tablist`/`tab`/`tabpanel`, `aria-selected`,
 * `aria-controls`/`aria-labelledby`, navegación ArrowLeft/ArrowRight/Home/End
 * con activación automática y foco visible del tema.
 */
export function Tabs<T extends string>({
  items,
  activeId,
  onChange,
  ariaLabel,
  idPrefix,
  listClassName,
  listAsList = true,
  listItemClassName,
  listPrefix,
  listDataActive = false,
  listWrapperTag = 'div',
  listWrapperClassName,
  listWrapperAriaLabel,
  tabClassName,
  renderTab,
  panelId,
  panelTabIndex = 0,
  panelClassName,
  panelWrapperClassName,
  panelKey,
  children,
}: TabsProps<T>) {
  const listRef = useRef<HTMLElement | null>(null);
  const resolvedPanelId = panelId ?? `${idPrefix}-panel`;

  const tabIdFor = (id: string) => `${idPrefix}-tab-${id}`;
  const panelIdFor = () => resolvedPanelId;

  const focusTab = (id: string) => {
    const container = listRef.current;
    if (!container) return;
    const tabs = Array.from(container.querySelectorAll<HTMLElement>('[data-tab-id]'));
    const next = tabs.find((tab) => tab.dataset.tabId === id);
    next?.focus();
  };

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-tab-id]');
    if (!target || !listRef.current?.contains(target)) return;
    event.preventDefault();
    const nextId = target.dataset.tabId;
    if (nextId && nextId !== activeId) onChange(nextId as T);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-tab-id]');
    if (!target || !listRef.current?.contains(target)) return;
    const currentIndex = items.findIndex((item) => item.id === target.dataset.tabId);
    if (currentIndex < 0) return;
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % items.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = items.length - 1;
    const nextItem = items[nextIndex];
    if (!nextItem) return;
    event.preventDefault();
    if (nextItem.id !== activeId) onChange(nextItem.id);
    focusTab(nextItem.id);
  };

  const listContent = items.map((item) => {
    const active = item.id === activeId;
    const resolvedClass =
      typeof tabClassName === 'function'
        ? tabClassName(active)
        : tabClassName ?? '';
    const tabProps: TabElementProps = {
      role: 'tab',
      id: tabIdFor(item.id),
      'data-tab-id': item.id,
      'aria-selected': active,
      'aria-controls': panelIdFor(),
      tabIndex: active ? 0 : -1,
      className: resolvedClass,
    };
    const tab = renderTab ? (
      renderTab(tabProps, item, active)
    ) : (
      <button type="button" {...tabProps}>
        {item.label}
      </button>
    );
    if (!listAsList) return <Fragment key={item.id}>{tab}</Fragment>;
    return (
      <li key={item.id} className={listItemClassName} role="presentation">
        {tab}
      </li>
    );
  });

  const list = createElement(
    listAsList ? 'ul' : 'div',
    {
      ref: listRef as React.Ref<HTMLElement>,
      className: listClassName,
      role: 'tablist',
      'aria-label': ariaLabel,
      ...(listDataActive ? { 'data-active': activeId } : {}),
      onClick: handleClick,
      onKeyDown: handleKeyDown,
    },
    <>
      {listPrefix}
      {listContent}
    </>,
  );

  const wrappedList = listWrapperClassName ? (
    createElement(
      listWrapperTag,
      {
        className: listWrapperClassName,
        ...(listWrapperAriaLabel ? { 'aria-label': listWrapperAriaLabel } : {}),
      },
      list,
    )
  ) : (
    list
  );

  const panel = (
    <div
      key={panelKey ?? activeId}
      className={panelClassName}
      id={resolvedPanelId}
      role="tabpanel"
      aria-labelledby={tabIdFor(activeId)}
      tabIndex={panelTabIndex}
    >
      {children}
    </div>
  );

  return (
    <>
      {wrappedList}
      {panelWrapperClassName ? (
        <div className={panelWrapperClassName}>{panel}</div>
      ) : (
        panel
      )}
    </>
  );
}
