import { basicPart } from '../common/basic-part';
import { t } from '../i18n';

export const { create, styles } = basicPart('forecast', () => t('design-studio.forecast.name'), { entity: 'weather.magic_design', state: { state: 'sunny', attributes: { temperature: 21, temperature_unit: '°C' } } });
