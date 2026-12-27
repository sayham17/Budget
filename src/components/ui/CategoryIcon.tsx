import React from 'react';
import {
  BookOpen,
  Briefcase,
  Bus,
  Car,
  Coffee,
  CreditCard,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Lightbulb,
  MoreHorizontal,
  Plane,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  Utensils,
  Wifi,
  Zap,
} from 'lucide-react';

export const CATEGORY_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Utensils,
  Coffee,
  ShoppingCart,
  ShoppingBag,
  Bus,
  Car,
  Home,
  Zap,
  Wifi,
  Smartphone,
  BookOpen,
  GraduationCap,
  HeartPulse,
  Shirt,
  Film,
  Gift,
  Plane,
  Laptop,
  Briefcase,
  CreditCard,
  Lightbulb,
  Sparkles,
  Tag,
  MoreHorizontal,
};

export const CATEGORY_ICON_OPTIONS = Object.keys(CATEGORY_ICON_MAP);

export function CategoryIcon({
  name,
  className = 'h-4 w-4',
}: {
  name?: string | null;
  className?: string;
}) {
  const Icon = (name && CATEGORY_ICON_MAP[name]) || Tag;
  return <Icon className={className} />;
}
