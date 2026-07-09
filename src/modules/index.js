module.exports = [
  require('./readonly/deviceApi.module'),
  require('./readonly/components.module'),
  require('./readonly/wifi.module'),
  require('./readonly/firmware.module'),
  require('./readonly/powerMeter.module'),
  require('./readonly/health.module'),
  require('./readonly/mqttCloud.module'),
  require('./active/relayTest.module'),
  require('./active/inputTest.module'),
  require('./active/powerMeterTest.module'),
  require('./active/lightTest.module')
];
