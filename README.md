# Mockly

Mock interviews for college freshers going into tech. Students book 1:1 sessions with
working engineers, pay online, join a video call and get a written feedback report.

**Stack (all free to start):** Next.js 14 (React) on Vercel · Supabase (Postgres + login) ·
Razorpay (UPI/cards) · Resend (email) · Jitsi Meet (free video rooms)

---

## What's included

| Who | Pages |
|---|---|
| Everyone | Landing page, interviewer list with filters, interviewer profiles, terms, privacy, refund policy, contact |
| Students | Login (Google or email link), profile, booking + payment, dashboard, session details, cancel and refund, feedback reports |
| Interviewers | Apply, dashboard, add slots (one-off or weekly), upcoming sessions, feedback form, mark no-show, earnings |
| Admin | Approve, reject or pause interviewers, all bookings, refunds needing attention, interviewer earnings and payouts |

How booking works:
1. The student picks a slot. The database **holds** it for 10 minutes (`hold_slot` in the SQL), so two people can never book the same slot.
2. A Razorpay order is created and the student pays in Razorpay Checkout.
3. The payment is verified twice: once from the browser (signature check) and again by the **webhook**. Either one confirms the booking, so it's confirmed even if the student closes the tab.
4. Both sides get an email with the video link. If the interviewer has no personal Meet link, a free private Jitsi room is created.
5. After the call, the interviewer fills in the feedback form and the student gets the report by email.
6. Students can cancel up to 24h before for an automatic Razorpay refund.

---

## Go-live checklist (about 1–2 hours)

### 1. Supabase (database + login)
1. Create a free project at [supabase.com](https://supabase.com). Choose the **Mumbai** region.
2. **SQL Editor → New query**: paste all of `supabase/migrations/0001_init.sql` and click **Run**.
3. **Project Settings → API**: copy the URL, the `anon` key and the `service_role` key.
4. **Authentication → URL Configuration**:
   - Site URL: your live URL, e.g. `https://mockly.vercel.app`
   - Redirect URLs: add `https://YOUR-DOMAIN/auth/callback` and `http://localhost:3000/auth/callback`
5. Optional, for Google login: **Authentication → Providers → Google**. Follow the steps there to create a Google OAuth client.
6. Free-plan emails are rate limited. Before launch, go to **Authentication → Emails → SMTP Settings** and use Resend's SMTP so login emails are reliable.

### 2. Run it locally
```bash
npm install
cp .env.example .env.local   # fill in the Supabase values
npm run dev                  # http://localhost:3000
```
To test bookings without Razorpay, set `DEMO_PAYMENTS=true` in `.env.local` (dev only).

### 3. Make yourself admin
Sign up on the site once, then run this in the Supabase SQL Editor:
```sql
update profiles set role = 'admin' where email = 'you@example.com';
```
Then add your friends: they sign up and apply on **/become-an-interviewer**, and you approve them on **/admin**.

### 4. Deploy to Vercel
1. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import this GitHub repo.
2. Add every variable from `.env.example` under **Environment Variables**. Set `NEXT_PUBLIC_SITE_URL` to your Vercel URL.
3. Deploy. Every push to `main` deploys again automatically.

### 5. Razorpay (payments)
1. Sign up at [razorpay.com](https://razorpay.com) and start KYC early, because activation can take a while.
   Before applying, fill in `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_LEGAL_NAME` and `NEXT_PUBLIC_LEGAL_ADDRESS`. Razorpay checks that the terms, privacy, refund and contact pages are live.
2. In **Test Mode**: **Account & Settings → API Keys**, then put the keys in `NEXT_PUBLIC_RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
3. **Webhooks → Add new webhook**:
   - URL: `https://YOUR-DOMAIN/api/razorpay/webhook`
   - Secret: any long random string. Put the same value in `RAZORPAY_WEBHOOK_SECRET`.
   - Events: `payment.captured`, `order.paid`, `refund.processed`
4. Test a full booking with Razorpay's test UPI or test cards. Once your account is activated, switch to **Live** keys, add a live webhook and redeploy.

### 6. Email (Resend)
1. Sign up at [resend.com](https://resend.com) (free tier), verify your domain and create an API key.
2. Set `RESEND_API_KEY`, `EMAIL_FROM` (e.g. `Mockly <hello@yourdomain.com>`) and `ADMIN_EMAIL`.
   Without a key, emails are printed in the server logs instead.

### 7. Before announcing
- [ ] Read the Terms, Privacy and Refund pages and adjust them. They're starting templates, not legal advice.
- [ ] Ask a CA whether you need GST registration or a registered business.
- [ ] Do one real ₹1 booking end to end on live keys, then refund it.
- [ ] Set `INTERVIEWER_SHARE_PERCENT` to the split you agreed with your interviewers.

---

## Project structure
```
supabase/migrations/0001_init.sql   database tables, slot-hold function, security
src/app/                            pages (App Router)
  actions/                          server actions: auth, booking, interviewer, admin
  api/razorpay/webhook/route.ts     payment webhook
src/lib/                            supabase clients, auth guards, bookings, razorpay, email
src/components/                     shared UI
```

**Security model:** Row Level Security is on for every table, with no public policies.
The browser can't read or write the database directly. Every read and write goes through
server code that checks the logged-in user's role first.

## Paying interviewers
Each completed session earns the interviewer `INTERVIEWER_SHARE_PERCENT` of the price.
**/admin** shows how much each interviewer has earned, been paid and is still owed. Pay them by UPI,
then click **Save** to record the payout. Interviewers see the same numbers on their dashboard.
