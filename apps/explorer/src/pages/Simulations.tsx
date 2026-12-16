import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { SystemLink } from "../components/links";
import { useReducedMotion } from "../components/motion";
import { usePageTitle } from "../components/Page";
import { SimulationEnvironment } from "../components/SimulationEnvironment";
import { company } from "../data/snapshot";

// Only the public prompts belong here. The scoring assumptions and expected answers stay outside the app.
const categories = [
  {
    title: "Operational resilience",
    label: "System outages",
    scenarios: [
      {
        id: "S1",
        officeId: "OFF-PIT",
        systemIds: ["SYS-002"],
        title: "Pittsburgh sign-in outage",
        choice: "Pittsburgh sign-in",
        date: "January 12, 2027",
        scope: "Pittsburgh, PA",
        duration: "1 day",
        question: "Which client projects stall if everyone in Pittsburgh loses access?",
        brief: "Pittsburgh staff can’t sign in for a day. Teams in other offices still depend on their work.",
        records: null,
      },
      {
        id: "S2",
        systemIds: ["SYS-002"],
        title: "Firm-wide sign-in outage",
        choice: "Firm-wide sign-in",
        date: "January 13, 2027",
        scope: "Firm-wide",
        duration: "4 hours",
        question: "Can teams using client systems keep working when the firm’s sign-in service fails?",
        brief: "Nobody can sign in to Osorio’s systems. Some teams also have accounts and devices supplied by clients.",
        records: <Link to="/engagements">Client engagements</Link>,
      },
      {
        id: "S3",
        officeId: "OFF-REM",
        systemIds: ["SYS-013"],
        title: "Remote access outage",
        choice: "Remote access",
        date: "January 14, 2027",
        scope: "Remote staff",
        duration: "1 day",
        question: "Who loses access from home, and which client milestones are due that day?",
        brief: "Only remote access fails. Teams in the office may still need a remote colleague to meet a deadline.",
        records: null,
      },
      {
        id: "S6",
        systemIds: ["SYS-004"],
        title: "Document management outage",
        choice: "Shared documents",
        date: "January 19–20, 2027",
        scope: "Firm-wide",
        duration: "2 days",
        question: "Which teams can work around missing files, and which have to stop?",
        brief: "Teams lose access to shared files. Some use them for reference, while others need to edit them.",
        records: <Link to="/engagements">Client engagements</Link>,
      },
      {
        id: "S8",
        systemIds: ["SYS-003", "SYS-015", "SYS-016"],
        title: "Collaboration vendor outage",
        choice: "Email, chat and video",
        date: "January 21, 2027",
        scope: "Larchmont Workplace",
        duration: "1 day",
        question: "What still works when email, chat and video meetings all go down together?",
        brief:
          "Larchmont Workplace provides all three services. Teams need another way to reach clients and colleagues.",
        records: null,
      },
    ],
  },
  {
    title: "Financial exposure",
    label: "Billing delays",
    scenarios: [
      {
        id: "S4",
        systemIds: ["SYS-008"],
        title: "Billing outage",
        choice: "Invoicing",
        date: "January 4–8, 2027",
        scope: "Finance and billing",
        duration: "5 days",
        question: "Which invoices go out late, and how much billing moves to the following week?",
        brief: "Client work continues, but Finance can’t send invoices during the first working week of January.",
        records: <Link to="/engagements">Client engagements</Link>,
      },
      {
        id: "S5",
        systemIds: ["SYS-006"],
        title: "Time approval outage",
        choice: "Timesheet approvals",
        date: "January 4–6, 2027",
        scope: "Time and expense",
        duration: "3 days",
        question: "Which invoices have to wait for managers to approve December hours?",
        brief: "Managers can’t approve timesheets. Some clients pay by the hour and others pay by project milestone.",
        records: <Link to="/documents">Client agreements</Link>,
      },
    ],
  },
  {
    title: "Cost optimization",
    label: "Software costs",
    scenarios: [
      {
        id: "S7",
        systemIds: undefined,
        title: "Software spending review",
        choice: "Subscription review",
        date: "December 31, 2026",
        scope: "Firm-wide",
        duration: "Annual savings",
        question: "Which software costs could fall while every current holder keeps equivalent access?",
        brief: "Compare unrestricted cuts with moving people to equivalent tools. Allow for extra seats before renewal.",
        records: <Link to="/systems">Software costs and usage</Link>,
      },
    ],
  },
];

const scenarios = categories.flatMap(({ title, scenarios }) =>
  scenarios.map((scenario) => ({ ...scenario, category: title })),
);

type LibraryPlace = { top: number | null };
type Scenario = (typeof scenarios)[number];

const arrival = { duration: 240, easing: "cubic-bezier(0.25, 0.7, 0.25, 1)" };

// Only move the visible part of the footer when the new content changes the page height.
function moveFooter(footer: Element, from: number) {
  const top = footer.getBoundingClientRect().top;
  const start = Math.min(window.innerHeight, from);
  const end = Math.min(window.innerHeight, top);
  if (start === end) return;
  return footer.animate([{ translate: `0 ${start - top}px` }, { translate: `0 ${end - top}px` }], arrival);
}

/** Keep the outgoing view until it has faded, including when the URL changes via Back and Forward. */
function useSimulationView(requested: Scenario | undefined, origin?: LibraryPlace) {
  const [active, setActive] = useState(requested);
  const content = useRef<HTMLDivElement>(null);
  const runButton = useRef<HTMLButtonElement>(null);
  const place = useRef<LibraryPlace | null>(null);
  const focusAtStart = useRef<Element | null>(null);
  const footerTop = useRef<number | null>(null);
  const reduced = useReducedMotion();

  // Move focus and restore the scroll position only once the destination is in the document.
  useLayoutEffect(() => {
    // Save the origin early so Back or Escape can also cancel a run during the first fade.
    if (requested) place.current = origin ?? { top: null };
    if (active !== requested) {
      focusAtStart.current = document.activeElement;
      return;
    }
    const panel = content.current;
    if (!panel) return;
    // Respect focus moved into search, the menu or the footer during the fade.
    const focused = document.activeElement;
    const moveFocus = focused === focusAtStart.current || focused === document.body || panel.contains(focused);
    focusAtStart.current = null;
    if (active) {
      window.scrollTo(0, 0);
      if (moveFocus) panel.querySelector("h1")?.focus({ preventScroll: true });
      return;
    }
    const saved = place.current;
    if (!saved) return;
    place.current = null;
    const trigger = runButton.current;
    if (trigger && saved.top !== null) {
      const top = saved.top;
      if (moveFocus) trigger.focus({ preventScroll: true });
      const restore = () => {
        const target = Math.min(top, window.innerHeight - trigger.offsetHeight - 16);
        window.scrollBy(0, trigger.getBoundingClientRect().top - target);
      };
      // With no fade, wait for the browser's own history restoration to finish.
      if (footerTop.current !== null) return restore();
      const frame = requestAnimationFrame(restore);
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo(0, 0);
    if (moveFocus) panel.closest("main")?.focus({ preventScroll: true });
  }, [active, requested, origin]);

  useLayoutEffect(() => {
    const panel = content.current;
    if (reduced || !panel?.animate || document.hidden) {
      footerTop.current = null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- With no browser animation to finish, swap before moving focus.
      if (active !== requested) setActive(requested);
      return;
    }
    const footer = document.querySelector(".site-footer");
    if (active === requested) {
      const from = footerTop.current;
      if (from === null) return;
      footerTop.current = null;
      const enter = panel.animate([{ opacity: 0 }, { opacity: 1 }], arrival);
      const move = footer && moveFooter(footer, from);
      return () => {
        enter.cancel();
        move?.cancel();
      };
    }

    // Back can restore the destination's scroll position while the old scene is still visible.
    const y = window.scrollY;
    const frame = requestAnimationFrame(() => {
      if (window.scrollY !== y) window.scrollTo(0, y);
    });
    const leave = panel.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 150,
      easing: "ease-in-out",
      fill: "forwards",
    });
    leave.onfinish = () => {
      footerTop.current = footer?.getBoundingClientRect().top ?? window.innerHeight;
      setActive(requested);
    };
    return () => {
      cancelAnimationFrame(frame);
      leave.onfinish = null;
      leave.cancel();
    };
  }, [requested, active, reduced]);

  return { content, active, runButton };
}

export function Simulations() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { key, state } = useLocation();
  const navigating = useRef(false);
  const requested = scenarios.find(({ id }) => id === params.get("run"));
  const { content, active, runButton } = useSimulationView(requested, state?.simulationOrigin);
  const selected = requested ?? scenarios.find(({ id }) => id === params.get("scenario")) ?? scenarios[0]!;
  usePageTitle(active?.title ?? "Simulations");

  // A second click can arrive before the router commits the new location and the panel becomes inert.
  useLayoutEffect(() => {
    navigating.current = false;
  }, [key]);

  function choose(id: string) {
    const next = new URLSearchParams(params);
    next.set("scenario", id);
    next.delete("run");
    // Choosing another brief shouldn't add a history entry for every arrow key press.
    setParams(next, { replace: true });
  }

  function run() {
    if (navigating.current || requested) return;
    navigating.current = true;
    const origin: LibraryPlace = { top: runButton.current!.getBoundingClientRect().top };
    const next = new URLSearchParams(params);
    next.delete("scenario");
    next.set("run", selected.id);
    setParams(next, { state: { simulationOrigin: origin } });
  }

  function exit() {
    if (navigating.current || !requested) return;
    navigating.current = true;
    if (state?.simulationOrigin) {
      navigate(-1);
    } else {
      // Shared runs have no library entry. Return to the corresponding brief.
      choose(requested.id);
    }
  }

  // Install Escape before the first paint, in the same commit that focuses
  // a shared run's heading. It also works during the fade from the library.
  const exitOnEscape = useEffectEvent(exit);
  useLayoutEffect(() => {
    if (!requested) return;
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || event.repeat) return;
      if (document.querySelector("dialog[open], .mast-search")) return;
      exitOnEscape();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [requested]);

  return (
    <div className="simulation-content" ref={content} inert={active !== requested}>
      {active ? (
        <SimulationEnvironment key={active.id} scenario={active} onExit={exit} />
      ) : (
        <>
          <header className="index-lead on-field bleed" data-rise="">
            <h1>Simulations</h1>
            <p className="scenario-intro">Choose a scenario to see what’s at stake.</p>
          </header>
          <div className="simulation-library">
            <div className="scenario-list" role="radiogroup" aria-label="Choose a scenario">
              {categories.map(({ label, scenarios }, index) => (
                <section key={label} role="group" aria-labelledby={"scenario-group-" + index}>
                  <h2 id={"scenario-group-" + index}>{label}</h2>
                  {scenarios.map(({ id, choice }) => (
                    <label key={id}>
                      <input
                        type="radio"
                        name="scenario"
                        value={id}
                        checked={selected.id === id}
                        onChange={() => choose(id)}
                      />
                      <span>{choice}</span>
                      <span aria-hidden="true">→</span>
                    </label>
                  ))}
                </section>
              ))}
            </div>
            <label className="scenario-picker">
              Choose a scenario
              <select value={selected.id} onChange={(event) => choose(event.target.value)}>
                {categories.map(({ label, scenarios }) => (
                  <optgroup key={label} label={label}>
                    {scenarios.map(({ id, title }) => (
                      <option key={id} value={id}>
                        {title}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <div className="scenario-preview" aria-live="polite">
              {scenarios.map((scenario) => (
                <article
                  key={scenario.id}
                  id={scenario.id}
                  className="scenario-brief on-field"
                  data-selected={selected.id === scenario.id}
                  aria-labelledby={scenario.id + "-question"}
                >
                  <div className="scenario-meta">
                    <span className="scenario-id">{scenario.id}</span>
                    <span>{scenario.date}</span>
                    <span>{scenario.duration}</span>
                  </div>
                  <h2 id={scenario.id + "-question"}>{scenario.question}</h2>
                  <p>{scenario.brief}</p>
                  <div className="scenario-run">
                    <button
                      type="button"
                      ref={selected.id === scenario.id ? runButton : undefined}
                      onClick={run}
                      aria-describedby={scenario.id + "-status"}
                    >
                      Run simulation <span aria-hidden="true">→</span>
                    </button>
                    <span id={scenario.id + "-status"}>Preview only. Explore people, projects and systems.</span>
                  </div>
                  <div className="scenario-links">
                    <strong>Related records</strong>
                    {"officeId" in scenario && scenario.officeId && (
                      <Link to={"/people?office=" + scenario.officeId}>
                        {company.officeById.get(scenario.officeId)?.name} staff
                      </Link>
                    )}
                    {scenario.systemIds?.map((id) => (
                      <SystemLink key={id} id={id} />
                    ))}
                    {scenario.records}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
