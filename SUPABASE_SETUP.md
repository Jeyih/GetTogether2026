# Supabase setup

The site is a static frontend. RSVP submissions use the Supabase anon/publishable key in `js/config.js`; the SQL policies keep the RSVP list private to explicitly allowlisted admin accounts.

## Create and configure the project

1. Create a Supabase project and open **SQL Editor**.
2. Run [`supabase/setup.sql`](supabase/setup.sql).
3. In **Project Settings → API Keys**, copy the Project URL and publishable key into `supabaseUrl` and `supabaseKey` in `js/config.js`. These values are used by the public browser app; **never put a service-role or secret key there**.
4. In **Authentication → Providers → Email**, disable public sign-ups. Create the organizer account yourself in **Authentication → Users**.
5. Add that user's UUID to the admin allowlist by running this in SQL Editor, replacing the email with the organizer's email:

   ```sql
   insert into public.rsvp_admins (user_id)
   select id from auth.users where email = 'organizer@example.com'
   on conflict (user_id) do nothing;
   ```

   Confirm that exactly one row was inserted before using the admin page.
6. Publish the static files to GitHub Pages (or another static host). Open `rsvp.html` to submit a test entry and `admin.html` to sign in and confirm it appears. Remove test RSVP rows from the Supabase dashboard when finished.

## Before sharing publicly

- Keep `.env` and all Supabase secret/service-role keys out of GitHub. If a secret key was ever committed or shared, rotate it in Supabase; deleting the file from the latest commit is not enough.
- The browser anon/publishable key is expected to be public; the row-level security policies in `setup.sql` are what protect the data.
- Restrict the MapTiler browser key in its provider dashboard to the production site domain and an appropriate quota.
- Public RSVP inserts can still be spammed. For a widely shared production event, add CAPTCHA/rate limiting (typically through an Edge Function) before relying on the form.
