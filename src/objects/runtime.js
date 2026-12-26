// Browser side of the theme objects: the catalogue and the generators, for the viewer and the benches.
window.MDCObjectMeshes = { catalog: objectCatalog, make: makeObject };
window.dispatchEvent(new Event('mdc:object-meshes'));
