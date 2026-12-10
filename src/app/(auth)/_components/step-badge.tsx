function StepBadge({
  label,
  step,
  total,
}: {
  label?: string;
  step: number;
  total: number;
}) {
  return (
    <span className="text-caption-strong text-primary-500">
      {label && `${label} | `}Langkah {step} dari {total}
    </span>
  );
}

export { StepBadge };
