import type { PartsModule } from '../../contracts/parts';
import { button } from './button';
import { gauge } from './gauge';
import { slider } from './slider';
import { bar } from './bar';
import { graphs } from './graphs';
import { clock } from './clock';
import { weather } from './weather';
import { forecast } from './forecast';
import { separator } from './separator';
import { light } from './light';
import type { ModuleParts } from './shared';

export const MODULE_PARTS: Record<PartsModule, ModuleParts> = { button, gauge, slider, bar, graphs, clock, weather, forecast, separator, light };
