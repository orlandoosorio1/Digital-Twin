"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line } from "@react-three/drei/core/Line";
import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import type { OrbitControls as OrbitController } from "three-stdlib";
import { Color, OrthographicCamera, Quaternion, Vector3 } from "three";
import type { Portfolio } from "@/lib/api";
import type { SceneProps } from "./PortfolioScene";
import styles from "./scene.module.css";

type MapProps = SceneProps & { reduceMotion: boolean; onLost: () => void };
type Point = [number, number, number];

function orbit(center: Point, angle: number, radius = 1): Point {
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius;
  return [center[0] + 1.75 * x, center[1] + .72 * y + .27 * x, .34 * y];
}

function layout(portfolio: Portfolio) {
  const vendors = [...portfolio.vendors].sort((a, b) => a.id.localeCompare(b.id));
  return vendors.map((vendor, i) => {
    const center: Point = [(i - (vendors.length - 1) / 2) * 4.5, i % 2 ? -.53 : .53, 0];
    const apps = portfolio.applications.filter(app => app.vendorId === vendor.id).sort((a, b) => a.id.localeCompare(b.id));
    return { vendor, center, warm: i % 2 === 0,
      orbitPoints: Array.from({ length: 97 }, (_, n) => orbit(center, n * Math.PI / 48)),
      apps: apps.map((app, j) => ({ app, position: orbit(center, (i % 2 ? 1.83 : -1.55) + j * 2 * Math.PI / apps.length) })),
    };
  });
}

const vertex = `
  varying vec3 surface;
  varying vec3 facing;
  void main() {
    surface = normalize(normal);
    facing = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;
const fragment = `
  uniform vec3 shade;
  uniform vec3 light;
  varying vec3 surface;
  varying vec3 facing;
  void main() {
    vec3 n = normalize(surface);
    float turbulence = sin(19.*n.x + 4.*sin(n.y*11.) + n.z*13.) * .045;
    float bands = sin(n.y*17. + 2.8*n.x + 1.3*sin(n.z*6.)) * .085;
    float sun = clamp(.38 + .58*dot(n, normalize(vec3(-.7, .85, 1.))) + bands + turbulence, 0., 1.);
    float rim = pow(1.-abs(normalize(facing).z), 3.) * .35;
    gl_FragColor = vec4(mix(shade, light, sun) + light*rim, 1.);
    #include <colorspace_fragment>
  }`;
function Body({ radius, dark, lit }: { radius: number; dark: string; lit: string }) {
  const uniforms = useMemo(() => ({ shade: { value: new Color(dark) }, light: { value: new Color(lit) } }), [dark, lit]);
  return <mesh><sphereGeometry args={[radius, 40, 28]} /><shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} /></mesh>;
}

type MapLabel = { id: string; position: Point; title: string; kind: "sun" | "planet" | "edge"; lower?: boolean };
type OverlayPins = RefObject<Map<string, HTMLSpanElement>>;

function ProjectLabels({ labels, pins }: { labels: MapLabel[]; pins: OverlayPins }) {
  const projected = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    for (const { id, position, kind } of labels) {
      const pin = pins.current.get(id);
      if (!pin) continue;
      projected.set(...position).project(camera);
      pin.style.transform = `translate(${(1 + projected.x) * size.width / 2}px,${(1 - projected.y) * size.height / 2}px)`;
      pin.style.visibility = "visible";
      if (kind === "planet") pin.dataset.planetId = id;
    }
  });
  return null;
}

function Stars() {
  const positions = useMemo(() => {
    const values = new Float32Array(170 * 3);
    let seed = 1327;
    function next() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (let i = 0; i < values.length; i += 3) {
      values[i] = (next() - .5) * 14;
      values[i + 1] = (next() - .5) * 9;
      values[i + 2] = -1 - next();
    }
    return values;
  }, []);
  return <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
    <pointsMaterial color="#b7d6d1" size={1.3} sizeAttenuation={false} transparent opacity={.42} /></points>;
}

function Connection({ source, target, active }: { source: Point; target: Point; active: boolean }) {
  const start = new Vector3(...source), end = new Vector3(...target);
  const direction = new Vector3().subVectors(end, start).normalize();
  start.addScaledVector(direction, .23);
  end.addScaledVector(direction, -.29);
  const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction);
  const color = active ? "#affada" : "#93b5b3";
  return <>
    <Line points={[start, end]} color={color} lineWidth={active ? 2.2 : 1.2} dashed={!active} dashSize={.09} gapSize={.06} />
    <mesh position={end} quaternion={rotation}><coneGeometry args={[.085, .23, 12]} /><meshBasicMaterial color={color} /></mesh>
  </>;
}

function Navigation({ focus, reduceMotion, systems }: { focus: Point | undefined; reduceMotion: boolean; systems: number }) {
  const { size, camera, invalidate } = useThree();
  const controls = useRef<OrbitController>(null);
  const desired = useMemo(() => new Vector3(...(focus ?? [0, 0, 0] as Point)).multiplyScalar(.16), [focus]);
  const zoom = Math.min(size.width / Math.max(10, systems * 4.7), size.height / 4.9);
  useLayoutEffect(() => {
    if (camera instanceof OrthographicCamera) {
      // Three.js requires updating the mutable camera before rebuilding its projection.
      // oxlint-disable-next-line react/immutability
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      invalidate();
    }
  }, [camera, zoom, invalidate]);
  useFrame((_, dt) => {
    const orbitControls = controls.current;
    if (!orbitControls) return;
    const delta = desired.clone().sub(orbitControls.target);
    if (delta.lengthSq() < .000001) return;
    delta.multiplyScalar(reduceMotion ? 1 : 1 - Math.exp(-Math.min(dt, .1) * 12));
    orbitControls.target.add(delta);
    camera.position.add(delta);
    orbitControls.update();
    invalidate();
  });
  return <OrbitControls ref={controls} enableDamping={false} enablePan={false}
    minZoom={zoom * .85} maxZoom={zoom * 1.25}
    minPolarAngle={1.22} maxPolarAngle={1.88} minAzimuthAngle={-.32} maxAzimuthAngle={.32} />;
}

function Contents({ portfolio, selectedAppId, path, onSelect, onLost, reduceMotion, systems, positions, labels, pins }:
  MapProps & { systems: ReturnType<typeof layout>; positions: Map<string, Point>; labels: MapLabel[]; pins: OverlayPins }) {
  const canvas = useThree(state => state.gl.domElement);
  useEffect(() => {
    canvas.addEventListener("webglcontextlost", onLost);
    return () => canvas.removeEventListener("webglcontextlost", onLost);
  }, [canvas, onLost]);
  return <>
    <Stars />
    {systems.map(({ vendor, center, warm, orbitPoints, apps }) => <group key={vendor.id}>
      <Line points={orbitPoints} color={warm ? "#9a8266" : "#5c9597"} lineWidth={1} transparent opacity={.7} />
      <group position={center}>
        <Body radius={.39} dark={warm ? "#ad5b22" : "#0a686f"} lit={warm ? "#ffe4a6" : "#97f5e5"} />
        <mesh position-z={-.4}><planeGeometry args={[1.9, 1.9]} /><shaderMaterial transparent depthWrite={false}
          uniforms={{ tint: { value: new Color(warm ? "#f5be76" : "#5bdfca") } }}
          vertexShader="varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
          fragmentShader="uniform vec3 tint; varying vec2 v; void main(){float a=max(0.,1.-length(v-.5)*2.); gl_FragColor=vec4(tint,a*a*.48);}" /></mesh>
      </group>
      {apps.map(({ app, position }) => <group position={position} key={app.id}>
        <group onClick={event => { if (event.delta > 5) return; event.stopPropagation(); onSelect(app.id); }}>
          <Body radius={.25} lit={warm ? "#d4dafa" : "#aff1ed"} dark={warm ? "#4c5482" : "#1d647c"} />
          <mesh><sphereGeometry args={[.33, 16, 12]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
        </group>
        {app.id === selectedAppId && <mesh><ringGeometry args={[.31, .345, 60]} /><meshBasicMaterial color="#b6f4dc" /></mesh>}
      </group>)}
    </group>)}
    {portfolio.dependencies.map(dep => {
      const start = positions.get(dep.consumerAppId), end = positions.get(dep.providerAppId);
      if (!start || !end) return null;
      return <Connection key={dep.id} source={start} target={end} active={path?.orderedNodeIds.includes(dep.id) ?? false} />;
    })}
    <Navigation focus={positions.get(selectedAppId)} reduceMotion={reduceMotion} systems={systems.length} />
    <ProjectLabels labels={labels} pins={pins} />
  </>;
}

export default function MapCanvas(props: MapProps) {
  const { portfolio, path } = props;
  const systems = useMemo(() => layout(portfolio), [portfolio]);
  const positions = useMemo(() => new Map(systems.flatMap(system =>
    system.apps.map(({ app, position }) => [app.id, position] as const))), [systems]);
  const pins = useRef(new Map<string, HTMLSpanElement>());
  const labels = useMemo(() => {
    const result: MapLabel[] = [];
    for (const { vendor, center, apps, warm } of systems) {
      result.push({ id: vendor.id, position: center, title: vendor.name, kind: "sun", lower: !warm });
      for (const { app, position } of apps) result.push({ id: app.id, position, title: app.name, kind: "planet" });
    }
    for (const dep of portfolio.dependencies) {
      const start = positions.get(dep.consumerAppId), end = positions.get(dep.providerAppId);
      if (start && end && path?.orderedNodeIds.includes(dep.id)) {
        const midpoint = new Vector3(...start).lerp(new Vector3(...end), .5).toArray() as Point;
        result.push({ id: dep.id, position: midpoint, title: "requires host access", kind: "edge" });
      }
    }
    return result;
  }, [path, portfolio, systems, positions]);
  return <><Canvas aria-hidden="true" orthographic camera={{ position: [0, 0, 12], near: .1, far: 50 }} frameloop="demand"
    dpr={[1, 1.5]} gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}>
    <Contents {...props} systems={systems} positions={positions} labels={labels} pins={pins} />
  </Canvas>
    <div className={styles.overlay} aria-hidden="true">
      {labels.map(label => <span className={styles.pin} key={label.id}
        ref={node => { if (node) pins.current.set(label.id, node); else pins.current.delete(label.id); }}>
        <span className={label.kind === "edge" ? styles.edgeLabel :
          [styles.label, label.kind === "sun" && styles.sunLabel, label.lower && styles.lowerLabel].filter(Boolean).join(" ")}>{label.title}</span>
      </span>)}
    </div>
  </>;
}
