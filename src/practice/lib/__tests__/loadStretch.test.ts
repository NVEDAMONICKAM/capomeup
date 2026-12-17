import { STRETCH_VERSION } from '../loadStretch';

test('STRETCH_VERSION matches the installed signalsmith-stretch', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { version } = require('../../../../node_modules/signalsmith-stretch/package.json');
  expect(STRETCH_VERSION).toBe(version);
});
