-- Create the storage bucket 'bird_recording'
insert into storage.buckets (id, name, public)
values ('bird_recording', 'bird_recording', true)
on conflict (id) do nothing;

-- Set up RLS policies for the bucket
-- Allow public read access
create policy "Public Access bird_recording"
  on storage.objects for select
  using ( bucket_id = 'bird_recording' );

-- Allow authenticated users to upload files
create policy "Authenticated Upload bird_recording"
  on storage.objects for insert
  to authenticated
  with check ( bucket_id = 'bird_recording' );

-- Allow users to manage their own files
create policy "User Update Own Objects bird_recording"
  on storage.objects for update
  to authenticated
  using ( bucket_id = 'bird_recording' and auth.uid() = owner );

create policy "User Delete Own Objects bird_recording"
  on storage.objects for delete
  to authenticated
  using ( bucket_id = 'bird_recording' and auth.uid() = owner );
