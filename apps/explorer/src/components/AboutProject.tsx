import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router";
import { departmentColor } from "../data/departmentColors";
import { formatCount } from "../data/labels";
import { activeTeam, practiceMix } from "../data/queries";
import { company } from "../data/snapshot";
import { Avatar } from "./Avatar";
import { discBox, dotsPath, wedges } from "../geometry/constellation";

const SEEN = "osorio.welcome.seen";
const titles = ["Welcome to the digital twin", "Meet Osorio Consulting Group", "Where would you like to start?"];

// Remember the first visit even if the visitor closes the tab mid-tour. Storage can be blocked in private browsing.
function firstVisit() {
  for (const storage of ["localStorage", "sessionStorage"] as const) {
    try {
      if (window[storage].getItem(SEEN)) return false;
      window[storage].setItem(SEEN, "1");
      return true;
    } catch {
      // Fall back to the session, then to the current page load.
    }
  }
  return true;
}

/** The same portraits and practice dots visitors will find on the field service rollout. */
function Connections() {
  const team = activeTeam("ENG-002");
  const size = discBox(team.length);
  const mix = [...practiceMix("ENG-002")].sort((a, b) => b[1] - a[1]);
  return (
    <div className="welcome-connections" aria-hidden="true">
      <div>
        <span className="welcome-portraits">
          {team.slice(0, 3).map(({ employeeId }) => (
            <Avatar key={employeeId} employee={company.employeeById.get(employeeId)!} />
          ))}
        </span>
        People
      </div>
      <div>
        <svg viewBox={`0 0 ${size} ${size}`}>
          {wedges(mix).map(({ departmentId, dots }) => (
            <path
              key={departmentId}
              d={dotsPath(dots, size / 2, size / 2)}
              fill={departmentColor(departmentId).strong}
            />
          ))}
        </svg>
        Client teams
      </div>
      <div>
        <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5">
          {[7, 25, 43].map((y) => (
            <g key={y} transform={`translate(6 ${y})`}>
              <rect width="52" height="14" />
              <path d="M7 7h13" />
              <circle cx="44" cy="7" r="1.5" fill="currentColor" />
            </g>
          ))}
        </svg>
        Systems
      </div>
    </div>
  );
}

function FirmFigures() {
  const { employed, departments, offices, engagements, workstreams, systems } = company;
  const millions = Math.round(engagements.reduce((sum, e) => sum + e.contractValueUsd, 0) / 1_000_000);
  const figures = [
    ["Employees", employed.length],
    ["Departments", departments.length],
    ["Offices", offices.filter((office) => office.kind !== "remote").length],
    ["Client engagements", engagements.length],
    ["Workstreams", workstreams.length],
    ["Business systems", systems.length],
  ] as const;
  return (
    <>
      <p>Office and remote teams work together on client contracts worth about ${millions} million.</p>
      <dl className="welcome-figures">
        {figures.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{formatCount(value)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function Welcome({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    const element = dialog.current!;
    if (!element.open) element.showModal();
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  function close() {
    dialog.current?.close();
  }

  function choose(to: string) {
    close();
    // A link back to the current page from the footer won't trigger Layout's route-change effect.
    if (pathname === to) {
      window.scrollTo(0, 0);
      document.getElementById("main")?.focus({ preventScroll: true });
    }
  }

  return (
    <dialog
      className="welcome"
      ref={dialog}
      aria-labelledby="welcome-title"
      onClose={onClose}
      onKeyDown={(event) => {
        // Keep the site's search shortcut and keyboard focus inside the modal.
        if (event.key === "/") event.stopPropagation();
        if (event.key !== "Tab") return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>("button, a[href]");
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && event.target === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && event.target === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
    >
      <div className="welcome-top">
        <img src="/favicon.svg" alt="" width="26" height="26" />
        Osorio Explorer
        <span aria-hidden="true">
          Step {step + 1} of {titles.length}
        </span>
        <button type="button" aria-label="Close introduction" onClick={close}>
          ×
        </button>
      </div>
      <div className="welcome-progress" aria-hidden="true">
        {titles.map((title, i) => (
          <span key={title} data-reached={i <= step} />
        ))}
      </div>
      <div className="welcome-body" key={step}>
        <h2 id="welcome-title" tabIndex={-1} ref={heading}>
          <span className="visually-hidden">
            Step {step + 1} of {titles.length}.{" "}
          </span>
          {titles[step]}
        </h2>
        {step === 0 && (
          <>
            <p>
              Osorio Consulting Group is a fictional firm. Its digital twin is an interactive model of how people,
              client projects and software fit together.
            </p>
            <Connections />
            <p>If staff in Pittsburgh can’t sign in for a day, which client projects can still move forward?</p>
          </>
        )}
        {step === 1 && <FirmFigures />}
        {step === 2 && (
          <div className="welcome-choices">
            <Link to="/" onClick={() => choose("/")}>
              <strong>
                Explore the enterprise <span aria-hidden="true">→</span>
              </strong>
              Find someone on the globe, visit their department or follow a client project to its team.
            </Link>
            <Link to="/simulations" onClick={() => choose("/simulations")}>
              <strong>
                View simulations <span aria-hidden="true">→</span>
              </strong>
              Explore how outages could disrupt work or delay invoices, and where the firm could save on software.
            </Link>
          </div>
        )}
      </div>
      <div className="welcome-actions">
        {step === 0 ? (
          <button type="button" onClick={close}>
            Skip
          </button>
        ) : (
          <button type="button" onClick={() => setStep(step - 1)}>
            Back
          </button>
        )}
        {step < titles.length - 1 ? (
          <button type="button" onClick={() => setStep(step + 1)}>
            Next <span aria-hidden="true">→</span>
          </button>
        ) : (
          <span>Find “About this project” in the footer.</span>
        )}
      </div>
    </dialog>
  );
}

export function AboutProject() {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const open = () => setTarget(document.body);
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Storage and the portal target are available only after mount.
    if (firstVisit()) open();
  }, []);
  return (
    <>
      <button className="about-project" type="button" aria-haspopup="dialog" onClick={open}>
        About this project
      </button>
      {target && createPortal(<Welcome onClose={() => setTarget(null)} />, target)}
    </>
  );
}
