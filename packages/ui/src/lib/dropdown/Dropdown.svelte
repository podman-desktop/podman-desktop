<script lang="ts">
import { faCaretDown, faCheck } from '@fortawesome/free-solid-svg-icons';
import { onMount, type Snippet } from 'svelte';

import type { IconType } from '../icons/Icon';
import Icon from '../icons/Icon.svelte';

interface Option {
  value: string;
  label: string;
  icon?: IconType;
}

interface Props {
  id?: string;
  name?: string;
  value?: string;
  disabled?: boolean;
  onChange?: (val: string) => void;
  options?: Option[];
  class?: string;
  ariaInvalid?: boolean | 'grammar' | 'spelling';
  ariaLabel?: string;
  left?: Snippet;
  children?: Snippet;
  /**
   * Truncate visible selected and option labels to the available width. Defaults to false.
   * Requires a constrained width, such as `class="w-48 grow-0"`.
   */
  truncate?: boolean;
  /** Render without the built-in trigger button or form inputs. Visibility is controlled externally via `opened`. */
  triggerless?: boolean;
  opened?: boolean;
  /** Use mouseup instead of click for item selection (useful for long-press triggered menus). */
  selectOnMouseUp?: boolean;
}
let {
  id,
  name,
  value = $bindable(),
  disabled,
  onChange = (): void => {},
  options = [],
  class: className = '',
  ariaInvalid = false,
  ariaLabel = '',
  left = undefined,
  children = undefined,
  truncate = false,
  triggerless = false,
  opened = $bindable(false),
  selectOnMouseUp = false,
}: Props = $props();

const valueId = $props.id();

let selectLabel: string = $derived(options.find(o => o.value === value)?.label ?? value ?? '');
let highlightIndex: number = $state(-1);
let comp: HTMLElement;

const pageStep: number = 10;

onMount(() => {
  if (!triggerless && !value && options?.length > 0) {
    value = options[0].value;
  }
});

function onKeyDown(e: KeyboardEvent): void {
  if (triggerless) return;
  switch (e.key) {
    case 'ArrowDown':
      onDownKey(e);
      break;
    case 'PageDown':
      onPageDownKey(e);
      break;
    case 'ArrowUp':
      onUpKey(e);
      break;
    case 'PageUp':
      onPageUpKey(e);
      break;
    case 'Escape':
      onEscKey(e);
      break;
    case 'Enter':
      onEnterKey(e);
      break;
  }
}

function onUpKey(e: KeyboardEvent): void {
  if (opened) {
    if (highlightIndex > 0) {
      highlightIndex--;
    } else if (highlightIndex === 0) {
      highlightIndex = -1;
      close();
    }
  }
  e.preventDefault();
}

function onPageUpKey(e: KeyboardEvent): void {
  if (opened) {
    highlightIndex = Math.max(0, highlightIndex - pageStep);
    e.preventDefault();
  }
}

function onDownKey(e: KeyboardEvent): void {
  if (opened) {
    if (highlightIndex < options.length - 1) {
      highlightIndex++;
    }
  } else {
    open();
  }
  e.preventDefault();
}

function onPageDownKey(e: KeyboardEvent): void {
  if (opened) {
    highlightIndex = Math.min(options.length - 1, highlightIndex + pageStep);
    e.preventDefault();
  }
}

function onEscKey(e: KeyboardEvent): void {
  if (opened) {
    close();
    e.stopPropagation();
  }
}

function onEnterKey(e: KeyboardEvent): void {
  if (opened && highlightIndex >= 0) {
    onSelect(e, options[highlightIndex].value);
    e.stopPropagation();
  } else {
    close();
  }
}

function onEnter(i: number): void {
  highlightIndex = i;
}

function onSelect(e: Event, newValue: string): void {
  onChange(newValue);
  if (!triggerless) {
    value = newValue;
    close();
  }
  e.preventDefault();
}

function toggleOpen(e: Event): void {
  if (opened) {
    close();
  } else {
    open();
  }
  e.preventDefault();
}

function open(): void {
  opened = true;
  highlightIndex = 0;
}

function close(): void {
  opened = false;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildOptions(node: HTMLSelectElement): any {
  if (options?.length === 0) {
    options = [...node.options].map(o => ({ value: o.value, label: o.textContent ?? '' }));
  }
  return {
    destroy(): void {
      options = [];
    },
  };
}

function onWindowClick(e: Event): void {
  if (triggerless) return;
  if (opened && e.target instanceof Node && !comp.contains(e.target)) {
    close();
  }
}
</script>

<svelte:window on:click={onWindowClick} />

{#if triggerless}
  {#if opened && options.length > 0}
    <div
      aria-label={ariaLabel || 'dropdown'}
      class="rounded-md shadow-lg bg-[var(--pd-dropdown-bg)] ring-2 ring-[var(--pd-dropdown-ring)] hover:ring-[var(--pd-dropdown-hover-ring)] overflow-y-auto overflow-x-hidden text-nowrap max-h-[300px] {className}">
      {#each options as option, i (i)}
        <button
          aria-label={option.label}
          onmouseup={selectOnMouseUp ? (e: Event): void => onSelect(e, option.value) : undefined}
          onclick={!selectOnMouseUp ? (e: Event): void => onSelect(e, option.value) : undefined}
          onmouseenter={(): void => onEnter(i)}
          class="flex w-full p-2.5 hover:bg-[var(--pd-dropdown-item-hover-bg)] hover:text-[var(--pd-dropdown-item-hover-text)] hover:rounded-md text-[var(--pd-dropdown-item-text)] hover:cursor-pointer text-start"
          class:bg-[var(--pd-dropdown-item-hover-bg)]={highlightIndex === i}
          class:text-[var(--pd-dropdown-item-hover-text)]={highlightIndex === i}>
          <span
            title={option.label}
            class:min-w-0={truncate}
            class:w-full={truncate}
            class="group flex items-center no-underline whitespace-nowrap h-4">
            {#if option.icon}
              <Icon class={truncate ? 'w-4 text-md shrink-0' : 'w-4 text-md'} icon={option.icon} />
            {/if}
            <span class:truncate={truncate} class={option.icon ? 'ml-2' : ''}>{option.label}</span>
          </span>
        </button>
      {/each}
    </div>
  {/if}
{:else}
  <div
    class="flex flex-row grow items-center px-1 py-1 group bg-[var(--pd-input-field-bg)] border-[1px] border-transparent min-w-24 relative {className}"
    class:not(focus-within):hover:bg-[var(--pd-input-field-hover-bg)]={!disabled}
    class:focus-within:bg-[var(--pd-input-field-focused-bg)]={!disabled}
    class:focus-within:rounded-md={!disabled}
    class:focus-within:border-[var(--pd-input-field-hover-stroke)]={!disabled}
    class:border-b-[var(--pd-input-field-stroke)]={!disabled}
    class:hover:border-b-[var(--pd-input-field-hover-stroke)]={!disabled}
    class:border-b-[var(--pd-input-field-stroke-readonly)]={disabled}
    bind:this={comp}>
    <button
      class="flex flex-row w-full outline-0 bg-[var(--pd-input-field-bg)] placeholder:text-[color:var(--pd-input-field-placeholder-text)] items-center text-start"
      class:min-w-0={truncate}
      class:text-[color:var(--pd-input-field-focused-text)]={!disabled}
      class:text-[color:var(--pd-input-field-disabled-text)]={disabled}
      class:group-hover:bg-[var(--pd-input-field-hover-bg)]={!disabled}
      class:group-focus-within:bg-[var(--pd-input-field-hover-bg)]={!disabled}
      class:group-hover-placeholder:text-[color:var(--pd-input-field-placeholder-text)]={!disabled}
      disabled={disabled}
      id={id}
      name={name}
      aria-label={ariaLabel || undefined}
      aria-describedby={ariaLabel ? valueId : undefined}
      aria-invalid={ariaInvalid}
      aria-haspopup="listbox"
      aria-expanded={opened}
      onclick={toggleOpen}
      onkeydown={onKeyDown}>
      {@render left?.()}
      <span id={valueId} class="grow" class:truncate={truncate} title={truncate ? selectLabel : undefined}>{selectLabel}</span>
      <div
        class:shrink-0={truncate}
        class:text-[var(--pd-input-field-stroke)]={!disabled}
        class:text-[var(--pd-input-field-disabled-text)]={!disabled}
        class:group-hover:text-[var(--pd-input-field-hover-stroke)]={!disabled}>
        <Icon icon={faCaretDown}/>
      </div>
    </button>

    {#if opened}
      <div
        class="absolute top-full right-0 z-10 w-full max-h-80 rounded-md bg-[var(--pd-dropdown-bg)] border-[var(--pd-input-field-hover-stroke)] border-[1px] overflow-y-auto whitespace-nowrap">
        {#each options as option, i (i)}
          <button
            onkeydown={onKeyDown}
            onmouseenter={(): void => onEnter(i)}
            onclick={(e): void => onSelect(e, option.value)}
            class="flex flex-row w-full select-none px-2 py-1 items-center text-start"
            class:gap-2={truncate}
            class:autofocus={i === 0}
            class:bg-[var(--pd-dropdown-item-hover-bg)]={highlightIndex === i}
            class:text-[var(--pd-dropdown-item-hover-text)]={highlightIndex === i}>
            <div class="min-w-4 max-w-4" class:shrink-0={truncate}>
              {#if option.icon}
                <Icon icon={option.icon} />
              {:else if option.value === value}
                <Icon icon={faCheck} />
              {/if}
            </div>
            <div class="grow" class:truncate={truncate} title={truncate ? option.label : undefined}>{option.label}</div>
          </button>
        {/each}
      </div>
    {/if}

    <input name={name} value={value} type="hidden" aria-label="hidden input"/>

    <select use:buildOptions class="hidden" bind:value={value}>
      {@render children?.()}
    </select>
  </div>
{/if}
