# Portfolio AI assistant
The widget uses the existing backend feature branch and SSE POST routes; no Gemini key is sent to the browser. It is installed in the shared Layout and placed at bottom-left to keep scroll-to-top controls on the right. The AiSensy WhatsApp chat widget has been removed; the separate website tracking script remains enabled.
## Local
1. Run portfolio-backend feature/gemini-ai-chatbot locally on port 4001 with its DB and Gemini configuration.
2. Run npm ci and npm run dev in this repo. Development defaults to http://localhost:4001; use .env.local with VITE_CHATBOT_API_URL for a different origin. Backend CORS must allow the exact frontend origin.
3. Open the Ask AI widget. Try suggestions, streaming, enquiry review, discard, explicit consent and submit, close/reopen, browser refresh, stop and new conversation.
4. Run node --test tests/chatbot-api.test.mjs and npm run build.
## Production
The widget is disabled in production builds unless VITE_CHATBOT_API_URL is set. Set the base backend HTTPS URL (no /api/chatbot suffix) only after the backend feature is reviewed and deployed; rebuild frontend and verify actual SSE delivery, CORS, provider quotas, privacy and edge abuse controls. No secret belongs in VITE variables.
## Behavior
The bearer token is stored in sessionStorage (not localStorage); server history and current draft are restored when opening. The final SSE done.reply replaces provisional chunks. Interrupted responses are not automatically retried. Consent is required via a checked box and submit button; the backend is authoritative for saving and duplicate prevention. Reset clears the server session, not previously submitted leads. Markdown is rendered as a safe subset (headings, bold, inline code and bullets), without raw HTML or arbitrary clickable links. Existing website tracking and navigation remain unchanged.

## Admin
Navigate to /admin/chatbot. Configure the backend admin hash and IP-limit secret using the backend setup script. Enter the generated password; the password is never stored by the browser. Session token is kept in sessionStorage. View lead details, filter and change status, view aggregate counts and 7-day activity, and sign out. Do not expose an admin password or hash in frontend variables. Deploy only over HTTPS after backend security review.

Visitor Messages tab in /admin/chatbot shows existing contact-form submissions with pagination and a detail view. This is separate from confirmed chatbot leads, and uses the same admin session.
