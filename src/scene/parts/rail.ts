import { CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, TorusGeometry, Vector3 } from "three";

import { lerp } from "../ease";
import type { Studio, Volt } from "../studio";

/** The way from one dock to the next. It leads away from the visitor, so the next dock can already be seen. */
const STEP = new Vector3(-1.75, 0.62, -3.6);
const AHEAD = STEP.clone().normalize();

/** A rail of light with one dock for each entry. K27 stays in the picture, and the rail moves past it. */
export function createRail(studio: Studio, docks: number) {
  const metal = studio.withStudioLight(new MeshPhysicalMaterial({ color: 0x8c8d90, metalness: 1, roughness: 0.3 }));
  const length = STEP.length() * (docks + 0.7);
  const beam = new CylinderGeometry(0.045, 0.045, length, 20).rotateX(Math.PI / 2);
  const line = new CylinderGeometry(0.018, 0.018, length, 10).rotateX(Math.PI / 2);
  const hoop = new TorusGeometry(1.32, 0.07, 20, 96);
  const halo = new TorusGeometry(1.245, 0.014, 10, 96);
  const group = new Group();
  const track = new Group();
  group.add(track);
  track.lookAt(AHEAD);

  const rail = studio.volt();
  const middle = length / 2 - STEP.length() * 0.7;
  for (const [geometry, material, y] of [
    [beam, metal, -1.32],
    [line, rail.material, -1.22],
  ] as const) {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(0, y, middle);
    track.add(mesh);
  }
  const lights: Volt[] = [rail];
  for (let i = 0; i < docks; i++) {
    const light = studio.volt();
    const dock = new Group();
    dock.add(new Mesh(hoop, metal), new Mesh(halo, light.material));
    dock.position.z = i * STEP.length();
    track.add(dock);
    lights.push(light);
  }
  return {
    group,
    /** `at` is the dock where K27 is, or a place between two. `shown` goes from 0 to 1. */
    update(at: number, shown: number, home: Vector3, size: number) {
      group.visible = shown > 0.005;
      if (!group.visible) return;
      // Comes in from the depth, along itself.
      group.position.copy(home).addScaledVector(STEP, size * (lerp(2.4, 0, shown) - at));
      group.scale.setScalar(size);
      rail.uniforms.power.value = shown;
      for (let i = 0; i < docks; i++) lights[i + 1].uniforms.power.value = shown * Math.max(0, 1 - Math.abs(at - i) * 2.4);
    },
    /** Where the rail ends, seen from the dock where K27 is. */
    end: (at: number, home: Vector3, size: number) => home.clone().addScaledVector(STEP, size * (docks + 0.15 - at)),
    dispose() {
      for (const geometry of [beam, line, hoop, halo]) geometry.dispose();
      for (const { material } of lights) material.dispose();
      metal.dispose();
    },
  };
}
