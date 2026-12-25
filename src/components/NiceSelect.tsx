import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';

export interface NiceSelectOption {
  value: string;
  label: string;
}

interface NiceSelectProps {
  id?: string;
  name?: string;
  value: string;
  options: readonly NiceSelectOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  className?: string;
}

const NICE_SELECT_OPEN_EVENT = 'bonsai-nice-select-open';

export function NiceSelect({
  id,
  name,
  value,
  options,
  onChange,
  ariaLabel,
  ariaLabelledBy,
  className,
}: NiceSelectProps) {
  const instanceId = useId();
  const listId = `${instanceId}-list`;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const [focusIndex, setFocusIndex] = useState(selectedIndex);
  const selectedOption = options[selectedIndex];

  useEffect(() => {
    const onOtherOpen = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== instanceId) {
        setOpen(false);
      }
    };
    document.addEventListener(NICE_SELECT_OPEN_EVENT, onOtherOpen);
    return () => document.removeEventListener(NICE_SELECT_OPEN_EVENT, onOtherOpen);
  }, [instanceId]);

  useEffect(() => {
    if (!open) return;

    const onDocumentClick = (event: globalThis.MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (rootRef.current?.contains(target)) return;
      setOpen(false);
    };

    document.addEventListener('click', onDocumentClick);
    return () => document.removeEventListener('click', onDocumentClick);
  }, [open]);

  const openDropdown = () => {
    document.dispatchEvent(new CustomEvent<string>(NICE_SELECT_OPEN_EVENT, { detail: instanceId }));
    setFocusIndex(selectedIndex);
    setOpen(true);
  };

  const closeDropdown = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) rootRef.current?.focus();
  };

  const selectOption = (nextValue: string) => {
    onChange(nextValue);
    closeDropdown(true);
  };

  const handleRootClick = () => {
    if (open) closeDropdown(true);
    else openDropdown();
  };

  const handleOptionClick = (event: MouseEvent<HTMLLIElement>, nextValue: string) => {
    event.stopPropagation();
    selectOption(nextValue);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = event.key;

    if (key === ' ' || key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      if (open) {
        const option = options[focusIndex] ?? options[selectedIndex];
        if (option) selectOption(option.value);
      } else {
        openDropdown();
      }
      return;
    }

    if (key === 'ArrowDown') {
      event.preventDefault();
      event.stopPropagation();
      if (!open) openDropdown();
      else setFocusIndex((index) => Math.min(options.length - 1, index + 1));
      return;
    }

    if (key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      if (!open) openDropdown();
      else setFocusIndex((index) => Math.max(0, index - 1));
      return;
    }

    if (key === 'Escape') {
      if (!open) return;
      event.preventDefault();
      event.stopPropagation();
      closeDropdown(true);
      return;
    }

    if (key === 'Tab' && open) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  return (
    <>
      <select
        id={id}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        tabIndex={-1}
        aria-hidden="true"
        style={{ display: 'none' }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <div
        ref={rootRef}
        className={`nice-select${className ? ` ${className}` : ''}${open ? ' open' : ''}`}
        tabIndex={0}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        onClick={handleRootClick}
        onKeyDown={handleKeyDown}
      >
        <span className="current">{selectedOption?.label ?? ''}</span>
        <ul className="list" id={listId} role="listbox">
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isFocused = open && index === focusIndex;
            const className = [
              'option',
              isSelected ? 'selected' : '',
              isFocused ? 'focus' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <li
                key={option.value}
                data-value={option.value}
                className={className}
                role="option"
                aria-selected={isSelected}
                onClick={(event) => handleOptionClick(event, option.value)}
              >
                {option.label}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
