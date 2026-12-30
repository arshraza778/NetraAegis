import { Badge } from '@/components/ui/badge'
import { ALERT_STATUS_META, type AlertStatus } from '@/features/dashboard/lib/alert-status'

export function AlertStatusBadge({ status }: { status: AlertStatus }) {
  const meta = ALERT_STATUS_META[status]
  return (
    <Badge variant={meta.variant} title={meta.hint} data-status={status}>
      <meta.icon aria-hidden /> {meta.label}
    </Badge>
  )
}
