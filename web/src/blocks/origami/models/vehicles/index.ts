// Models of the 'vehicles' category (package P7).
import type { ModelDef } from '../../../../engine/fold/types';
import { airship } from './airship';
import { bus } from './bus';
import { canoe } from './canoe';
import { jet } from './jet';
import { raceCar } from './race-car';
import { rocket } from './rocket';
import { sailboat } from './sailboat';
import { sled } from './sled';
import { submarine } from './submarine';
import { truck } from './truck';

export const vehiclesModels: ModelDef[] = [airship, bus, canoe, jet, raceCar, rocket, sailboat, sled, submarine, truck];
