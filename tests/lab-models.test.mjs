import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { laboratoryModel } from '../src/lab-models.mjs';
import { flat } from './flat.mjs';

const css = flat('lab-models.css');
const models = {
  quantum: ['oblique', 'zero', 'plus', 'one'],
  geostat: ['samples', 'surface'],
  systems: ['hit', 'miss'],
};
const unit = t => Number(t.toFixed(1));
const group = (html, id) => html.match(new RegExp('<g class="[^"]*state-' + id + '[^"]*">([^]*?)</g>'))[1];
const markers = html =>
  [...html.matchAll(/class="lab-sample" cx="([^"]+)" cy="([^"]+)"/g)].map(m => m[1] + ',' + m[2]).sort();
const vector = html => [...html.matchAll(/class="lab-vector" d="M([^L]+)L([^M]+)M/g)].map(([, a, b]) => [a, b]);

test('each native laboratory option exposes precisely its own translated description, even without scripts', () => {
  for (const [id, states] of Object.entries(models)) {
    const localised = [false, true].map(en => laboratoryModel(id, en));
    for (const html of localised) {
      assert.deepEqual(
        [...html.matchAll(/<option value="([^"]+)"/g)].map(m => m[1]),
        states,
      );
      assert.match(html, new RegExp('<label for="' + id + '-model-choice">'));
      for (const state of states) {
        assert.ok(css.includes(':has(option[value="' + state + '"]:checked) .state-' + state));
        assert.equal(
          (html.match(new RegExp('<span class="lab-model-state state-' + state + '">', 'g')) || []).length,
          1,
        );
      }
    }
    assert.notEqual(localised[0].match(/<desc.*?>(.*?)<\/desc>/)[1], localised[1].match(/<desc.*?>(.*?)<\/desc>/)[1]);
  }
});

test('Bloch controls choose distinct unit-state vectors, with the poles and equatorial |+⟩ in their projected positions', () => {
  const html = laboratoryModel('quantum', true);
  const endpoints = models.quantum.map(state => {
    const result = vector(group(html, state));
    assert.equal(result.length, 1);
    assert.equal(result[0][0], '200,121');
    return result[0][1];
  });
  assert.equal(new Set(endpoints).size, 4);
  assert.equal(endpoints[1], '200,' + unit(121 - 93 * Math.cos(0.22)));
  assert.equal(endpoints[3], '200,' + unit(121 + 93 * Math.cos(0.22)));
  assert.equal(
    endpoints[2],
    [unit(200 + 93 * Math.sin(0.62)), unit(121 + 93 * Math.cos(0.62) * Math.sin(0.22))].join(','),
  );
});

test('terrain control adds a surface whose grid vertices interpolate the displayed sample elevations', () => {
  const html = laboratoryModel('geostat', true);
  const pins = markers(group(html, 'samples')),
    surface = group(html, 'surface');
  assert.equal(new Set(pins).size, 12);
  assert.deepEqual(markers(surface), pins);
  const vertices = new Set([...surface.matchAll(/[ML](-?[\d.]+,-?[\d.]+)/g)].map(m => m[1]));
  assert.ok(vertices.size > 12 * 12);
  for (const sample of pins) assert.ok(vertices.has(sample), 'Grid must pass through ' + sample);
});

test('RAM extends both the request and its return path only in the cache miss state', () => {
  const html = laboratoryModel('systems', true);
  const base = vector(html.match(/<g class="lab-bus">([^]*?)<\/g>/)[1]);
  const extension = vector(group(html, 'miss'));
  assert.equal(base.length, 2);
  assert.equal(extension.length, 2);
  assert.equal(base[0][1], extension[0][0]);
  assert.equal(extension[1][1], base[1][0]);
  const cpu = base[0][0].split(',').map(Number),
    ram = extension[0][1].split(',').map(Number);
  assert.ok(ram[0] > cpu[0]);
  assert.equal(base[1][1].split(',')[0], String(cpu[0]));
  assert.equal(extension[1][0].split(',')[0], String(ram[0]));
});

test('course and laboratory controls keep distinct associations in the single-file preview', () => {
  const course = laboratoryModel('geostat', false, 'course-geostat');
  const hub = laboratoryModel('geostat', false);
  const ids = html => [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set([...ids(course), ...ids(hub)]).size, ids(course).length + ids(hub).length);
  assert.match(course, /for="course-geostat-model-choice"/);
  assert.match(course, /data-lab-model="geostat"/);
});
