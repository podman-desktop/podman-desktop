<script lang="ts">
import { faCircleQuestion } from '@fortawesome/free-regular-svg-icons';
import { faCheck, faPaste, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { Button } from '@podman-desktop/ui-svelte';
import { Icon } from '@podman-desktop/ui-svelte/icons';
import { onDestroy, onMount } from 'svelte';

import Dialog from './Dialog.svelte';

interface Request {
  id: number;
  url: string;
}

const descriptionId = $props.id();
const COPIED_FEEDBACK_MS = 2000;

let request = $state<Request>();
// the normalized URL, where look-alike Unicode host names show up as Punycode
let link: URL | undefined = $derived(request ? new URL(request.url) : undefined);
let isPunycode = $derived(!!link?.hostname.split('.').some(label => label.startsWith('xn--')));

let urlBox = $state<HTMLElement>();
let moreBelow = $state(false);
let copied = $state(false);
let copiedTimeout: number | undefined;
let subscription: { dispose(): void } | undefined;

// the URL split around its host name, to emphasize the host like a browser address bar does
function splitAroundHost(url: URL): { before: string; host: string; after: string } {
  if (!url.hostname) {
    return { before: '', host: '', after: url.href };
  }
  const passwordPart = url.password ? `:${url.password}` : '';
  const userInfo = url.username || url.password ? `${url.username}${passwordPart}@` : '';
  const before = `${url.protocol}//${userInfo}`;
  return { before, host: url.hostname, after: url.href.slice(before.length + url.hostname.length) };
}

// the fade at the bottom of the URL box tells that there is more to scroll to
function updateMoreBelow(): void {
  moreBelow = !!urlBox && urlBox.scrollTop + urlBox.clientHeight < urlBox.scrollHeight - 1;
}

$effect(updateMoreBelow);

async function answer(open: boolean): Promise<void> {
  if (!request) return;
  const { id } = request;
  request = undefined;
  await window.sendExternalLinkDialogOnSelect(id, open);
}

async function onCancel(): Promise<void> {
  await answer(false);
}

async function onOpen(): Promise<void> {
  await answer(true);
}

async function onCopy(): Promise<void> {
  if (!request || !link) return;
  const { id } = request;
  // copy what is displayed
  await window.clipboardWriteText(link.href);
  // the link may have been replaced or dismissed in the meantime
  if (request?.id !== id) return;
  copied = true;
  clearTimeout(copiedTimeout);
  copiedTimeout = window.setTimeout(() => {
    copied = false;
  }, COPIED_FEEDBACK_MS);
}

function onRequest(data: unknown): void {
  // only one link is shown at a time: the one being replaced is not opened
  answer(false).catch(console.error);
  copied = false;
  request = data as Request;
}

onMount(() => {
  subscription = window.events?.receive('showExternalLinkDialog:open', onRequest);
});

onDestroy(() => {
  subscription?.dispose();
  clearTimeout(copiedTimeout);
});
</script>

{#if link}
  <!-- remount for each request, so that focus starts on Cancel again -->
  {#key request?.id}
    <Dialog title="Open External Link?" onclose={onCancel} initialButtonFocus="first" describedBy={descriptionId}>
      {#snippet icon()}
        <Icon class="h-4 w-4" icon={faCircleQuestion} />
      {/snippet}

      {#snippet content()}
        {@const parts = splitAroundHost(link)}
        <!-- the description of the dialog: not the full link, which has its own region below -->
        <div id={descriptionId}>
          {#if link.hostname}
            <p class="pb-2 text-lg font-medium wrap-anywhere text-(--pd-modal-header-text)">This link goes to {link.hostname}</p>
          {/if}
          {#if isPunycode}
            <p class="pb-2">This domain name has international characters. It is shown in its encoded form (xn--), as such characters can imitate another site.</p>
          {/if}
          {#if link.username || link.password}
            <div class="flex items-start gap-2 pb-2">
              <Icon class="h-4 w-4 mt-0.5 shrink-0 text-(--pd-state-warning)" icon={faTriangleExclamation} />
              <p>Warning: this link contains sign-in information before the host name, a common phishing trick.</p>
            </div>
          {/if}
          <p>Are you sure you want to open the external website?</p>
        </div>

        <div class="mt-4 flex items-start gap-2 p-2 rounded-md border border-(--pd-modal-text)/60">
          <div class="relative grow min-w-0">
            <!-- focusable so that keyboard users can scroll a long URL (WCAG 2.1.1): the focus trap of the
                 modal only reaches elements with a tabindex, and Svelte warns on any tabindex here -->
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <section
              bind:this={urlBox}
              onscroll={updateMoreBelow}
              class="max-h-22 overflow-y-auto rounded-sm px-1.5 py-1 font-mono text-sm leading-5 wrap-anywhere select-text"
              aria-label="Full link"
              tabindex="0">
              {#if parts.host}
                <span class="opacity-80">{parts.before}</span><span class="font-bold text-(--pd-modal-header-text)">{parts.host}</span><span class="opacity-80">{parts.after}</span>
              {:else}
                {parts.after}
              {/if}
            </section>
            {#if moreBelow}
              <div
                data-testid="more-below"
                aria-hidden="true"
                class="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-linear-to-t from-(--pd-modal-bg) to-transparent">
              </div>
            {/if}
          </div>
          <Button
            type="link"
            padding="px-1 py-1"
            icon={copied ? faCheck : faPaste}
            title="Copy link"
            aria-label="Copy link"
            onclick={onCopy} />
          <span class="sr-only" role="status">{copied ? 'Link copied to clipboard' : ''}</span>
        </div>
      {/snippet}

      {#snippet buttons()}
        <Button type="link" onclick={onCancel}>Cancel</Button>
        <Button type="secondary" onclick={onOpen}>Open</Button>
      {/snippet}
    </Dialog>
  {/key}
{/if}
