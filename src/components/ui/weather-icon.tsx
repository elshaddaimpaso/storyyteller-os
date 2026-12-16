import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
  Wind,
  Zap,
} from "lucide-react";

export function WeatherIcon({
  code,
  className = "size-6 text-[var(--accent-primary)]",
}: {
  code: number;
  className?: string;
}) {
  if (code === 0) return <Sun className={className} aria-hidden="true" />;
  if (code <= 2) return <CloudSun className={className} aria-hidden="true" />;
  if (code === 3) return <Cloud className={className} aria-hidden="true" />;
  if (code === 45 || code === 48) {
    return <CloudFog className={className} aria-hidden="true" />;
  }
  if (code >= 51 && code <= 57) {
    return <CloudDrizzle className={className} aria-hidden="true" />;
  }
  if (code >= 61 && code <= 67) {
    return <CloudRain className={className} aria-hidden="true" />;
  }
  if (code >= 71 && code <= 86) {
    return <CloudSnow className={className} aria-hidden="true" />;
  }
  if (code >= 95) return <Zap className={className} aria-hidden="true" />;
  return <Wind className={className} aria-hidden="true" />;
}
