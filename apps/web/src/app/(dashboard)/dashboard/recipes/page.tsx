import type { Metadata } from 'next';
import { RecipeView } from '@/features/recipes/components/recipe-view';

export const metadata: Metadata = { title: 'Công thức và giá vốn' };

export default function RecipesPage() {
  return <RecipeView />;
}
