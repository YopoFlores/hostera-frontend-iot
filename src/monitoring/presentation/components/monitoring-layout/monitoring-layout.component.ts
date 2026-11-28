import { Component, computed, contentChild, inject } from '@angular/core';
import { RoomsStore } from '../../../../rooms/application/rooms.store';
import { ContextLayoutComponent } from '../../../../shared/presentation/components/context-layout/context-layout.component';
import { LayoutBodyDirective } from '../../../../shared/presentation/components/context-layout/layout-body.directive';
import { I18nService } from '../../../../shared/presentation/i18n.service';
import { MonitoringStore } from '../../../application/monitoring.store';

/**
 * Monitoring workspace layout: header with the property selector and the view's actions, and
 * the loading and error states of the monitoring data.
 */
@Component({
  selector: 'app-monitoring-layout',
  imports: [ContextLayoutComponent],
  template: `
    <app-context-layout
      [title]="i18n.t('monitoring.monitoring-layout.title')"
      [properties]="roomsStore.properties()"
      [currentPropertyId]="roomsStore.currentPropertyId()"
      [propertyLabel]="i18n.t('monitoring.monitoring-layout.property')"
      [noProperties]="noProperties()"
      [noPropertiesMessage]="i18n.t('monitoring.monitoring-layout.no-properties')"
      [failed]="loadErrors()"
      [connectionMessage]="i18n.t('monitoring.monitoring-layout.connection')"
      [retryLabel]="i18n.t('monitoring.monitoring-layout.retry')"
      [loaded]="store.loaded() && roomsStore.roomsLoaded()"
      [loadingLabel]="i18n.t('monitoring.monitoring-layout.loading')"
      [body]="body()?.template"
      (propertyChange)="roomsStore.selectProperty($event)"
      (retry)="retry()"
    >
      <ng-container ngProjectAs="[layoutActions]"
        ><ng-content select="[layoutActions]"
      /></ng-container>
    </app-context-layout>
  `,
})
export class MonitoringLayoutComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly store = inject(MonitoringStore);
  protected readonly roomsStore = inject(RoomsStore);
  protected readonly body = contentChild(LayoutBodyDirective);

  protected readonly noProperties = computed(
    () =>
      this.roomsStore.propertiesLoaded() &&
      !this.roomsStore.properties().length,
  );
  protected readonly loadErrors = computed(
    () => !!(this.store.errors().length || this.roomsStore.errors().length),
  );

  constructor() {
    if (!this.roomsStore.propertiesLoaded()) this.roomsStore.fetchProperties();
  }

  /** Retries loading the properties or the monitoring data. */
  protected retry(): void {
    if (!this.roomsStore.propertiesLoaded()) {
      this.roomsStore.fetchProperties();
      return;
    }
    this.roomsStore.selectProperty(this.roomsStore.currentPropertyId());
    void this.store.fetchMonitoring();
  }
}
