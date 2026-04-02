import { PERMISSION_LABELS, type Permission } from "@/types";

interface BadgeProps {
  permission: Permission;
}

export default function Badge({ permission }: BadgeProps) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-bg-muted text-text-secondary">
      {PERMISSION_LABELS[permission]}
    </span>
  );
}
