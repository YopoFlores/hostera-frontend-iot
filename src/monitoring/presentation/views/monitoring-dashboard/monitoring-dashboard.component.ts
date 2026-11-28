import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RoomsStore } from '../../../../rooms/application/rooms.store';
import { LayoutBodyDirective } from '../../../../shared/presentation/components/context-layout/layout-body.directive';
import {
  StatusTagComponent,
  TagSeverity,
} from '../../../../shared/presentation/components/status-tag/status-tag.component';
import { I18nService } from '../../../../shared/presentation/i18n.service';
import { ToastService } from '../../../../shared/presentation/services/toast.service';
import { MonitoringStore } from '../../../application/monitoring.store';
import { Incident } from '../../../domain/model/incident.entity';
import {
  DeviceKind,
  IotDevice,
  SensorMetric,
} from '../../../domain/model/iot-device.entity';
import { Notification } from '../../../domain/model/notification.entity';
import { MonitoringLayoutComponent } from '../../components/monitoring-layout/monitoring-layout.component';

/** A reading that the simulator can send for a kind of device. */
interface ReadingPreset {
  key: string;
  metric: SensorMetric;
  value: number;
  icon: string;
}

/** Seconds between automatic refreshes, as a monitoring screen would. */
const refreshSeconds = 10;

/**
 * Smart monitoring dashboard: the devices of the property with their last reading and a
 * simulator that sends readings as the physical sensors would (sense), the incidents that the
 * API opened after analyzing them, with the actions of the staff (act), and the notifications
 * of each team.
 */
@Component({
  selector: 'app-monitoring-dashboard',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    LayoutBodyDirective,
    MonitoringLayoutComponent,
    StatusTagComponent,
  ],
  templateUrl: './monitoring-dashboard.component.html',
})
export class MonitoringDashboardComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly store = inject(MonitoringStore);
  private readonly roomsStore = inject(RoomsStore);
  private readonly toast = inject(ToastService);

  /** Readings that the simulator offers for each kind of room device. */
  protected readonly presets: Record<DeviceKind, ReadingPreset[]> = {
    'room-climate': [
      { key: 'normal', metric: 'temperature', value: 22, icon: 'check_circle' },
      { key: 'hot', metric: 'temperature', value: 29, icon: 'device_thermostat' },
      { key: 'very-hot', metric: 'temperature', value: 33, icon: 'local_fire_department' },
      { key: 'humid', metric: 'humidity', value: 85, icon: 'humidity_high' },
      { key: 'dry-air', metric: 'humidity', value: 50, icon: 'humidity_mid' },
    ],
    'water-leak': [
      { key: 'dry', metric: 'water-leak', value: 0, icon: 'check_circle' },
      { key: 'wet', metric: 'water-leak', value: 1, icon: 'water_drop' },
    ],
    'smart-shelf': [],
  };

  /** Icon of each kind of device. */
  protected readonly kindIcons: Record<DeviceKind, string> = {
    'room-climate': 'thermostat',
    'water-leak': 'water_drop',
    'smart-shelf': 'shelves',
  };

  /** Units that the simulator puts on each smart shelf, by device id. */
  private readonly shelfUnits = signal<Record<number, number>>({});
  /** Whether the incidents table also shows the resolved ones. */
  protected readonly showResolved = signal(false);

  protected readonly visibleIncidents = computed(() =>
    this.showResolved()
      ? this.store.incidents()
      : this.store.activeIncidents(),
  );

  constructor() {
    const timer = setInterval(
      () => void this.store.fetchMonitoring(),
      refreshSeconds * 1000,
    );
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  /** @returns The room or item that the device watches. */
  protected target(device: IotDevice): string {
    if (device.watchesARoom)
      return this.i18n.t('monitoring.monitoring-terms.room', {
        number: this.roomNumber(device.roomId),
      });
    return this.itemName(device.inventoryItemId);
  }

  /** @returns The last reading of the device in words, or a dash. */
  protected lastReading(device: IotDevice): string {
    if (device.lastValue === null || device.lastMetric === null) return '—';
    switch (device.lastMetric) {
      case 'temperature':
        return `${this.decimal(device.lastValue)} °C`;
      case 'humidity':
        return `${this.decimal(device.lastValue)} %`;
      case 'water-leak':
        return this.i18n.t(
          `monitoring.monitoring-terms.leak-states.${device.lastValue ? 'wet' : 'dry'}`,
        );
      case 'weight':
        return this.i18n.t('monitoring.monitoring-terms.shelf-reading', {
          units: device.unitsOnShelf ?? 0,
          grams: this.decimal(device.lastValue),
        });
    }
  }

  /** @returns The comfort range or calibration of the device in words. */
  protected settings(device: IotDevice): string {
    switch (device.kind) {
      case 'room-climate':
        return this.i18n.t('monitoring.monitoring-terms.comfort-range', {
          min: device.minTemperature ?? '',
          max: device.maxTemperature ?? '',
          humidity: device.maxHumidity ?? '',
        });
      case 'water-leak':
        return this.i18n.t('monitoring.monitoring-terms.leak-rule');
      case 'smart-shelf':
        return this.i18n.t('monitoring.monitoring-terms.calibration', {
          unit: device.unitWeightGrams ?? '',
          tare: device.tareWeightGrams ?? '',
        });
    }
  }

  protected deviceState(device: IotDevice): { label: string; severity: TagSeverity } {
    if (!device.active)
      return { label: this.i18n.t('monitoring.monitoring-terms.device-states.inactive'), severity: 'secondary' };
    if (device.alerting)
      return { label: this.i18n.t('monitoring.monitoring-terms.device-states.alerting'), severity: 'danger' };
    return { label: this.i18n.t('monitoring.monitoring-terms.device-states.normal'), severity: 'success' };
  }

  /** @returns The units shown in the simulator of a smart shelf. */
  protected unitsFor(device: IotDevice): number {
    return this.shelfUnits()[device.id ?? 0] ?? device.unitsOnShelf ?? 0;
  }

  protected setUnits(device: IotDevice, units: number): void {
    if (device.id === null || !Number.isFinite(units)) return;
    const value = Math.max(0, Math.floor(units));
    this.shelfUnits.update((current) => ({ ...current, [device.id!]: value }));
  }

  /** Sense: sends a preset reading of a room device. */
  protected send(device: IotDevice, preset: ReadingPreset): void {
    void this.record(device, preset.metric, preset.value);
  }

  /** Sense: a smart shelf weighs the units that the simulator put on it. */
  protected weigh(device: IotDevice): void {
    void this.record(device, 'weight', device.weightFor(this.unitsFor(device)));
  }

  private async record(device: IotDevice, metric: SensorMetric, value: number): Promise<void> {
    if (device.id === null) return;
    const before = this.store.activeIncidents().length;
    try {
      await this.store.recordReading({ deviceId: device.id, deviceKey: device.deviceKey, metric, value });
      const after = this.store.activeIncidents().length;
      this.toast.add({
        severity: after > before ? 'warn' : 'success',
        summary: this.i18n.t('monitoring.monitoring-dashboard.reading-sent'),
        detail: after > before
          ? this.i18n.t('monitoring.monitoring-dashboard.incident-opened')
          : this.i18n.t('monitoring.monitoring-dashboard.analyzed'),
      });
    } catch {
      this.toast.add({ severity: 'error', summary: this.i18n.t('monitoring.monitoring-dashboard.reading-failed') });
    }
  }

  /** @returns The title of the incident in the active language. */
  protected incidentTitle(incident: Incident): string {
    const room = this.roomNumber(incident.roomId);
    switch (incident.type) {
      case 'water-leak':
        return this.i18n.t('monitoring.monitoring-terms.titles.water-leak', { room });
      case 'room-climate':
        return this.i18n.t('monitoring.monitoring-terms.titles.room-climate', { room });
      case 'low-stock':
        return this.i18n.t(
          `monitoring.monitoring-terms.titles.${incident.isCritical ? 'out-of-stock' : 'low-stock'}`,
          { item: this.itemName(incident.inventoryItemId) },
        );
    }
  }

  protected severity(incident: Incident): TagSeverity {
    if (!incident.isActive) return 'secondary';
    return incident.isCritical ? 'danger' : 'warn';
  }

  protected statusSeverity(incident: Incident): TagSeverity {
    switch (incident.status) {
      case 'open':
        return 'danger';
      case 'acknowledged':
        return 'info';
      case 'resolved':
        return 'success';
    }
  }

  protected async acknowledge(incident: Incident): Promise<void> {
    try {
      await this.store.acknowledgeIncident(incident);
    } catch {
      this.toast.add({ severity: 'error', summary: this.i18n.t('monitoring.monitoring-dashboard.action-failed') });
    }
  }

  protected async resolve(incident: Incident): Promise<void> {
    try {
      await this.store.resolveIncident(incident, this.i18n.t('monitoring.monitoring-dashboard.resolution-note'));
      this.toast.add({
        severity: 'success',
        summary: this.i18n.t('monitoring.monitoring-dashboard.resolved'),
        detail: incident.roomBlocked ? this.i18n.t('monitoring.monitoring-dashboard.room-released') : undefined,
      });
    } catch {
      this.toast.add({ severity: 'error', summary: this.i18n.t('monitoring.monitoring-dashboard.action-failed') });
    }
  }

  /** @returns The notification in the active language. */
  protected notificationText(notification: Notification): string {
    const incident = this.store.incidents().find((candidate) => candidate.id === notification.incidentId);
    const title = incident ? this.incidentTitle(incident) : notification.message;
    return this.i18n.t(`monitoring.monitoring-terms.notification-kinds.${notification.kind}`, { title });
  }

  protected async markAllAsRead(): Promise<void> {
    try {
      await this.store.markAllNotificationsAsRead();
    } catch {
      this.toast.add({ severity: 'error', summary: this.i18n.t('monitoring.monitoring-dashboard.action-failed') });
    }
  }

  /** @returns A date and time in the active language. */
  protected moment(iso: string | null): string {
    if (!iso) return '—';
    return new Intl.DateTimeFormat(this.i18n.locale(), {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso));
  }

  private decimal(value: number): string {
    return new Intl.NumberFormat(this.i18n.locale(), { maximumFractionDigits: 1 }).format(value);
  }

  private roomNumber(roomId: number | null): string {
    if (roomId === null) return '—';
    return this.roomsStore.getRoomById(roomId)?.number ?? `#${roomId}`;
  }

  private itemName(itemId: number | null): string {
    if (itemId === null) return '—';
    return this.store.itemNames()[itemId] ?? `#${itemId}`;
  }
}
