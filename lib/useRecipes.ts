"use client";

import { useEffect, useState } from "react";
import { api } from "./client";
import type { RecipeWithStats } from "./types";

export function useRecipes() {
  const [recipes, setRecipes] = useState<RecipeWithStats[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    api<RecipeWithStats[]>("/api/recipes")
      .then((r) => alive && setRecipes(r))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);
  return { recipes, error };
}
