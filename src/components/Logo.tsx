interface LogoProps {
  size?: number;
  className?: string;
}

/** Brayner brand logo mark */
export function Logo({ size = 24, className = '' }: LogoProps) {
  return (
    <img
      src="/assets/aistudio/canva-icona-del-cervello-umano-MAG9QzOfD2U_f97af33c.png"
      alt="Brayner"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-[24%] object-contain ring-1 ring-white/15 ${className}`}
    />
  );
}
