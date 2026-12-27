export function ProgressBar({
  percentage,
  variant = 'budget',
  className = '',
}: {
  percentage: number;
  variant?: 'budget' | 'savings';
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));

  let barColor = 'bg-[#2563EB]';
  if (variant === 'savings') {
    barColor = 'bg-[#34D399]';
  } else if (percentage > 100) {
    barColor = 'bg-[#EF6461]';
  } else if (percentage === 100) {
    barColor = 'bg-[#EF6461]';
  } else if (percentage >= 80) {
    barColor = 'bg-[#F59E0B]';
  }

  return (
    <div
      className={`h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(percentage)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
