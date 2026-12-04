/* Exposes the untouched legacy calculator to the isolated 2.0 prototype. */
(function () {
  if (typeof PHYSICS === 'undefined') {
    throw new Error('Legacy physics module was not loaded before its bridge.');
  }
  window.OrbitLegacyPhysics = {
    compute: function (design, options) {
      return PHYSICS.compute(design, options || {});
    }
  };
})();