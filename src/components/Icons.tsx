interface IconProps {
  readonly className?: string | undefined;
}

export function ArrowIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M5 12h13M13 6l6 6-6 6" />
    </svg>
  );
}

export function ExternalIcon({ className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24">
      <path d="M14 5h5v5M19 5l-9 9" />
      <path d="M18 13v6H5V6h6" />
    </svg>
  );
}

export function CompassMark({ className }: IconProps) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="13" />
      <path d="m20.8 10.2-3 7.6-7.6 3 3-7.6 7.6-3Z" />
      <circle cx="16" cy="16" r="1.5" />
    </svg>
  );
}
