import {
  computed,
  effect,
  inject,
  Injectable,
  signal,
  untracked,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { InventoryItemAssembler } from '../../inventory/infrastructure/inventory-item.assembler';
import { InventoryApiService } from '../../inventory/infrastructure/inventory-api.service';
import { RoomsStore } from '../../rooms/application/rooms.store';
import { Incident } from '../domain/model/incident.entity';
import { IotDevice } from '../domain/model/iot-device.entity';
import { Notification } from '../domain/model/notification.entity';
import { RecordReadingCommand } from '../domain/record-reading.command';
import { IncidentAssembler } from '../infrastructure/incident.assembler';
import { IotDeviceAssembler } from '../infrastructure/iot-device.assembler';
import { MonitoringApiService } from '../infrastructure/monitoring-api.service';
import { NotificationAssembler } from '../infrastructure/notification.assembler';

/**
 * Application service store for the Monitoring bounded context. It keeps the devices, incidents,
 * and notifications of the current property in signals, sends simulated readings (sense), and
 * lets the staff acknowledge and resolve incidents (act). The analysis runs in the RESTful API.
 */
@Injectable({ providedIn: 'root' })
export class MonitoringStore {
  private readonly monitoringApi = inject(MonitoringApiService);
  private readonly inventoryApi = inject(InventoryApiService);
  private readonly roomsStore = inject(RoomsStore);

  /** IoT devices of the current property. */
  readonly devices = signal<IotDevice[]>([]);
  /** Incidents of the current property, the most recent first. */
  readonly incidents = signal<Incident[]>([]);
  /** Notifications of the current property, the most recent first. */
  readonly notifications = signal<Notification[]>([]);
  /** Names of the inventory items of the current property, by id. */
  readonly itemNames = signal<Record<number, string>>({});
  /** Errors encountered during API operations. */
  readonly errors = signal<unknown[]>([]);
  /** Whether the monitoring data of the current property has been loaded. */
  readonly loaded = signal(false);
  /** Identifier of the device whose simulated reading is being sent. */
  readonly sendingDeviceId = signal<number | null>(null);
  /** Identifier of the property being monitored, shared with the Rooms context. */
  readonly currentPropertyId = computed(() =>
    this.roomsStore.currentPropertyId(),
  );

  readonly activeIncidents = computed(() =>
    this.incidents().filter((incident) => incident.isActive),
  );
  readonly criticalIncidents = computed(() =>
    this.activeIncidents().filter((incident) => incident.isCritical),
  );
  readonly alertingDevices = computed(() =>
    this.devices().filter((device) => device.alerting),
  );
  readonly unreadNotifications = computed(() =>
    this.notifications().filter((notification) => !notification.isRead),
  );

  constructor() {
    // Monitoring follows the property selected in any context.
    effect(() => {
      this.currentPropertyId();
      untracked(() => {
        this.loaded.set(false);
        void this.fetchMonitoring();
      });
    });
  }

  /**
   * Loads the devices, incidents, notifications, and item names of the current property.
   * Responses for a property that is no longer selected are ignored.
   */
  async fetchMonitoring(): Promise<void> {
    const propertyId = this.currentPropertyId();
    if (!propertyId) return;
    try {
      const [devices, incidents, notifications, items] = await Promise.all([
        firstValueFrom(this.monitoringApi.getIotDevices(propertyId)),
        firstValueFrom(this.monitoringApi.getIncidents(propertyId)),
        firstValueFrom(this.monitoringApi.getNotifications(propertyId)),
        firstValueFrom(this.inventoryApi.getInventoryItems(propertyId)),
      ]);
      if (propertyId !== this.currentPropertyId()) return;
      this.devices.set(IotDeviceAssembler.toEntitiesFromResponse(devices));
      this.incidents.set(IncidentAssembler.toEntitiesFromResponse(incidents));
      this.notifications.set(
        NotificationAssembler.toEntitiesFromResponse(notifications),
      );
      const names: Record<number, string> = {};
      for (const item of InventoryItemAssembler.toEntitiesFromResponse(items))
        if (item.id !== null) names[item.id] = item.name;
      this.itemNames.set(names);
      this.errors.set([]);
      this.loaded.set(true);
    } catch (error) {
      if (propertyId === this.currentPropertyId())
        this.errors.update((errors) => [...errors, error]);
    }
  }

  /**
   * Sense: sends a reading as the physical device would, then reloads the monitoring data and
   * the rooms, because a critical incident can take a room out of sale.
   * @param command - Device, key, metric, and value.
   */
  async recordReading(command: RecordReadingCommand): Promise<void> {
    this.sendingDeviceId.set(command.deviceId);
    try {
      await firstValueFrom(this.monitoringApi.recordReading(command));
      await this.fetchMonitoring();
      void this.roomsStore.fetchRooms();
    } finally {
      this.sendingDeviceId.set(null);
    }
  }

  /** @param incident - Incident that the staff starts to handle. */
  async acknowledgeIncident(incident: Incident): Promise<void> {
    if (incident.id === null) return;
    await firstValueFrom(this.monitoringApi.acknowledgeIncident(incident.id));
    await this.fetchMonitoring();
  }

  /**
   * Resolves an incident; a room that it blocked goes back on sale.
   * @param incident - Incident that the staff solved.
   * @param note - How the problem was solved.
   */
  async resolveIncident(incident: Incident, note: string): Promise<void> {
    if (incident.id === null) return;
    await firstValueFrom(this.monitoringApi.resolveIncident(incident.id, note));
    await this.fetchMonitoring();
    void this.roomsStore.fetchRooms();
  }

  /** Marks every unread notification of the property as read. */
  async markAllNotificationsAsRead(): Promise<void> {
    await Promise.all(
      this.unreadNotifications()
        .filter((notification) => notification.id !== null)
        .map((notification) =>
          firstValueFrom(
            this.monitoringApi.markNotificationAsRead(notification.id!),
          ),
        ),
    );
    await this.fetchMonitoring();
  }

  /**
   * @param id - Device identifier.
   * @returns The device, if it belongs to the current property.
   */
  getDeviceById(id: number | null): IotDevice | undefined {
    return this.devices().find((device) => device.id === id);
  }
}
