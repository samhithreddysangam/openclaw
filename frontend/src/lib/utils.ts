import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

export function getConfidenceColor(score: number): string {
  if (score >= 0.8) return 'text-green-500';
  if (score >= 0.5) return 'text-yellow-500';
  return 'text-red-500';
}

export function getConditionIcon(conditionType: string): string {
  switch (conditionType) {
    case 'healthy': return '🌿';
    case 'nutrient_deficiency': return '🧪';
    case 'pest_infestation': return '🐛';
    case 'disease': return '🍂';
    case 'harvest': return '🌾';
    default: return '❓';
  }
}

export function getConditionLabel(conditionType: string): string {
  const labels: Record<string, string> = {
    healthy: 'Healthy',
    nutrient_deficiency: 'Nutrient Deficiency',
    pest_infestation: 'Pest Infestation',
    disease: 'Disease',
    harvest: 'Harvest',
    unknown: 'Unknown',
  };
  return labels[conditionType] || conditionType;
}

export function getStageColor(stage: string): string {
  const colors: Record<string, string> = {
    planting: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    growing: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    flowering: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
    fruiting: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
    harvested: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  };
  return colors[stage] || 'bg-gray-100 text-gray-800';
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.substring(0, length) + '...';
}
