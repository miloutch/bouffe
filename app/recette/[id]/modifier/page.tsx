"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RecipeForm } from "@/components/RecipeForm";
import { ErrorBox, PageHeader, Spinner } from "@/components/ui";
import { api } from "@/lib/client";
import type { RecipeInput, RecipeWithStats } from "@/lib/types";

export default function EditRecipePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [recipe, setRecipe] = useState<RecipeWithStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ recipe: RecipeWithStats }>(`/api/recipes/${id}`)
      .then((d) => setRecipe(d.recipe))
      .catch((e: Error) => setError(e.message));
  }, [id]);

  const save = async (r: RecipeInput) => {
    setSaving(true);
    setError(null);
    try {
      await api(`/api/recipes/${id}`, { method: "PUT", json: r });
      router.replace(`/recette/${id}`);
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  };

  if (!recipe) return error ? <ErrorBox message={error} /> : <Spinner />;
  const initial: RecipeInput = {
    title: recipe.title,
    emoji: recipe.emoji,
    source_url: recipe.source_url,
    photo_url: recipe.photo_url,
    servings: recipe.servings,
    categories: recipe.categories,
    temperature: recipe.temperature,
    prep_minutes: recipe.prep_minutes,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    notes: recipe.notes,
  };
  return (
    <main>
      <PageHeader eyebrow="Modifier" title={recipe.title} />
      {error && <ErrorBox message={error} />}
      <RecipeForm initial={initial} submitLabel="Enregistrer" saving={saving} onSubmit={save} />
    </main>
  );
}
