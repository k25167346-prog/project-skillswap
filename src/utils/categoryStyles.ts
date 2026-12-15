import { SkillCategory } from '../types/skillswap';

export function getCategoryTagClasses(category: SkillCategory): string {
  switch (category) {
    case SkillCategory.Programming:
      return 'border border-indigo-400/30 bg-indigo-500/20 text-indigo-200';
    case SkillCategory.Languages:
      return 'border border-teal-400/30 bg-teal-500/20 text-teal-200';
    case SkillCategory.Music:
      return 'border border-rose-400/30 bg-rose-500/20 text-rose-200';
    case SkillCategory.Design:
      return 'border border-violet-400/30 bg-violet-500/20 text-violet-200';
    case SkillCategory.Academics:
      return 'border border-sky-400/30 bg-sky-500/20 text-sky-200';
    case SkillCategory.Career:
      return 'border border-orange-400/30 bg-orange-500/20 text-orange-200';
  }
}
