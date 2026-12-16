-- 004_apply_profiles_schema.sql
-- Apply the profiles table schema to the Supabase database

DO $$
BEGIN
    -- Check if profiles table exists
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles') THEN
        -- Create profiles table
        CREATE TABLE public.profiles (
            id uuid primary key default gen_random_uuid(),
            shop_name text not null default 'Janta Accessories',
            username text not null unique default 'jantaaccessories',
            tagline text not null default 'Mobile Accessories | Gadgets | Best Service',
            description text not null default '',
            address text not null default '',
            profile_image text not null default '',
            cover_image text not null default '',
            show_cover_image boolean not null default true,
            phone text not null default '',
            whatsapp_number text not null default '',
            email text not null default '',
            instagram_username text not null default 'jantaaccessories',
            business_hours text not null default 'Mon – Sun: 10:00 AM – 9:30 PM',
            category text not null default 'Mobile Accessories & Gadgets',
            verified_badge boolean not null default true,
            is_published boolean not null default true,
            created_at timestamptz not null default now(),
            updated_at timestamptz not null default now()
        );

        -- Enable row level security
        ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

        -- Index for published profiles
        CREATE INDEX IF NOT EXISTS idx_profiles_is_published ON public.profiles (is_published);

        -- Helper function for admin checks
        CREATE OR REPLACE FUNCTION public.is_admin()
        RETURNS boolean
        LANGUAGE sql
        stable
        security definer
        SET search_path = public
        AS $$
          SELECT EXISTS (
            SELECT 1
            FROM public.admin_users
            WHERE user_id = auth.uid()
          );
        $$;

        -- Public read policy: published profiles only
        DROP POLICY IF EXISTS "Public can view published profiles" ON public.profiles;
        CREATE POLICY "Public can view published profiles"
          ON public.profiles
          FOR SELECT
          TO anon, authenticated
          USING (is_published = true or public.is_admin());

        -- Admin insert/update/delete policy
        DROP POLICY IF EXISTS "Admin can insert profiles" ON public.profiles;
        CREATE POLICY "Admin can insert profiles"
          ON public.profiles
          FOR INSERT
          TO authenticated
          WITH CHECK (public.is_admin());

        DROP POLICY IF EXISTS "Admin can update profiles" ON public.profiles;
        CREATE POLICY "Admin can update profiles"
          ON public.profiles
          FOR UPDATE
          TO authenticated
          USING (public.is_admin())
          WITH CHECK (public.is_admin());

        DROP POLICY IF EXISTS "Admin can delete profiles" ON public.profiles;
        CREATE POLICY "Admin can delete profiles"
          ON public.profiles
          FOR DELETE
          TO authenticated
          USING (public.is_admin());

        RAISE NOTICE 'profiles table created and RLS policies applied';
    END IF;
END $$;