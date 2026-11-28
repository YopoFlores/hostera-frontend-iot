import { SensorMetric } from './model/iot-device.entity';

/**
 * Command to send a reading on behalf of an IoT device, as the physical sensor would.
 * The device signs it with its secret key.
 */
export interface RecordReadingCommand {
  deviceId: number;
  deviceKey: string;
  metric: SensorMetric;
  value: number;
}
