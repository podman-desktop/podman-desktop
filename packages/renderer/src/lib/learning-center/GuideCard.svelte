<script lang="ts">
import type { Guide } from '@desktop-framework/api/learning-center';
import { Button } from '@podman-desktop/ui-svelte';

interface Props {
  guide: Guide;
  width?: number;
  height?: number;
  enhanced?: boolean;
}

let { guide, width = 300, height = 300, enhanced = false }: Props = $props();
const background = $derived(
  enhanced
    ? 'bg-(--pd-content-card-inner-bg) hover:bg-(--pd-content-card-inner-hover-bg)'
    : 'bg-(--pd-content-card-carousel-card-bg) hover:bg-(--pd-content-card-carousel-card-hover-bg)',
);

async function openGuide(guide: Guide): Promise<void> {
  await window.telemetryTrack('openLearningCenterGuide', {
    guideId: guide.id,
  });
  await window.openExternal(guide.url);
}
</script>

<div
  class="flex flex-col flex-1 {background} pb-4 rounded-lg min-w-[{width}px] min-h-[{height}px]">
  <div class="pt-4 flex flex-col">
    <div class="px-4">
      <img src={`data:image/png;base64,${guide.icon}`} class="h-[48px]" alt={guide.id} />
    </div>
    <div class="px-4 pt-4 text-nowrap text-[var(--pd-content-card-carousel-card-header-text)] font-semibold">
      {guide.title}
    </div>
    <p class="line-clamp-4 px-4 pt-4 text-[var(--pd-content-card-carousel-card-text)]">{guide.description}</p>
  </div>
  <div class="flex justify-center items-end flex-1 pt-4">
    <Button class="justify-self-center self-end" on:click={(): Promise<void> => openGuide(guide)} title="Get started"
      >Get started</Button>
  </div>
</div>
