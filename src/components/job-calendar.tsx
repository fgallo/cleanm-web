import FullCalendar, {
  type DatesSetInfo,
  type EventDisplayInfo,
  type EventInput,
} from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import classicThemePlugin from "@fullcalendar/react/themes/classic";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import { cn } from "cn";
import { CircleDollarSign, ReceiptText } from "lucide-react";
import { Temporal } from "temporal-polyfill";

import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "./job-calendar.css";

import type { InvoiceSummary } from "@/api/invoices.ts";
import type { DateRange, Job } from "@/api/jobs.ts";
import { paidState, paidStateLabels } from "@/lib/invoice-labels.ts";

// The month and week calendar of jobs. The only module that imports
// FullCalendar: the page gives it jobs and is told which days are on
// screen, so that it can ask the API for them, and what was clicked, so
// that it can decide where that leads.
export default function JobCalendar({
  jobs,
  initialDate,
  onRangeChange,
  onJobClick,
  onDayClick,
}: {
  jobs: Job[];
  // The day (YYYY-MM-DD) the calendar opens on; today when absent.
  initialDate?: string;
  onRangeChange: (range: DateRange) => void;
  onJobClick: (job: Job) => void;
  // A day was clicked: its number in the month, its heading in the week.
  onDayClick: (date: string) => void;
}) {
  return (
    <FullCalendar
      plugins={[dayGridPlugin, timeGridPlugin, classicThemePlugin]}
      initialView="dayGridMonth"
      initialDate={initialDate}
      headerToolbar={{
        left: "prev,next today",
        center: "title",
        right: "dayGridMonth,timeGridWeek",
      }}
      events={jobs.map(toEvent)}
      eventContent={(info) => (
        <JobEvent
          info={info}
          job={jobs.find((candidate) => candidate.id === info.event.id)}
        />
      )}
      datesSet={(info) => onRangeChange(toRange(info))}
      // A click handler is also what makes the events reachable with the
      // keyboard: FullCalendar renders them focusable when there is one.
      eventClick={(info) => {
        const job = jobs.find((candidate) => candidate.id === info.event.id);
        if (job !== undefined) {
          onJobClick(job);
        }
      }}
      navLinks
      navLinkDayClick={(date) => onDayClick(toDay(date))}
      eventTimeFormat={{
        hour: "numeric",
        minute: "2-digit",
        meridiem: "short",
      }}
      // A month cell shows a few jobs and a "+N more" link for the rest.
      dayMaxEvents
      allDaySlot={false}
      nowIndicator
      // The calendar fills the window below the header and scrolls inside,
      // which is what lets the week open at 7 am with the night above it.
      height="calc(100dvh - 11rem)"
      scrollTime="07:00:00"
    />
  );
}

// What an event says: the time and the client, as FullCalendar writes them
// and in the classes its theme gives each, and a mark after the name once
// the job has an invoice. The name is what gives way in a narrow cell, so
// the mark stays in sight.
function JobEvent({
  info,
  job,
}: {
  info: EventDisplayInfo;
  job: Job | undefined;
}) {
  const invoice = job?.invoice ?? null;
  return (
    <>
      {info.timeText !== "" && (
        <div className={info.timeClass}>{info.timeText}</div>
      )}
      <div className={cn(info.titleClass, "flex items-center gap-1")}>
        <span className="truncate">{info.event.title}</span>
        {invoice !== null && <InvoiceMark invoice={invoice} />}
      </div>
    </>
  );
}

// The mark of a job that has an invoice: a receipt while any of it is still
// to come in, a coin once it is paid, so a month shows at a glance what is
// owed. The title is what a pointer shows and a screen reader says.
function InvoiceMark({ invoice }: { invoice: InvoiceSummary }) {
  const state = paidState(invoice);
  const Mark = state === "paid" ? CircleDollarSign : ReceiptText;
  return (
    <Mark role="img" className="size-3 shrink-0">
      <title>
        {`Invoice #${invoice.number}, ${paidStateLabels[state].toLowerCase()}`}
      </title>
    </Mark>
  );
}

// A job's date and time have no time zone, and neither do these strings:
// FullCalendar shows them as written, whatever the browser's zone is. A
// job takes the room of the time at the house, which is shorter than its
// hours of cleaning when several people do it.
function toEvent(job: Job): EventInput {
  const start = Temporal.PlainDateTime.from(
    `${job.scheduledDate}T${job.startTime}`,
  );
  return {
    id: job.id,
    title: job.client.name,
    start: start.toString(),
    end: start.add({ minutes: job.onSiteMinutes }).toString(),
    className: job.status === "cancelled" ? "line-through opacity-60" : "",
  };
}

// FullCalendar hands a clicked day as a `Date` at midnight in the browser's
// zone, so its local year, month and day are the day that was clicked.
function toDay(date: Date): string {
  return new Temporal.PlainDate(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
  ).toString();
}

// The days on screen, which for a month include the tail of the previous
// one and the head of the next. FullCalendar's `end` is exclusive (the
// midnight after the last day); the API's `to` is inclusive.
function toRange(info: DatesSetInfo): DateRange {
  const from = Temporal.PlainDate.from(info.startStr.slice(0, 10));
  const to = Temporal.PlainDate.from(info.endStr.slice(0, 10)).subtract({
    days: 1,
  });
  return { from: from.toString(), to: to.toString() };
}
