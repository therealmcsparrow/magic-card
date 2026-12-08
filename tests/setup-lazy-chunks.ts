// The stubs register first (src/index), then every chunk installs its views and elements.
import '../src/modules/index';
import { __loadAllLazyChunksForTests } from '../src/utils/lazy-chunks';
import { TIMING, __manifestForTests } from '../src/utils/lazy-chunk';

// the manifest check is on in the build; a test has no manifest file next to the entry, so it is off unless a test installs a fake
__manifestForTests();

// lazy-module 1.4.0: a failed load is retried once silently after 2 s and again in the background; tests that fail a chunk
// want the verdict at once (the silent retry without the wait) and no timers left behind. tests/lazy-chunk-14.test.ts sets the contract numbers itself.
TIMING.silent = 0;
TIMING.background = [];

await __loadAllLazyChunksForTests();

// The editor entry defines the kit elements (mc-ui-window) in the browser; the picker tests import the pickers directly.
import { defineUiKit } from '../src/ui-kit';
defineUiKit();

// layer editor panels (contract layer-editor 1.0.0): a lazy chunk of the editor; tests that mount them need it defined
import { loadLayerEditor } from '../src/editor/layers/layer-editor-loader';

await loadLayerEditor();

// share-kit (contract share-kit 1.0.0): the transfer panel offers import and export only once it is loaded
import { loadShareKit } from '../src/transfer/share-kit-loader';

await loadShareKit();
