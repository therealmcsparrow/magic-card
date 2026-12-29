import { basicPart } from '../common/basic-part';
import { t } from '../i18n';

export const { create, styles } = basicPart('graphs', () => t('design-studio.graphs.name'), { entity: 'sensor.magic_design_graph', state: { state: '21', attributes: { unit_of_measurement: '°C' } } });
