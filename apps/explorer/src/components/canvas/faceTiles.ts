import { avatarBase } from "virtual:avatars";

/** How many faces stay loaded and drawn; the least recently seen are let go beyond this. */
const FACES_KEPT = 300;
const TILE_LIMIT = 256;
/** The avatars' own drawing size, from their viewBox. */
const AVATAR_SIZE = 280;

export const tileResolution = (need: number) => Math.min(TILE_LIMIT, Math.max(32, 2 ** Math.ceil(Math.log2(need))));

/** A person's face for the canvas: the avatar once it arrives, and a round tile of it drawn on their colour. */
interface Face {
  image: HTMLImageElement | null;
  tile: HTMLCanvasElement | null;
  size: number;
}

/**
 * Faces stay loaded for the whole visit, shared by every return to the overview, most recently seen last. Beyond
 * FACES_KEPT the least recently seen are let go.
 */
const faceCache = new Map<string, Face>();
const listeners = new Set<() => void>();

function loadFace(id: string, face: Face) {
  fetch(`${avatarBase}${id}.svg`)
    .then((response) => (response.ok ? response.text() : Promise.reject(new Error(response.statusText))))
    .then((svg) => {
      // The file has a viewBox but no size, and some browsers will not draw an image without one on a canvas.
      const sized = svg.replace(/<svg\b([^>]*)>/, (tag, rest: string) =>
        /\swidth=/.test(rest) ? tag : `<svg width="${AVATAR_SIZE}" height="${AVATAR_SIZE}"${rest}>`,
      );
      const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        face.image = image;
        for (const wake of listeners) wake();
      };
      image.onerror = () => URL.revokeObjectURL(url);
      image.src = url;
    })
    // A face that does not arrive stays a circle in the person's colour.
    .catch(() => {});
}

/** Keep pending requests and repaint notifications scoped to the mounted scene.
 * A returning visitor can reuse finished tiles as well as work still in flight. */
export function createFaceTiles(wake: () => void) {
  listeners.add(wake);
  const requested: [id: string, face: Face][] = [];

  /** The face's tile at the requested size or larger, once its avatar has arrived. */
  function tileFor(id: string, tint: string, size: number) {
    let face = faceCache.get(id);
    if (!face) {
      face = { image: null, tile: null, size: 0 };
      requested.push([id, face]);
    }
    faceCache.delete(id);
    faceCache.set(id, face);
    if (faceCache.size > FACES_KEPT) faceCache.delete(faceCache.keys().next().value!);
    if (!face.image) return null;
    if (!face.tile || face.size < size) {
      const tile = document.createElement("canvas");
      tile.width = tile.height = size;
      const draw = tile.getContext("2d");
      if (!draw) return null;
      draw.beginPath();
      draw.arc(size / 2, size / 2, size / 2, 0, 2 * Math.PI);
      draw.clip();
      draw.fillStyle = tint;
      draw.fillRect(0, 0, size, size);
      draw.drawImage(face.image, 0, 0, size, size);
      face.tile = tile;
      face.size = size;
    }
    return face.tile;
  }

  function requestFaces() {
    // Paint and update recency back to front, then fetch from the centre
    // out. Those portraits stay in view longest as the lens closes in.
    while (requested.length) loadFace(...requested.pop()!);
  }

  return {
    tileFor,
    requestFaces,
    dispose() {
      listeners.delete(wake);
    },
  };
}
