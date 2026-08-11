import { Loader2, Save } from 'lucide-react';

type Props = {
  label: string;
  busyLabel: string;
  busy: boolean;
  onClick: () => void;
  className: string;
  iconSize?: number;
  disabled?: boolean;
};

/** Admin button that swaps its icon for a spinner while an action is pending. */
export default function AdminActionButton({
  label,
  busyLabel,
  busy,
  onClick,
  className,
  iconSize = 20,
  disabled,
}: Props) {
  return (
    <button type="button" onClick={onClick} disabled={busy || disabled} className={className}>
      {busy ? <Loader2 size={iconSize} className="animate-spin" /> : <Save size={iconSize} />}
      {busy ? busyLabel : label}
    </button>
  );
}
