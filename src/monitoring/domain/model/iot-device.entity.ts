/** Kinds of IoT device that Hostera supports. */
export type DeviceKind = 'room-climate' | 'water-leak' | 'smart-shelf';

/** Magnitudes that a device measures. */
export type SensorMetric = 'temperature' | 'humidity' | 'water-leak' | 'weight';

/** Attributes of an {@link IotDevice}, as exchanged with the API. */
export interface IotDeviceAttributes {
  id: number | null;
  propertyId: number | null;
  name: string;
  serialNumber: string;
  kind: DeviceKind;
  /** Room that a room-climate or water-leak device watches. */
  roomId: number | null;
  /** Inventory item that a smart shelf weighs. */
  inventoryItemId: number | null;
  /** Storage location where a smart shelf is installed. */
  storageLocationId: number | null;
  minTemperature: number | null;
  maxTemperature: number | null;
  maxHumidity: number | null;
  /** Grams of one unit of the item on a smart shelf. */
  unitWeightGrams: number | null;
  /** Grams of the empty shelf. */
  tareWeightGrams: number | null;
  /** Secret key with which the device signs its readings. */
  deviceKey: string;
  active: boolean;
  /** Whether the last readings are outside the safe range. */
  alerting: boolean;
  lastMetric: SensorMetric | null;
  lastValue: number | null;
  /** ISO date-time of the last reading. */
  lastReadingAt: string | null;
}

/**
 * IoT device entity within the Monitoring bounded context: a sensor that senses a room or a
 * shelf of supplies and sends its readings to the RESTful API.
 */
export class IotDevice implements IotDeviceAttributes {
  id: number | null;
  propertyId: number | null;
  name: string;
  serialNumber: string;
  kind: DeviceKind;
  roomId: number | null;
  inventoryItemId: number | null;
  storageLocationId: number | null;
  minTemperature: number | null;
  maxTemperature: number | null;
  maxHumidity: number | null;
  unitWeightGrams: number | null;
  tareWeightGrams: number | null;
  deviceKey: string;
  active: boolean;
  alerting: boolean;
  lastMetric: SensorMetric | null;
  lastValue: number | null;
  lastReadingAt: string | null;

  /** @param params - Entity attributes. */
  constructor({
    id = null,
    propertyId = null,
    name = '',
    serialNumber = '',
    kind = 'room-climate',
    roomId = null,
    inventoryItemId = null,
    storageLocationId = null,
    minTemperature = null,
    maxTemperature = null,
    maxHumidity = null,
    unitWeightGrams = null,
    tareWeightGrams = null,
    deviceKey = '',
    active = true,
    alerting = false,
    lastMetric = null,
    lastValue = null,
    lastReadingAt = null,
  }: Partial<IotDeviceAttributes> = {}) {
    this.id = id;
    this.propertyId = propertyId;
    this.name = name;
    this.serialNumber = serialNumber;
    this.kind = kind;
    this.roomId = roomId;
    this.inventoryItemId = inventoryItemId;
    this.storageLocationId = storageLocationId;
    this.minTemperature = minTemperature;
    this.maxTemperature = maxTemperature;
    this.maxHumidity = maxHumidity;
    this.unitWeightGrams = unitWeightGrams;
    this.tareWeightGrams = tareWeightGrams;
    this.deviceKey = deviceKey;
    this.active = active;
    this.alerting = alerting;
    this.lastMetric = lastMetric;
    this.lastValue = lastValue;
    this.lastReadingAt = lastReadingAt;
  }

  /** Whether the device watches a room (and not a shelf). */
  get watchesARoom(): boolean {
    return this.kind !== 'smart-shelf';
  }

  /**
   * Weight that a smart shelf measures when it holds the given quantity of its item.
   * @param units - Units on the shelf.
   */
  weightFor(units: number): number {
    return (this.tareWeightGrams ?? 0) + units * (this.unitWeightGrams ?? 0);
  }

  /** Units of the item on a smart shelf after its last weighing. */
  get unitsOnShelf(): number | null {
    if (this.kind !== 'smart-shelf' || this.lastValue === null) return null;
    const net = this.lastValue - (this.tareWeightGrams ?? 0);
    const unit = this.unitWeightGrams ?? 0;
    return unit > 0 ? Math.max(0, Math.floor(net / unit)) : null;
  }
}
