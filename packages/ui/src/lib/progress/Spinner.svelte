<script lang="ts">
interface Props {
  variant?: 'default' | 'icon-surround';
  size?: string;
  class?: string;
  style?: string;
  label?: string;
}
let { variant = 'default', size = '2em', class: className, style, label = 'Loading' }: Props = $props();

const defaultOpacities = [0.8, 0.16, 0.32, 0.48, 0.64, 0.72, 0.8, 0.8];
const pinCount = 12;
const surroundOpacities = Array.from({ length: pinCount }, (_, index) => 0.3 + (0.7 * index) / (pinCount - 1));
const surround = $derived(variant === 'icon-surround');
const center = $derived(surround ? 20 : 32);
const opacities = $derived(surround ? surroundOpacities : defaultOpacities);
</script>

<i
  role="status"
  aria-label={label}
  aria-live="polite"
  class="flex justify-center items-center {className}"
  style={style}>
  <svg width={size} height={size} viewBox={surround ? '0 0 40 40' : '0 0 64 64'} aria-hidden="true">
    <g
      class="origin-center animate-spin [animation-duration:720ms] motion-reduce:animate-none {surround
        ? '[animation-timing-function:steps(12)]'
        : '[animation-timing-function:steps(8)]'}"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-width={surround ? 3.5 : 8}>
      {#each opacities as opacity, index (index)}
        <line
          x1={center}
          x2={center}
          y1={surround ? 3 : 4}
          y2={surround ? 6 : 16}
          transform="rotate({index * 360 / opacities.length}, {center}, {center})"
          {opacity} />
      {/each}
    </g>
  </svg>
</i>
