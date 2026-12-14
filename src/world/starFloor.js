import * as THREE from 'three';
import { canvasTexture, clay, mulberry32 } from '../util.js';
import { HUB, DOCK, BRIDGE, TIP, outline } from './starDisc.js';
import { inset, sectorPts } from './sundial.js';
import { surface } from './textures.js';

const turn = Math.PI * 2;
const border = .46;
const hubRadius = 8, padRim = .7;
const brass = '#daa252', champagne = '#ffe1a0', bronze = '#956138', enamel = '#243558';
const polar = (center, radius, angle) => [center.x + radius * Math.cos(angle), center.z + radius * Math.sin(angle)];
const circle = (center, radius, count) => Array.from({ length: count }, (_, index) => polar(center, radius, turn * index / count));
const vectors = points => points.map(([east, south]) => new THREE.Vector2(east, south));

function contactMap(pads, cover) {
  const map = canvasTexture(1024, 1024, context => {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, 1024, 1024);
    context.translate(512, 512);
    context.scale(512 / TIP, 512 / TIP);
    function shade(center, radius, spread, opacity) {
      const { x: east, z: south } = center;
      const outer = radius + spread;
      const gradient = context.createRadialGradient(east, south, 0, east, south, outer);
      gradient.addColorStop(0, 'rgba(0,0,0,0)');
      gradient.addColorStop(Math.max(0, radius - spread) / outer, 'rgba(0,0,0,0)');
      gradient.addColorStop(radius / outer, `rgba(0,0,0,${opacity})`);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = gradient;
      context.fillRect(east - outer, south - outer, 2 * outer, 2 * outer);
    }
    const center = { x: 0, z: 0 };
    shade(center, 1.22, 1.16, .95);
    shade(center, hubRadius - .4, 1.46, .7);
    for (const pad of pads) shade(pad, pad.radius + padRim / 2, 1.2, .72);
    for (const pillar of cover) shade(pillar, 1.22, 1.14, .96);
    context.beginPath();
    outline.forEach(([east, south], index) => index ? context.lineTo(east, south) : context.moveTo(east, south));
    context.closePath();
    context.strokeStyle = 'rgba(0,0,0,.14)';
    for (let width = 1; width <= 3.6; width += .32) {
      context.lineWidth = width;
      context.stroke();
    }
  });
  map.colorSpace = THREE.NoColorSpace;
  map.channel = 1;
  return map;
}

function batch() {
  const positions = [], colors = [], coords = [];
  const random = mulberry32(5658);
  const tint = new THREE.Color();
  const texture = new THREE.Matrix3();
  const sample = new THREE.Vector2();
  function vertex([east, south], height, shade) {
    positions.push(east, height, south);
    colors.push(tint.r * shade, tint.g * shade, tint.b * shade);
    sample.set(east, -south).applyMatrix3(texture);
    coords.push(sample.x, sample.y);
  }
  function lip(outer, inner, low, high, outside, inside) {
    for (let index = 0; index < outer.length; index++) {
      const next = (index + 1) % outer.length;
      vertex(outer[index], low, outside); vertex(inner[index], high, inside); vertex(inner[next], high, inside);
      vertex(outer[index], low, outside); vertex(inner[next], high, inside); vertex(outer[next], low, outside);
    }
  }
  function plate(points, color, height, bevel, foot = -.072) {
    if (THREE.ShapeUtils.isClockWise(vectors(points))) points = points.slice().reverse();
    tint.set(color);
    const scale = 1 / (4.7 + random() * 1.9);
    texture.setUvTransform(random(), random(), scale, scale, random() * turn, 0, 0);
    const cap = inset(points, bevel);
    lip(points, cap, foot, height, .4, 1.24);
    for (const face of THREE.ShapeUtils.triangulateShape(vectors(cap), [])) {
      for (const index of face.reverse()) vertex(cap[index], height, 1);
    }
  }
  function band(path, width, color, height, bevel = .035, foot = -.064) {
    tint.set(color);
    const outer = inset(path, bevel), inner = inset(path, width - bevel);
    lip(path, outer, foot, height, .46, 1.22);
    lip(outer, inner, height, height, 1.07, .96);
    lip(inner, inset(path, width), height, foot, 1.12, .42);
  }
  function build(name, material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(coords, 2));
    if (material.aoMap) {
      const world = [];
      for (let index = 0; index < positions.length; index += 3) {
        world.push(.5 + positions[index] / (2 * TIP), .5 - positions[index + 2] / (2 * TIP));
      }
      geometry.setAttribute('uv1', new THREE.Float32BufferAttribute(world, 2));
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    return mesh;
  }
  return { plate, band, build };
}

export function starFloor(pads, cover) {
  const floor = new THREE.Group(), stone = batch(), metal = batch();
  const random = mulberry32(8021);
  const edge = inset(outline, border);
  const middle = { x: 0, z: 0 };
  const joint = (HUB + DOCK) / 2;
  const color = new THREE.Color();
  function slab(points, base) {
    color.set(base).offsetHSL((random() - .5) * .015, 0, (random() - .5) * .028);
    stone.plate(inset(points, .011), color, -.006 * random(), .057, -.058);
  }
  function apron(center, perimeter, radius) {
    for (let index = 0; index < perimeter.length; index++) {
      const start = perimeter[index], end = perimeter[(index + 1) % perimeter.length];
      const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
      const count = Math.ceil(length / 3.55);
      const point = step => start.map((value, axis) => value + (end[axis] - value) * step / count);
      const angle = ([east, south]) => Math.atan2(south - center.z, east - center.x);
      for (let step = 0; step < count; step++) {
        const first = point(step), last = point(step + 1);
        const from = angle(first), span = (angle(last) - from + turn) % turn;
        const segments = Math.ceil(span * radius / .45);
        const points = [first, last];
        for (let arc = segments; arc >= 0; arc--) points.push(polar(center, radius, from + span * arc / segments));
        slab(points, '#415981');
      }
    }
  }
  function paving(center, inner, outer, count, shift, base) {
    for (let index = 0; index < count; index++) {
      const angle = (index + shift) * turn / count;
      slab(sectorPts(inner, outer, angle, angle + turn / count, center.x, center.z, .48, 0), base);
    }
  }
  function rosette(center, radius, hub) {
    const segments = hub ? 128 : 72;
    const scale = hub ? .92 : padRim;
    const face = radius - scale;
    const band = (distance, width, tint, height, bevel) => metal.band(circle(center, distance, segments), width, tint, height, bevel);
    band(radius, .17, brass, .024, .047);
    stone.band(circle(center, radius - .18, segments), scale - .32, enamel, -.012);
    band(face + .13, .12, champagne, .014, .036);
    const count = hub ? 64 : 32;
    for (let index = 0; index < count; index++) {
      const angle = index * turn / count;
      const major = index % 4 === 0;
      const length = (scale - .32) * (major ? .8 : .4);
      const width = (major ? .074 : .032) / radius;
      const tip = radius - .23;
      metal.plate([polar(center, tip, angle - width), polar(center, tip, angle + width),
        polar(center, tip - length, angle + width), polar(center, tip - length, angle - width)], major ? champagne : brass, .014, .016, -.014);
    }
    const boss = hub ? 1.56 : .52;
    if (hub) {
      paving(center, boss, 4.3, 8, .5, '#3b527e');
      paving(center, 4.3, face, 16, .5, '#3d567e');
    } else paving(center, boss, face, 8, .5, '#405c87');
    for (let ray = 0; ray < 8; ray++) {
      const angle = turn * ray / 8, short = ray % 2;
      const tip = polar(center, face * (short ? .57 : .94), angle);
      const root = polar(center, boss * .8, angle);
      const breadth = hub ? 2.23 : .88, spread = short ? .2 : .32;
      const left = polar(center, breadth, angle - spread), right = polar(center, breadth, angle + spread);
      metal.plate([root, left, tip, right], bronze, .009, .032, -.015);
      metal.plate([root, left, tip], short ? '#91afc4' : '#ffdb8a', .024, .022, .009);
      metal.plate([root, tip, right], short ? '#577ca4' : '#b97638', .024, .022, .009);
    }
    band(boss, .16, brass, .032, .045);
    stone.plate(circle(center, boss - .16, 40), enamel, .016, .04);
    if (!hub) metal.plate(circle(center, .22, 8), champagne, .032, .06, .016);
  }
  function bridge(pad, direction) {
    const along = (distance, side) => [distance * Math.cos(direction) - side * Math.sin(direction), distance * Math.sin(direction) + side * Math.cos(direction)];
    const across = BRIDGE - border, lane = across - .64;
    const from = HUB - border, to = DOCK + border;
    const panel = (start, end, near, far) => [along(start, near), along(end, near), along(end, far), along(start, far)];
    const length = (to - from) / 5;
    for (let index = 0; index < 5; index++) {
      const start = from + index * length;
      slab(panel(start, start + length, -lane, lane), '#4b678b');
    }
    for (const sign of [-1, 1]) {
      stone.plate(panel(from, to, lane * sign, across * sign), enamel, -.012, .043);
      metal.plate(panel(from, to, (lane + .06) * sign, (lane + .19) * sign), brass, .018, .033);
      const axis = (across - .22) * sign;
      for (let index = 0; index < 5; index++) {
        const [east, south] = along(from + (index + .5) * length, axis);
        metal.plate(circle({ x: east, z: south }, .104, 8), brass, .026, .031, -.014);
      }
    }
    const distance = Math.hypot(pad.x, pad.z);
    const perimeter = edge.filter(([east, south]) => (east * pad.x + south * pad.z) / distance > joint);
    apron(pad, perimeter, pad.radius + padRim);
    rosette(pad, pad.radius + padRim, false);
  }
  metal.band(outline, .24, brass, .028, .064, -.125);
  stone.band(inset(outline, .245), border - .255, enamel, .006);
  apron(middle, edge.filter(([east, south]) => Math.max(Math.abs(east), Math.abs(south)) < joint), hubRadius);
  rosette(middle, hubRadius, true);
  for (const pad of pads) bridge(pad, Math.atan2(pad.z, pad.x));
  for (const pillar of cover) {
    stone.plate(circle(pillar, 1.42, 32), enamel, .009, .09);
    metal.band(circle(pillar, 1.25, 32), .12, brass, .028, .035, .008);
  }
  const lapis = surface('lapis', .4);
  floor.name = 'star-floor';
  floor.add(stone.build('star-paving', clay('#ffffff', { vertexColors: true, roughness: .75, ...lapis, aoMap: contactMap(pads, cover) })));
  floor.add(metal.build('star-inlay', clay('#ffffff', { vertexColors: true, roughness: .41, metalness: .38 })));
  return floor;
}
