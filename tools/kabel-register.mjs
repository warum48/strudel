// Preload with `node --import ./tools/kabel-register.mjs <script>`.
import { register } from 'node:module';
register('./kabel-hooks.mjs', import.meta.url);
