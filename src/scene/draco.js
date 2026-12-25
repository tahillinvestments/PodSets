import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

let _sharedDraco = null;
let _sharedPath = '';

export function getSharedDracoLoader(decoderPath = './draco/') {
  if (!_sharedDraco) {
    _sharedDraco = new DRACOLoader();
    _sharedDraco.setDecoderPath(decoderPath);
    _sharedPath = decoderPath;
  } else if (decoderPath && decoderPath !== _sharedPath) {
    _sharedDraco.setDecoderPath(decoderPath);
    _sharedPath = decoderPath;
  }
  return _sharedDraco;
}
