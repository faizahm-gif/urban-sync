import { useId, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Button } from "../../components/Button";
import { TextField } from "../../components/TextField";

// Synthetic demo details: the .example domain can never reach a real inbox.
const GENERAL_EMAIL = "hello@urbansync.example";

const contactChannels = [
  { label: "General enquiries", value: GENERAL_EMAIL, href: `mailto:${GENERAL_EMAIL}` },
  { label: "Recyclers and contractors", value: "partners@urbansync.example", href: "mailto:partners@urbansync.example" },
  { label: "Phone", value: "+91 40 0000 0000", href: "tel:+914000000000" },
];

const officeLines = ["Urban Sync demo office", "Plot 00, Sample Industrial Estate", "Jeedimetla, Hyderabad 500055"];

const topics = ["General question", "Report follow-up", "Recycler or contractor partnership", "Data or accessibility issue"];

type FormErrors = Partial<Record<"name" | "email" | "message", string>>;

/** Contact page: demo contact details, office hours and a message form that opens the visitor's email app. */
export function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(topics[0]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [isDraftOpened, setIsDraftOpened] = useState(false);
  const topicId = useId();
  const messageId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    if (!name.trim()) nextErrors.name = "Enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!message.trim()) nextErrors.message = "Write a message.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const body = `${message.trim()}\n\n${name.trim()}\n${email.trim()}`;
    window.location.href = `mailto:${GENERAL_EMAIL}?${new URLSearchParams({ subject: topic, body }).toString().replaceAll("+", "%20")}`;
    setIsDraftOpened(true);
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-16">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold tracking-[0.2em] text-ink-muted uppercase">Contact us</p>
        <h1 className="text-molten mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">Get in touch</h1>
        <p className="mt-5 text-lg text-ink-muted">
          Questions about a report, a partnership or the platform? Reach the team below. To report debris or dust, use{" "}
          <Link to="/report" className="font-semibold text-molten-300 underline hover:text-molten-400">
            the report page
          </Link>{" "}
          so it reaches the right people straight away.
        </p>
        <p role="note" className="mt-4 rounded-xl border border-molten-400/40 bg-molten-900/50 px-4 py-2 text-sm text-ink-muted">
          Demo details: these contacts are synthetic and not monitored.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <aside className="flex flex-col gap-4">
          <section aria-labelledby="contact-channels" className="surface-molten p-6">
            <h2 id="contact-channels" className="text-lg font-semibold text-molten-300">
              Reach us
            </h2>
            <dl className="mt-4 flex flex-col gap-4">
              {contactChannels.map((channel) => (
                <div key={channel.label}>
                  <dt className="text-xs font-semibold tracking-wider text-ink-muted uppercase">{channel.label}</dt>
                  <dd className="mt-1">
                    <a href={channel.href} className="text-ink hover:text-molten-300">
                      {channel.value}
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="contact-office" className="surface-molten p-6">
            <h2 id="contact-office" className="text-lg font-semibold text-molten-300">
              Office
            </h2>
            <address className="mt-4 text-ink not-italic">
              {officeLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <p className="mt-4 text-sm text-ink-muted">Monday to Saturday, 9:30 am to 6:00 pm IST</p>
            <p className="mt-1 text-sm text-ink-muted">We usually reply within two working days.</p>
          </section>
        </aside>

        <form onSubmit={handleSubmit} noValidate aria-labelledby="contact-form-title" className="surface-molten flex flex-col gap-4 p-6">
          <h2 id="contact-form-title" className="text-lg font-semibold text-molten-300">
            Send a message
          </h2>
          <TextField label="Name" autoComplete="name" value={name} error={errors.name} onChange={(event) => setName(event.target.value)} />
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            error={errors.email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor={topicId} className="text-sm font-medium text-ink-muted">
              Topic
            </label>
            <select
              id={topicId}
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              className="rounded-xl border border-molten-400/40 bg-molten-950/80 px-4 py-2.5 text-ink focus:border-molten-300 focus:shadow-glow focus:outline-none"
            >
              {topics.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={messageId} className="text-sm font-medium text-ink-muted">
              Message
            </label>
            <textarea
              id={messageId}
              rows={5}
              value={message}
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={errors.message ? `${messageId}-error` : undefined}
              onChange={(event) => setMessage(event.target.value)}
              className="rounded-xl border border-molten-400/40 bg-molten-950/80 px-4 py-2.5 text-ink placeholder:text-ink-muted/50 focus:border-molten-300 focus:shadow-glow focus:outline-none"
            />
            {errors.message && (
              <p id={`${messageId}-error`} role="alert" className="text-sm text-danger">
                {errors.message}
              </p>
            )}
          </div>
          <Button type="submit">Open in my email app</Button>
          {isDraftOpened && (
            <p role="status" className="text-sm text-ink-muted">
              Your email app should open with the message ready to send.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
