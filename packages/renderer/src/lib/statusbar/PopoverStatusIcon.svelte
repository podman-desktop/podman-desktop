<script lang="ts">
import type { SystemOverviewStatus } from '@desktop-framework/api';

import StatusDotIcon from '/@/lib/ui/StatusDotIcon.svelte';
import type { Status } from '/@/stores/dashboard/system-overview.svelte';

interface Props {
  status: Status;
  size?: string;
}

let { status, size = '16' }: Props = $props();

const DOT_STATUS: Record<SystemOverviewStatus, string> = {
  healthy: 'healthy',
  stable: 'stopped',
  progressing: 'progressing',
  critical: 'terminated',
};
</script>

<StatusDotIcon status={DOT_STATUS[status.status]} {size} />
