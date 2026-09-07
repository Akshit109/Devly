import { supabase } from "../lib/supabase";

export async function signUpWithEmail({
  name,
  email,
  password,
}) {
  /*
   * Clear any previously authenticated account.
   */
  const {
    data: { session: existingSession },
  } = await supabase.auth.getSession();

  if (existingSession) {
    await supabase.auth.signOut();
  }

  const { data, error } =
    await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,

      options: {
        data: {
          name,
        },

        emailRedirectTo:
          `${window.location.origin}/onboarding`,
      },
    });

  if (error) {
    throw error;
  }

  return data;
}

export async function signInWithEmail({
  email,
  password,
}) {
  const { data, error } =
    await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

  if (error) {
    throw error;
  }

  return data;
}

export async function signOut() {
  const { error } =
    await supabase.auth.signOut();

  if (error) {
    throw error;
  }
}

export async function getCurrentUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw error;
  }

  return user;
}

export async function getCurrentSession() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  return session;
}