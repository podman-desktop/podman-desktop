<script lang="ts">
import DashboardSection from './DashboardSection.svelte';

let { enhanced = false, onHide }: { enhanced?: boolean; onHide?: () => void } = $props();
</script>

<DashboardSection title="Learning Center" expandedKey="learningCenter.expanded" {enhanced} {onHide}>
  {#snippet status(expanded: boolean)}
    <span>status:{expanded}</span>
  {/snippet}
  <p>content</p>
</DashboardSection>
