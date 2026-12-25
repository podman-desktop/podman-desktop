<script lang="ts">
// Figma notch of the popover box, flipped to point down: it starts and ends on the box bottom edge (y=2)
const edge =
  'C2.107 2.001 3.631 2.644 4.756 3.767L10.587 9.589C11.368 10.369 12.632 10.369 13.413 9.589L19.244 3.767C20.369 2.644 21.893 2.001 23.482 2';
const stroke = `M0.518 2${edge}`;
const shape = `M0.518 0V2${edge}V0Z`;
</script>

<div class="relative w-6 h-3 pointer-events-none" aria-hidden="true" data-testid="status-bar-popover-arrow">
  <div class="absolute inset-0 bg-(--pd-tooltip-bg) backdrop-blur-sm [clip-path:path('M0.518_0V2C2.107_2.001_3.631_2.644_4.756_3.767L10.587_9.589C11.368_10.369_12.632_10.369_13.413_9.589L19.244_3.767C20.369_2.644_21.893_2.001_23.482_2V0Z')]"></div>
  <svg class="absolute inset-0" width="24" height="12" viewBox="0 0 24 12" fill="none">
    <defs>
      <clipPath id="status-bar-popover-arrow-shape"><path d={shape} /></clipPath>
      <mask id="status-bar-popover-arrow-inner">
        <rect width="24" height="12" fill="white" />
        <path d={stroke} stroke="black" stroke-width="2" />
      </mask>
    </defs>
    <g clip-path="url(#status-bar-popover-arrow-shape)">
      <path d={stroke} stroke="var(--pd-tooltip-inner-border)" stroke-width="4" mask="url(#status-bar-popover-arrow-inner)" />
      <path d={stroke} stroke="var(--pd-tooltip-outer-border)" stroke-width="2" />
    </g>
  </svg>
</div>
