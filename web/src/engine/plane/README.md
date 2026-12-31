# Models on the coordinate plane

English · [Русский](README.ru.md)

This engine builds living models on the scene kind `plane` of the living-model engine (`engine/scene`). The mathematics course (csmath) uses it for vectors, matrices, graphs, level lines, gradients, point clouds and simple surfaces in space. A model is a set of knobs, a function that turns their values into what the plane draws and which points can be dragged, a set of named values (a determinant, the length of a gradient) and, if the lesson wants it, a list of tasks written as conditions on the model's own state.

## Files

| File | What it holds |
|---|---|
| `../scene/plane.ts` | The scene kinds `plane` and `plane-pt`: grid, axes, numbers, a grid deformed by a matrix, items (points, vectors, segments, lines, polygons, regions under graphs, graphs of functions with breaks at poles, parametric and implicit curves, level lines, vector fields, bars, point clouds, labels) and, in space, surfaces, point clouds, vectors and planes |
| `../scene/plane-math.ts` | Mapping between the plane and pixels, adaptive sampling of graphs, marching squares, projection and the painter's order of faces |
| `model.ts` | `PlaneModel`, the scene and explainer built from it, tasks, facts, `mountPlane` |
| `plane.css` | Styles of the summary and the task list |

## Dragging and the keyboard

A point dragged by the mouse lands on a grid node, and the drop sets both of its coordinates with one control `knob:ax=2;ay=1`. A focused point moves to the neighbouring node with the arrow keys, and every point also has range knobs. A surface in space turns by dragging the plane itself, in steps of the angle lattice.

## Tasks and facts

A task is a check in the course's predicate language over the facts, such as `plane.values.det = 0`. The model reports `plane.{model, frame, params, points, values, tasks, passed}` in `dt.facts/v1` after every change; the list under the plane marks the tasks that hold, and the section completes when all of them hold.

## Limits

A surface has at most 60 × 60 cells, a cloud at most 2,000 points, a vector field at most 400 arrows. Surfaces are drawn as SVG faces sorted far to near rather than on a canvas; at 40 × 40 cells a redraw takes a few milliseconds.

## Showcase

The hidden lesson `plane-demo.tour` holds four models (the determinant as an area, level lines and the gradient, a pole of a function, a surface in space); `tests/plane-engine.test.ts` and `e2e/plane-proof-demos.spec.ts` check them.
