declare module 'lucide-react-native' {
  import type { ComponentType } from 'react';
  import type { ColorValue } from 'react-native';
  import type { SvgProps } from 'react-native-svg';

  export interface LucideProps extends Omit<SvgProps, 'color'> {
    size?: number | string;
    strokeWidth?: number | string;
    color?: string | ColorValue;
    absoluteStrokeWidth?: boolean;
  }

  export type LucideIcon = ComponentType<LucideProps>;

  export const AlertCircle: LucideIcon;
  export const AlertOctagon: LucideIcon;
  export const AlertTriangle: LucideIcon;
  export const ArrowRight: LucideIcon;
  export const Award: LucideIcon;
  export const Calendar: LucideIcon;
  export const Car: LucideIcon;
  export const Check: LucideIcon;
  export const CheckCircle: LucideIcon;
  export const CheckCircle2: LucideIcon;
  export const ChevronRight: LucideIcon;
  export const ClipboardCheck: LucideIcon;
  export const Clock: LucideIcon;
  export const Compass: LucideIcon;
  export const CreditCard: LucideIcon;
  export const DollarSign: LucideIcon;
  export const ExternalLink: LucideIcon;
  export const Eye: LucideIcon;
  export const EyeOff: LucideIcon;
  export const FileText: LucideIcon;
  export const Fuel: LucideIcon;
  export const Gauge: LucideIcon;
  export const HeartPulse: LucideIcon;
  export const History: LucideIcon;
  export const Info: LucideIcon;
  export const Lock: LucideIcon;
  export const LogOut: LucideIcon;
  export const Map: LucideIcon;
  export const MapPin: LucideIcon;
  export const Navigation: LucideIcon;
  export const PhoneCall: LucideIcon;
  export const Plus: LucideIcon;
  export const Radio: LucideIcon;
  export const Receipt: LucideIcon;
  export const RefreshCw: LucideIcon;
  export const RotateCcw: LucideIcon;
  export const Route: LucideIcon;
  export const Search: LucideIcon;
  export const Send: LucideIcon;
  export const ShieldAlert: LucideIcon;
  export const ShieldCheck: LucideIcon;
  export const Star: LucideIcon;
  export const TrendingUp: LucideIcon;
  export const Truck: LucideIcon;
  export const User: LucideIcon;
  export const Users: LucideIcon;
  export const Wifi: LucideIcon;
  export const Wrench: LucideIcon;
  export const X: LucideIcon;
  export const XCircle: LucideIcon;
  export const Zap: LucideIcon;

  const defaultExport: Record<string, LucideIcon>;
  export default defaultExport;
}
