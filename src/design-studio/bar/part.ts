import { basicPart } from '../common/basic-part';
import { t } from '../i18n';

export const { create, styles } = basicPart('bar', () => t('design-studio.bar.name'), { entity: 'sensor.magic_design_bar', state: { state: '62', attributes: { unit_of_measurement: '%' } } });
