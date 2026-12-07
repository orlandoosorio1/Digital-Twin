import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { departmentColor } from "../data/departmentColors";
import { formatCount } from "../data/labels";
import { company } from "../data/snapshot";

const groups = company.departments.map((department) => ({
  ...department,
  color: departmentColor(department.departmentId),
  members: (company.employeesByDepartment.get(department.departmentId) ?? []).filter(company.isEmployed),
}));

// Sample the surface of a tilted ring. The angle around its axis encodes the department.
function drawField() {
  const total = company.employed.length;
  const turn = Math.PI * 2;
  let index = 0;
  return groups
    .flatMap((group) =>
      group.members.map((employee) => {
        const u = (turn * index) / total - 1.5;
        const v = index++ * (Math.PI * (3 - Math.sqrt(5)));
        const radius = 176 + 57 * Math.cos(v);
        const x = radius * Math.cos(u);
        const y = radius * Math.sin(u) * 0.65 + 57 * Math.sin(v) * 0.76;
        const depth = Math.sin(u) * 0.5 + Math.sin(v) * 0.5;
        return {
          id: employee.employeeId,
          color: group.color,
          depth,
          x: 280 + 0.96 * x + 0.28 * y,
          y: 205 - 0.28 * x + 0.96 * y,
        };
      }),
    )
    .sort((a, b) => a.depth - b.depth);
}
const dots = drawField();

export function EmployeeField() {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (typeof window === "undefined" || window.CSS?.supports("animation-timeline: view()")) return;
    const figure = panel.current;
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!figure || !media) return;
    let frame = 0;
    function update() {
      frame = 0;
      if (!figure || media?.matches) return;
      const top = figure.getBoundingClientRect().top;
      const progress = Math.max(0, Math.min(1, (window.innerHeight * 0.75 - top) / (window.innerHeight * 0.65)));
      figure.style.setProperty("--growth", String(progress));
    }
    const schedule = () => {
      if (!frame && !media.matches) frame = requestAnimationFrame(update);
    };
    schedule();
    media.addEventListener("change", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div className="employee-field" ref={panel}>
      <figure className="figure-inner">
        <div className="field-art">
          <svg
            viewBox="0 0 560 410"
            role="img"
            aria-label={formatCount(dots.length) + " employee dots grouped by department in a tilted ring"}
          >
            <g fill="none" stroke="#cfcbc0" strokeWidth=".7" aria-hidden="true">
              <path d="M18 205H542 M280 14V396" strokeDasharray="2 6" />
              <path d="M20 22h14m-7 -7v14 M526 22h14m-7 -7v14 M20 388h14m-7 -7v14 M526 388h14m-7 -7v14" />
            </g>
            {dots.map((dot) => (
              <circle
                key={dot.id}
                cx={dot.x}
                cy={dot.y}
                r={2.6 + dot.depth * 0.8}
                fill={dot.color.tint}
                stroke={dot.color.strong}
                strokeWidth={1.3}
              />
            ))}
          </svg>
        </div>
        <figcaption>
          <strong>Department headcount</strong>
          <p className="field-number">{formatCount(dots.length)}</p>
          <p>Each dot represents one employee.</p>
          <ul>
            {groups.map((group) => (
              <li key={group.departmentId}>
                <Link to={"/departments/" + group.departmentId}>
                  <i style={{ background: group.color.strong }} />
                  {group.name}
                </Link>
                <span>{group.members.length}</span>
              </li>
            ))}
          </ul>
        </figcaption>
      </figure>
    </div>
  );
}
