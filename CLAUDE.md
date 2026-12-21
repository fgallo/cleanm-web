# cleanm-web

React web client for CleanM (clean management): calendar, clients, invoices
and revenue for residential cleaning businesses. It talks to the REST API in
the sibling repo `cleanm-api`, which also holds the project brief shared by
every CleanM repo. Repos live side by side under `~/Projects/cleanm/`.

Full context, scope, roadmap and decisions: @../cleanm-api/docs/project-brief.md

## Stack

Decided on 2026-10-30, each compared with alternatives in the brief, section
5 ("Decided for the web client"): Vite 8, React 19, TypeScript 6
(`typescript-eslint` does not accept 7 yet; both repos move together), ESLint
and Prettier, Vitest 5 with Testing Library and jsdom, React Router 8
(declarative mode), TanStack Query 5 over the native `fetch`, Tailwind 4,
shadcn/ui on Base UI (preset Nova: Geist font self-hosted through
`@fontsource-variable/geist`, Lucide icons; `npx shadcn@latest add <name>`
copies a component into `src/components/ui`, which is edited in place),
FullCalendar 7 (`dayGridMonth` and `timeGridWeek`, wrapped in one component
so nothing else imports it). Each library is installed when its roadmap step
needs it.

The API runs locally on `http://localhost:3000` (`npm run dev` in `cleanm-api`)
and allows the web client's dev origin through its `WEB_ORIGINS` variable (the
API's `.env.example` uses `http://localhost:5173`). The session is an `HttpOnly`
cookie, so every request to the API is sent with credentials. API conventions
(camelCase JSON, status codes, error shape) are in the brief, section 5.

## Layout

- `src/api/`: the only place that calls the API. `client.ts` (JSON, credentials,
  `ApiError` in the API's error shape) and one module per resource with its
  request functions, a query key factory (`clientKeys` in `clients.ts`) and
  `queryOptions`. Components get data through TanStack Query hooks, never
  through `fetch`.
- `src/components/request-failed.tsx`: what a page shows in place of data it
  could not load, with the retry button; pages render it in their error state.
- Forms keep plain controlled state, with no form library and no validation
  of their own beyond HTML attributes: the page owns the mutation and passes
  its error to the form (`src/components/client-form.tsx`), which shows each
  of the API's `issues` under the field its `path` names (`issuesFor` in
  `src/api/client.ts`) and any other failure below the fields
  (`describeOutsideFields`; a field that is a list, such as `helpers`, also
  answers for what is in it, `helpers.0.helperId`). A field left blank is
  sent as `null` (`emptyAsNull` in `src/lib/form.ts`). Selects are the shadcn
  `native-select`, and a box to tick is the browser's checkbox. A date that
  may be left blank is
  `src/components/optional-date-input.tsx`, the date field with its own
  "Clear" next to it: browsers do not agree on how a date field is emptied,
  and one typed only in part has no value without being blank.
- A job and a recurring series share the job template (`JobTemplate` in
  `src/api/jobs.ts`, as in the API): start time, hours, service, prices,
  who does the job and notes. Its fields are one controlled component
  (`src/components/job-template-fields.tsx`) over a `TemplateDraft`, which
  holds hours and dollars as typed; `src/lib/job-template.ts` turns it into
  the minutes and cents that are sent (`toDraft`, `fromDraft`). The job form
  (`src/components/job-form.tsx`) adds the status and the day, the series
  form (`src/components/series-form.tsx`) the rule and the days it runs
  between. `updateJob` in `src/api/jobs.ts` sends only the fields that
  changed (`changedFields`).
- The service of a job or a series is one of the organization's own
  (`src/api/services.ts`): sent as `serviceId`, and answered as `service`,
  its id and the name it has now. The template picks it from the list: the
  active services, in the owner's order, and the one the job already is of,
  marked inactive when it is. A new template starts as the first on offer
  (`newDraft` in `src/lib/job-template.ts`), which is what the order is
  for; with none on offer the field stays empty, says where one is added
  and stops the form. The pages of those forms wait for the two lists the
  template picks from, the services and the helpers, as one
  (`useTemplateLists` in `src/lib/use-template-lists.ts`).
- Who does a job is the owner or not (`ownerWorks`) and any number of
  helpers (`helpers`), each a box to tick: the active helpers, and any the
  job already has. The hours are hours of cleaning, shared by those people.
  How many they are and how long the visit takes them at the house come
  from the API (`people`, `onSiteMinutes`) and are never typed; the form
  repeats that arithmetic only to say it under "Hours" while the boxes
  change (`teamOf` in `src/lib/job-template.ts`), and the day page and the
  calendar give a job its time at the house. The rate next to a helper
  stays blank unless the job pays them one of its own; the row names their
  usual rate, and the day page shows the rate in effect with what it comes
  to for the job (`payCents`, the API's). The helpers are sent as one
  field, the whole list, when who they are or what one of them is paid
  changed, whatever their order. The API names a helper it refuses by the
  place in that list, and the form shows the issue on that helper's row.
- A new job (`src/pages/job-new.tsx`, `/jobs/new?date=`) and a new series
  (`src/pages/recurring-series-new.tsx`, `/recurring-series/new`) are at a
  property, found through its client. The page keeps that choice
  (`usePropertyChoice` in `src/lib/use-property-choice.ts`, which takes a
  client's only property without asking) and puts its fields
  (`src/components/property-choice-fields.tsx`) inside the form, through
  `children`.
- `src/components/job-calendar.tsx`: the only module that imports
  FullCalendar. It takes jobs and reports the days on screen and what was
  clicked, a job or a day; the page (`src/pages/calendar.tsx`) asks the API
  for that range and decides where a click leads. An event lasts the job's
  time at the house and reads the time and the client, with a mark after
  the name once the job has an invoice: a receipt while any of it is still
  to come in, a coin once it is paid, and a title that says which
  (`JobEvent` and `InvoiceMark`, in the classes the theme gives the time
  and the title). Its
  colors are the shadcn tokens, mapped in `job-calendar.css` in place of
  the theme's palette. Date arithmetic uses `Temporal` from
  `temporal-polyfill` (`PlainDate`, `PlainDateTime`): a job's date and time
  have no time zone.
- `src/pages/day.tsx` (`/calendar/:date`): the jobs of one day with the
  details of each visit, where a click on the calendar leads. Its "Back to
  calendar" carries the day as `/calendar?date=`, the day the calendar opens
  on. Each job links to its form (`src/pages/job-edit.tsx`,
  `/jobs/:jobId/edit`), which returns to the day the job is on once saved.
  "New job" offers a job on that day; from the calendar it offers today in
  the organization's time zone. A job with an invoice says whether it was
  paid, as the page of the invoice does, how, and what is still due: the
  API gives a job that much of its invoice (`InvoiceSummary` in
  `src/api/invoices.ts`, the invoice's own amounts under the same names),
  so no invoice is asked for per job.
- `src/pages/recurring-series.tsx` (`/recurring-series`): the series the API
  generates a recurring client's visits from. In `src/api/recurring-series.ts`
  the rule is a union (`SeriesRule`: every N weeks or a day of the month,
  never both), so a check on one side tells TypeScript the other;
  `createSeries` sends only the half that is set, since the API takes no
  `null` for the other. A series that ended stays listed, muted once its
  `endDate` is behind today in the organization's time zone. Each leads to
  its page (`src/pages/recurring-series-edit.tsx`,
  `/recurring-series/:seriesId/edit`, also linked from the form of a job of
  the series), where only the end and the template are fields
  (`src/components/series-edit-form.tsx`): the API keeps the rule, the first
  day and the property. `updateSeries` sends only what changed, like
  `updateJob`. Saving or deleting a series changes its visits on the API's
  side, so the page asks for the lists of jobs again and drops every job
  cached on its own (`jobKeys.details()`): a job's form copies the job when
  it mounts and would start from what the job was. Deleting asks twice, in
  place, with no dialog; the API's `409` is shown as it comes.
- `src/pages/invoice.tsx` (`/invoices/:invoiceId`): one invoice, read from
  the API, where the number on a job of the day page leads. It shows the
  invoice's own copy (`billTo`, the pricing, the tax), never the client or
  the job as they are now, and names its lines as the API's PDF does
  (`src/lib/invoice-labels.ts`). Its line is the item and the description
  that may be written next to it; the day of the visit reads with the
  invoice's dates. "Open PDF" is a plain link to the API
  (`invoicePdfUrl` in `src/api/invoices.ts`), opened by the browser in
  another tab: the session cookie travels with a navigation, so the PDF is
  not fetched by the page. What changes the invoice is offered there until
  it is paid in full (`locked`), and the page says so once it is: "Edit",
  copying again what it keeps of the client, the address and the business
  (`refreshInvoice`), and deleting it, which is left out while it has
  payments (`canBeDeleted`). The last two ask twice, in place
  (`src/components/ask-twice.tsx`); deleting leads to the day of the visit,
  which can be invoiced again.
- `src/pages/invoice-new.tsx` (`/jobs/:jobId/invoice/new`): the invoice of
  one job before it exists, where "Generate invoice" on a job of the day
  page leads. A page and not one click, because generating takes a number
  that is never given again. It is offered for a job the API would invoice
  (`canBeInvoiced` in `src/api/invoices.ts`: scheduled or completed, with no
  invoice yet), and the page says why for any other. The form
  (`src/components/invoice-form.tsx`) has what the owner decides: the dates,
  the item, a discount and the notes; the price is the job's. As little as
  possible is typed: the item is picked from the services on offer, by the
  name each prints (`usualItems` in `src/lib/invoice-draft.ts`, sent as
  that text, since an invoice keeps its own copy) and written out only for
  "Other…", and the description next to it is optional. A service no longer
  offered is among them only for the invoice that already reads as it. A
  discount is one number and what it counts, dollars or a percentage
  (`InvoiceDraft` in `src/lib/invoice-draft.ts`), sent as
  `fixedDiscountCents` or `discountBasisPoints`, never both. The form starts
  as the API would make the invoice from the job alone: issued today in the
  organization's time zone, for the service the job is of. The page asks
  for the services only once the job gets a form.
- `src/pages/invoice-edit.tsx` (`/invoices/:invoiceId/edit`): the same form
  for an invoice that exists, started from it (`toDraft`, which picks the
  item again when it reads as one of those services, and writes it out
  when none is named so any more). An invoice also lets what it copied from
  the job be corrected, the day of the visit and the pricing:
  the page keeps those (`PricingDraft`,
  `src/components/invoice-pricing-fields.tsx`) and puts them inside the form
  through `children`, because the discount is taken off what they come to
  (`subtotalCents`). `updateInvoice` sends only what changed, like
  `updateJob`: the API checks the rules between fields on the invoice as it
  will be. What an invoice charges changes what its job says is still due,
  so the jobs are asked for again. An invoice paid in full gets no form.
- `src/components/invoice-payments.tsx`: the payments of an invoice, on its
  page, where they are recorded, corrected and deleted. A payment has no
  route and no cache of its own, as it has no list in the API: it is part
  of its invoice, and `src/api/payments.ts` has only the requests that
  change one. The form (`src/components/payment-form.tsx`, `PaymentDraft`
  in `src/lib/payment-draft.ts`) opens in place under the list, one at a
  time, and this part of the page owns its requests as a page does for its
  form. "Record payment" starts it as the payment there usually is, so that
  nothing is typed: all that is still due, today in the organization's time
  zone, by e-transfer. The amount is kept in the form to what the API takes
  (`maxPaymentCents`): no more than what the invoice still has to receive,
  on top of what the payment already is. The API answers a payment with the
  payment alone, and what it changes is derived on the invoice (what was
  paid, what is due, `paid`, `locked`), so the invoice is asked for again
  after each request (`useInvoiceAgain`) and the form stays until the page
  shows the answer. The jobs are asked for again with it: each says
  whether its invoice was paid. `updatePayment` sends only what changed, like
  `updateJob`. Deleting asks twice. Lowering or deleting a payment is how an
  invoice paid in full is opened again, and the list says so.
- `src/pages/invoices.tsx` (`/invoices?month=YYYY-MM`): the invoices issued
  in one month, the latest first, where "Invoices" on the menu leads; each
  number leads to its invoice. The month is in the address, so the arrows
  are links and a month can be returned to (`parseMonth` and `monthRange`
  in `src/lib/dates.ts`); without one, or with anything that is not a
  month, it is the month the organization is in. A row reads the invoice's
  own copy (`billTo`, the item) with its total, what is still due and
  whether it is paid (`paidState` in `src/lib/invoice-labels.ts`, shown by
  `src/components/invoice-paid-badge.tsx`, shared with the invoice page
  and the day), and the footer adds up the month. No invoice is
  generated there: it is the invoice of a job, generated on the page of its
  day. The pages that generate, change or delete an invoice, and what
  changes its payments, ask for these lists again (`invoiceKeys.ranges()`),
  not for the invoice that was deleted, which its page still reads.
- `src/pages/revenue.tsx` (`/revenue?year=YYYY`): what a year came to,
  month by month, where "Revenue" on the menu leads. The year is in the
  address, as the month of the invoices is (`parseYear` in
  `src/lib/dates.ts`); without one, or with one the API has no answer for
  (`revenueYears` in `src/api/revenue.ts`), it is the year the organization
  is in. The API counts on two bases and the page shows both: the invoices
  issued in the month (invoiced, paid, outstanding) and the payments dated
  in it (received), with the completed jobs that have no invoice yet. The
  columns are described once (`columns`), for the header, the months and
  the total. A month leads to its invoices, and work not invoiced to the
  calendar of its month. Every invoice, payment and completed job changes
  these amounts, so the answer is not kept once the page is left
  (`gcTime: 0` in `revenueQueryOptions`): the page asks again each time it
  opens, and no page that changes one of those marks it stale.
- `src/pages/services.tsx` (`/services`): what the business offers, where
  "Services" on the menu leads, until it moves under the settings of the
  organization. The list is in the owner's order, with those no
  longer offered. A service is moved up or down in place: the API takes
  the order whole (`orderServices`, every id, in the order wanted) and
  answers the list, which is shown as it comes; a refusal means the list
  on screen was not the API's any more, so it is asked for again. A
  service is added (`src/pages/service-new.tsx`, at the end of the list)
  and renamed or deactivated (`src/pages/service-edit.tsx`) with one form
  (`src/components/service-form.tsx`); none is deleted, as with helpers.
  Jobs and series carry the name of their service, so saving one asks for
  their lists again and drops every job cached on its own: the form of an
  invoice starts from that name.
- `src/pages/settings.tsx` (`/settings`): the settings of the organization
  (`src/api/organization.ts`), where "Settings" on the menu leads: the
  business line by line as the API's PDF prints who issues an invoice, the
  tax, the number the next invoice gets and the time zone. An invoice
  copies them when it is generated, so a change reaches the invoices
  generated from then on. The form is a page of its own
  (`src/pages/settings-edit.tsx`, `/settings/edit`;
  `src/components/organization-form.tsx` over an `OrganizationDraft` in
  `src/lib/organization-draft.ts`, the tax rate typed as a percentage) and
  returns to the settings once saved. `updateOrganization` sends only what
  changed, like `updateJob`, and the page compares with what the form
  started from, not with the settings as they are when it is sent: every
  invoice generated moves the next number, and one that was not touched
  is never sent. For the same reason the settings are not kept once their
  pages are left (`gcTime: 0`, as for the revenue). The session carries
  the name and the time zone of the organization, so saving writes them
  there too: the header and every "today" follow without asking who is
  signed in. The time zone is picked from those the browser knows
  (`timeZones`), and the next number is kept in the form above the last
  one issued, as the API keeps it.
- `src/components/organization-logo.tsx`: the logo, on the page of the
  settings. It is no field of the form: the image is sent on its own, as
  soon as it is picked, as the body of the request under its own type
  (`putFile` in `src/api/client.ts`; the API takes no multipart form), and
  this part of the page owns those requests. It is shown by an `<img>` at
  the API's address (`logoUrl`), which changes with the settings so that a
  logo that was replaced is asked for again. Removing asks twice. What the
  API refuses of the file itself, too large or not a PNG or JPEG, is said
  in terms of the file, not of the request.
- `src/lib/`: what pages share that is not a component. `format.ts` is how
  money, hours, a length of time, percentages, days and times read on screen
  (`en-CA` and CAD, like the API's invoice PDF, until the organization has a
  locale); `dates.ts` reads a day, a month or a year from a URL
  (`parseDay`, `parseMonth`, `parseYear`); `job-labels.ts` names the API's
  job statuses and who does a job (`teamNames`);
  `series-labels.ts` says how the rule of a series reads (`repeatsLabel`).
- `src/auth/`: `RequireSession`, the layout route around every signed-in page
  (`GET /auth/me`, redirect to `/sign-in`), and `useSession()`.
- `src/pages/`: one component per route; `src/App.tsx` lists the routes.
- `src/components/`: shared pieces (`app-shell.tsx`); `src/components/ui/` is
  generated by the shadcn CLI and exempt from the Fast Refresh lint rule.
- `src/test/`: `renderApp()` renders the whole application at a URL with the
  providers of `main.tsx`; `mockApi()` replaces `fetch` with invented answers
  and records the requests. No request leaves a test. What was fetched is
  asked for again whenever a page shows it, as in the application, which
  would hide a change that forgets to mark something stale: a test of that
  renders with `keepFetched`, and then only what was marked is asked for
  again.
- Imports use the `@/` alias for `src/` and keep the file extension, as the
  API does.

## Commands

`nvm use` once, then `npm ci`. Then: npm run dev (http://localhost:5173, with
the API running on :3000) | npm run typecheck | npm run lint | npm run lint:fix
| npm test | npm run test:watch | npm run build | npm run preview

## Git: the human owns it

Never run `git add`, `git commit`, `git push`, `git merge`, `git rebase` or `gh`.
Never open pull requests.

Read-only git is fine: `status`, `diff`, `log`.

When a unit of work is ready, stop and propose the files to stage and a
Conventional Commit message. I run the commands myself.

Workflow: short-lived branch (`feat/`, `fix/`, `chore/`) -> pull request opened
on the GitHub web UI -> "Rebase and merge" -> `main`. The very first scaffolding
commit may go directly to `main`; the branch protection is enabled right after.

## Conventions

- Everything written to the repo is in English: code, comments, docs, commits.
- Small commits, one per concept.
- This is a public repository. No secrets and no real client data: `.env` is
  ignored, `.env.example` has fake values, fixtures and tests use invented data.
