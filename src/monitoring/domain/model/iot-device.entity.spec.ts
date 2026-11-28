import { Incident } from './incident.entity';
import { IotDevice } from './iot-device.entity';

describe('IotDevice', () => {
  const shelf = new IotDevice({
    id: 4,
    kind: 'smart-shelf',
    inventoryItemId: 1,
    storageLocationId: 1,
    unitWeightGrams: 600,
    tareWeightGrams: 1500,
    lastMetric: 'weight',
    lastValue: 2700,
  });

  it('turns units into the weight that a smart shelf measures', () => {
    expect(shelf.weightFor(8)).toBe(6300);
    expect(shelf.weightFor(0)).toBe(1500);
  });

  it('reads the units on a smart shelf from its last weight', () => {
    expect(shelf.unitsOnShelf).toBe(2);
    expect(shelf.watchesARoom).toBeFalse();
  });

  it('has no units for a room device', () => {
    const climate = new IotDevice({ kind: 'room-climate', roomId: 7, lastMetric: 'temperature', lastValue: 22 });
    expect(climate.unitsOnShelf).toBeNull();
    expect(climate.watchesARoom).toBeTrue();
  });
});

describe('Incident', () => {
  it('is active until it is resolved', () => {
    expect(new Incident({ status: 'acknowledged', severity: 'critical' }).isActive).toBeTrue();
    expect(new Incident({ status: 'resolved' }).isActive).toBeFalse();
    expect(new Incident({ severity: 'critical' }).isCritical).toBeTrue();
  });
});
