import type { Employee } from "../data/model";
import { normalize } from "../data/search";

/**
 * The reporting orbit's geometry: the managing partner at the centre and one ring for each level of line reporting
 * below them. Everything is in drawing units, about the centre; the canvas and the server's SVG both draw from it.
 */
export const ORBIT = {
  /** The outermost ring. */
  radius: 300,
  /** Room kept beyond it, so the outermost dots are never cut by the frame. */
  margin: 12,
} as const;
/** Half the drawing's width and height. */
export const ORBIT_EXTENT = ORBIT.radius + ORBIT.margin;

export interface OrbitNode {
  person: Employee;
  parent: OrbitNode | null;
  children: OrbitNode[];
  /** Levels below the centre: the centre is 0. */
  depth: number;
  /** Clockwise from twelve o'clock, in radians. */
  angle: number;
  /** Distance from the centre, which is its ring's radius. */
  distance: number;
  x: number;
  y: number;
  /** The dot's radius at the whole view, in drawing units: larger for those with more people below them. */
  size: number;
  /** Index into the department order the layout was given, for colour. */
  group: number;
  /** Everyone below them in the reporting line. */
  descendants: number;
}

export interface OrbitLayout {
  root: OrbitNode;
  /** Every person, depth first from the centre: managers before their reports. */
  nodes: OrbitNode[];
  byId: Map<string, OrbitNode>;
  /** Each level's ring radius, from the centre's 0. */
  rings: number[];
  /** The arc between neighbouring teammates with no reports of their own: the closest the dots come. */
  spacing: number;
}

/**
 * Lays everyone out on rings, one per level. Each person with no reports takes an equal arc of their ring, with twice
 * that between teams, and each manager sits midway over their team, so a team keeps to its manager's slice and no
 * reporting lines cross. A slot near the centre is a wider angle than one at the rim, which keeps the arcs equal.
 *
 * Teams are ordered by department, in `departmentOrder`, then by name, so a department's colour runs together. Anyone
 * whose manager is not among `people` reports to the centre.
 */
export function layOutOrbit(people: Employee[], departmentOrder: string[]): OrbitLayout {
  const group = new Map(departmentOrder.map((id, index) => [id, index]));
  const known = new Set(people.map((person) => person.employeeId));
  const centre = people.find((person) => person.managerId === null) ?? people[0];
  if (!centre) throw new Error("The orbit needs at least one person.");
  const reports = new Map<string, Employee[]>();
  for (const person of people) {
    if (person === centre) continue;
    const manager = person.managerId && known.has(person.managerId) ? person.managerId : centre.employeeId;
    const team = reports.get(manager);
    if (team) team.push(person);
    else reports.set(manager, [person]);
  }
  const order = (person: Employee) => group.get(person.departmentId) ?? departmentOrder.length;
  for (const team of reports.values()) {
    team.sort((a, b) => order(a) - order(b) || a.displayName.localeCompare(b.displayName));
  }

  const nodes: OrbitNode[] = [];
  const byId = new Map<string, OrbitNode>();
  const leaves: OrbitNode[] = [];
  function visit(person: Employee, parent: OrbitNode | null): OrbitNode {
    const node: OrbitNode = {
      person,
      parent,
      children: [],
      depth: parent ? parent.depth + 1 : 0,
      angle: 0,
      distance: 0,
      x: 0,
      y: 0,
      size: 0,
      group: order(person),
      descendants: 0,
    };
    nodes.push(node);
    byId.set(person.employeeId, node);
    for (const report of reports.get(person.employeeId) ?? []) {
      const child = visit(report, node);
      node.children.push(child);
      node.descendants += 1 + child.descendants;
    }
    if (!node.children.length && parent) leaves.push(node);
    return node;
  }
  const root = visit(centre, null);
  const levels = Math.max(1, ...nodes.map((node) => node.depth));
  const rings = Array.from({ length: levels + 1 }, (_, depth) => (ORBIT.radius * depth) / levels);

  // Equal arcs: a slot's angle is inversely proportional to its ring's radius, and teams stand two slots apart.
  const slot = (node: OrbitNode) => 1 / node.depth;
  const gap = (a: OrbitNode, b: OrbitNode) => ((a.parent === b.parent ? 1 : 2) * (slot(a) + slot(b))) / 2;
  const turn = leaves.length
    ? leaves.reduce((sum, leaf, i) => sum + gap(leaf, leaves[(i + 1) % leaves.length]!), 0)
    : 1;
  let along = leaves.length ? gap(leaves[leaves.length - 1]!, leaves[0]!) / 2 : 0;
  leaves.forEach((leaf, i) => {
    if (i > 0) along += gap(leaves[i - 1]!, leaf);
    leaf.angle = (along / turn) * 2 * Math.PI;
  });
  // Managers sit midway over their team, from the outermost levels in.
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i]!;
    if (node.children.length) {
      node.angle = (node.children[0]!.angle + node.children[node.children.length - 1]!.angle) / 2;
    }
  }
  const spacing = (2 * Math.PI * ORBIT.radius) / (turn * levels);
  for (const node of nodes) {
    node.distance = rings[node.depth]!;
    node.x = node.distance * Math.sin(node.angle);
    node.y = -node.distance * Math.cos(node.angle);
    node.size = spacing * Math.min(2.6, 0.32 + 0.065 * Math.sqrt(node.descendants));
  }
  root.size = spacing * 3;
  return { root, nodes, byId, rings, spacing };
}

/**
 * The reporting line from a manager to one of their reports, as a cubic curve that leaves the manager along their own
 * radius and meets the report along theirs, crossing between the two rings: [x0, y0, x1, y1, x2, y2, x3, y3]. From the
 * centre, which has no direction of its own, the line runs straight out.
 */
export function linkCurve(from: OrbitNode, to: OrbitNode) {
  const middle = (from.distance + to.distance) / 2;
  const start = from.depth === 0 ? to.angle : from.angle;
  return [
    from.x,
    from.y,
    middle * Math.sin(start),
    -middle * Math.cos(start),
    middle * Math.sin(to.angle),
    -middle * Math.cos(to.angle),
    to.x,
    to.y,
  ] as const;
}

/** The view: the drawing point at the middle of the canvas, and how far the view has zoomed in on it. */
export interface OrbitCamera {
  x: number;
  y: number;
  zoom: number;
}

/** How the whole drawing fits a canvas `width` by `height` CSS pixels: whole, and centred, as the SVG fits it. */
export function fitOrbit(width: number, height: number) {
  return { scale: Math.min(width, height) / (2 * ORBIT_EXTENT), cx: width / 2, cy: height / 2 };
}
export type OrbitFit = ReturnType<typeof fitOrbit>;

/** Where a drawing point appears on the canvas, in CSS pixels. */
export function toScreen(x: number, y: number, camera: OrbitCamera, fit: OrbitFit) {
  const scale = fit.scale * camera.zoom;
  return { x: fit.cx + (x - camera.x) * scale, y: fit.cy + (y - camera.y) * scale };
}

/** The drawing point under a canvas spot. */
export function toDrawing(x: number, y: number, camera: OrbitCamera, fit: OrbitFit) {
  const scale = fit.scale * camera.zoom;
  return { x: camera.x + (x - fit.cx) / scale, y: camera.y + (y - fit.cy) / scale };
}

/**
 * Keeps the view on the drawing: whole, the view is centred; zoomed in, its middle may move as far from the centre
 * as the drawing reaches, less the part of it already in view.
 */
export function keepInView(camera: OrbitCamera): OrbitCamera {
  const reach = ORBIT_EXTENT * Math.max(0, 1 - 1 / camera.zoom);
  const off = Math.hypot(camera.x, camera.y);
  if (off <= reach) return camera;
  const k = off ? reach / off : 0;
  return { x: camera.x * k, y: camera.y * k, zoom: camera.zoom };
}

/** The view at `zoom` that shows drawing point `held` at canvas spot (x, y). */
export function holding(held: { x: number; y: number }, x: number, y: number, zoom: number, fit: OrbitFit) {
  const scale = fit.scale * zoom;
  return { x: held.x - (x - fit.cx) / scale, y: held.y - (y - fit.cy) / scale, zoom };
}

/** The view at `zoom` that keeps the drawing point under canvas spot (x, y) where it is. */
export function zoomAbout(camera: OrbitCamera, fit: OrbitFit, x: number, y: number, zoom: number): OrbitCamera {
  return holding(toDrawing(x, y, camera, fit), x, y, zoom, fit);
}

/** The closest the view comes: where neighbouring dots at the rim stand about 32 CSS pixels apart. */
export function closestZoom(spacing: number, fit: OrbitFit) {
  return Math.min(64, Math.max(6, 32 / (spacing * fit.scale)));
}

/** The zoom stops the buttons, keys and clicks move between: the whole view, the closest, and three evenly between. */
export function zoomStops(closest: number) {
  return [0, 1, 2, 3, 4].map((step) => closest ** (step / 4));
}

/**
 * A search over `people`: up to `limit` people matching every word of a query in their name or title, without regard
 * to case or accents, those whose name starts with the query first, each group in name order.
 */
export function peopleFinder(people: Employee[], limit = 8) {
  const entries = [...people]
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
    .map((person) => ({
      person,
      name: normalize(person.displayName),
      text: normalize(`${person.displayName} ${person.jobTitle}`),
    }));
  return (query: string): Employee[] => {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const whole = words.join(" ");
    const found = entries.filter((entry) => words.every((word) => entry.text.includes(word)));
    const first = found.filter((entry) => entry.name.startsWith(whole));
    const rest = found.filter((entry) => !entry.name.startsWith(whole));
    return [...first, ...rest].slice(0, limit).map((entry) => entry.person);
  };
}
