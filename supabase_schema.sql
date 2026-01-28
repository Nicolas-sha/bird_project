-- Trigger pour créer automatiquement un profil à l'inscription

-- 1. Créer la fonction qui gère la création du profil
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, first_name)
  values (new.id, new.raw_user_meta_data ->> 'first_name');
  return new;
end;
$$;

-- 2. Créer le trigger qui appelle la fonction après chaque insertion dans auth.users
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
