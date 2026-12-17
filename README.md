# Cooper & Son’s — Vercel deployment
A standalone Next.js export of the Cooper & Son’s site, with the original black, silver and blue design, local photography assets, four public pages and a database-backed administrator dashboard.

## 1. Prepare Supabase (required for the live shop and bookings)
1. Create a Supabase project at https://supabase.com/dashboard (a separate project is recommended).
2. Open **SQL Editor** → New query. Copy the entire contents of `supabase/setup.sql`, paste and run it. This creates product and enquiry tables with row-level security and example products, plus indexes. It does not delete existing data.
3. In **Authentication → Users**, add a user with your administrator email and a strong, unique password. Make sure the user is confirmed. Copy the user's UUID from the Users table (the exact user ID, not the email).
4. Disable public sign-ups in Supabase Auth if you do not need public user accounts. This website has no public registration flow.
5. In your Supabase project settings, find your project URL, anon/publishable key and **legacy service_role key**. Do not use the service_role key in the browser or share it with anyone. It is needed only by the protected server API.

## 2. Upload to GitHub
1. Extract this ZIP.
2. Create a new GitHub repository (private is recommended before review).
3. Upload the **contents** of the extracted folder at the root of the repository. Include `app/`, `lib/`, `public/`, `supabase/`, `package.json`, `package-lock.json`, `vercel.json`, `tsconfig.json`, `next.config.ts`, and the README. Include hidden files `.gitignore` and `.env.example` when using Git or your desktop upload workflow.
4. Commit the files. Do not commit a real .env file, credentials, node_modules or generated .next output.

## 3. Deploy on Vercel
1. Visit https://vercel.com/new, import your new GitHub repository.
2. Select the **Next.js** framework preset, root directory `./`, Node.js 22.x. The included Vercel configuration uses `npm ci` and `npm run build`.
3. Under Environment Variables enter these **four server-only settings** (do not use NEXT_PUBLIC_ prefixes):

| Name | Value |
| --- | --- |
| SUPABASE_URL | Your Supabase project URL, e.g. https://abc.supabase.co |
| SUPABASE_ANON_KEY | The Supabase anon key or publishable key |
| SUPABASE_SERVICE_ROLE_KEY | The Supabase legacy service_role key |
| ADMIN_USER_ID | The exact UUID of your confirmed administrator in Supabase Auth |

4. Deploy. If you add/change environment variables later, redeploy. Never expose the server key in browser code or GitHub.

## 4. Use the site
- Home: `/`
- Services: `/services`
- Shop: `/shop`
- Book today: `/book`
- Owner-only admin: `/admin`

Sign in at /admin with the Supabase user you created. Admin identity is verified on the server through Supabase Auth and compared with ADMIN_USER_ID; authorization is enforced for every protected API action. Your browser receives a short-lived HttpOnly session cookie. Sign out or sign in again when the session expires. There is no default password. To change or recover your admin password, use Supabase Authentication.

Products can be added, edited or removed; images can be uploaded or entered by HTTPS URL. Prices are held as integer pence and inventory is persistent. Customer booking requests are stored in the Enquiries tab; change their status from New to Contacted or Closed. No bookings are automatically confirmed, no email is automatically sent, and no money is collected. The basket sends a parts enquiry with quantities.

Example products are clearly labelled. Edit an example to turn it into a live product only after confirming real price, photo and stock, or remove it. The included automotive photographs are illustrative, not verified photos of the actual workshop. Add verified business contact information, privacy information, delivery and returns terms before opening the site to the public. For a high-traffic public site, configure bot protection and rate limiting for the booking endpoint, and review retention/deletion of enquiry data.

## Local development
Use Node 22 and npm:
```bash
npm ci
cp .env.example .env.local
# Fill in .env.local with your Supabase settings (never commit it).
npm run dev
```
Open http://localhost:3000. Run `npm run build` to validate the production build. Without environment variables the website shows sample products; bookings and administration are deliberately disabled rather than silently losing data.

## Hosting notes
This export uses ordinary Next.js and Supabase (not ChatGPT Sites, Vinext, Cloudflare Workers or D1). The existing ChatGPT-hosted site is unchanged. Only the original design and sample catalogue are exported; any existing data in that site's separate database would need migration.
Official setup references: https://vercel.com/docs/frameworks/full-stack/nextjs · https://vercel.com/docs/environment-variables · https://supabase.com/docs/guides/auth/passwords

## Verification
`npm run test:smoke` builds the production app and exercises all five pages, owner-only sign-in, public catalogue CRUD, booking submission, enquiry updates and logout using an isolated local mock Supabase API. It never connects to your real database. After setting your Supabase credentials, test the real deployment by signing in, creating a temporary product and submitting a test booking, then remove/close the test records.

## V3 visual update
Four illustrative vehicle images, accessible slideshow controls and vehicle-prefilled booking links. Existing Supabase configuration is unchanged.

## V4
Automatic cinematic showcase, no thumbnail strip, revised Mk2 Cupra K1 illustration. Existing database setup unchanged.
